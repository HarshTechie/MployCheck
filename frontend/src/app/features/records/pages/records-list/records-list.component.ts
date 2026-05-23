import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { PageEvent } from '@angular/material/paginator';
import {
  BehaviorSubject,
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  finalize,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';

import { ActivatedRoute } from '@angular/router';

import { AuthService } from '../../../../core/auth/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import {
  RecordFormDialogComponent,
  RecordFormDialogData,
  RecordFormResult,
} from '../../../dashboard/components/record-form-dialog/record-form-dialog.component';
import { RecordsTableComponent } from '../../../dashboard/components/records-table/records-table.component';
import { Page, RecordStatus, VerificationRecord } from '../../../dashboard/models/record.model';
import { RecordsService } from '../../../dashboard/services/records.service';

@Component({
  selector: 'vf-records-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    PageHeaderComponent,
    RecordsTableComponent,
  ],
  templateUrl: './records-list.component.html',
  styleUrls: ['./records-list.component.scss'],
})
export class RecordsListComponent {
  private readonly api = inject(RecordsService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly searchControl = new FormControl<string>('', { nonNullable: true });

  constructor() {
    // Prefill search from ?search= query param (used by global search → result navigation).
    const initialSearch = this.route.snapshot.queryParamMap.get('search');
    if (initialSearch) this.searchControl.setValue(initialSearch);
  }
  readonly statusControl = new FormControl<RecordStatus | 'ALL'>('ALL', { nonNullable: true });

  private readonly pageState$ = new BehaviorSubject<{ page: number; size: number }>({
    page: 0,
    size: 10,
  });
  private readonly refresh$ = new Subject<void>();

  readonly loading = signal(true);
  readonly records = signal<VerificationRecord[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  private readonly records$ = combineLatest([
    this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    this.statusControl.valueChanges.pipe(
      startWith(this.statusControl.value),
      distinctUntilChanged(),
    ),
    this.pageState$,
    this.refresh$.pipe(startWith(void 0)),
  ]).pipe(
    tap(() => this.loading.set(true)),
    switchMap(([search, status, paging]) =>
      this.api
        .list({
          search: search?.trim() || undefined,
          status,
          page: paging.page + 1,
          limit: paging.size,
        })
        .pipe(
          catchError((err: { message?: string }) => {
            this.notify.error(err?.message ?? 'Could not load records.');
            return of<Page<VerificationRecord>>({
              items: [],
              total: 0,
              page: paging.page + 1,
              limit: paging.size,
            });
          }),
          finalize(() => this.loading.set(false)),
        ),
    ),
    tap((res) => {
      this.records.set(res.items);
      this.total.set(res.total);
      this.pageIndex.set(res.page - 1);
      this.pageSize.set(res.limit);
    }),
  );

  readonly _binding = toSignal(this.records$, { initialValue: null });

  onPage(event: PageEvent): void {
    this.pageState$.next({ page: event.pageIndex, size: event.pageSize });
  }

  refresh(): void {
    this.refresh$.next();
  }

  onView(row: VerificationRecord): void {
    this.notify.info(`${row.title} · ${row.category} · ${row.status} · by ${row.ownerName}`);
  }

  openCreate(): void {
    const role = this.auth.role() ?? 'USER';
    this.dialog
      .open<RecordFormDialogComponent, RecordFormDialogData, RecordFormResult | undefined>(
        RecordFormDialogComponent,
        { data: { mode: 'create', actorRole: role } },
      )
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (!result) return;
        this.api
          .create({
            title: result.title,
            description: result.description,
            category: result.category,
          })
          .subscribe({
            next: (r) => {
              this.notify.success(`Created "${r.title}"`);
              this.refresh();
            },
            error: (err: { message?: string }) =>
              this.notify.error(err?.message ?? 'Could not create record'),
          });
      });
  }

  onEdit(row: VerificationRecord): void {
    const role = this.auth.role() ?? 'USER';
    this.dialog
      .open<RecordFormDialogComponent, RecordFormDialogData, RecordFormResult | undefined>(
        RecordFormDialogComponent,
        { data: { mode: 'edit', record: row, actorRole: role } },
      )
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (!result) return;
        this.api.update(row.id, result).subscribe({
          next: (r) => {
            this.notify.success(`Updated "${r.title}"`);
            this.refresh();
          },
          error: (err: { message?: string }) =>
            this.notify.error(err?.message ?? 'Could not update record'),
        });
      });
  }

  onRemove(row: VerificationRecord): void {
    const data: ConfirmDialogData = {
      title: `Delete "${row.title}"?`,
      message: 'This record will be removed permanently. This action cannot be undone.',
      tone: 'danger',
      icon: 'delete_forever',
      confirmLabel: 'Delete record',
    };
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, { data })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.api.remove(row.id).subscribe({
          next: () => {
            this.notify.success(`Deleted "${row.title}"`);
            this.refresh();
          },
          error: (err: { message?: string }) =>
            this.notify.error(err?.message ?? 'Could not delete record'),
        });
      });
  }
}
