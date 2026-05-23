import {
  animate,
  query,
  stagger,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { toSignal } from '@angular/core/rxjs-interop';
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

import { AuthService } from '../../../../core/auth/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { GlassCardComponent } from '../../../../shared/components/glass-card/glass-card.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';
import { ActivityFeedComponent } from '../../components/activity-feed/activity-feed.component';
import { AdminQuickActionsComponent } from '../../components/admin-quick-actions/admin-quick-actions.component';
import { AnalyticsGridComponent } from '../../components/analytics-grid/analytics-grid.component';
import {
  RecordFormDialogComponent,
  RecordFormDialogData,
  RecordFormResult,
} from '../../components/record-form-dialog/record-form-dialog.component';
import { RecordsTableComponent } from '../../components/records-table/records-table.component';
import { AnalyticsSummary } from '../../models/analytics.model';
import { Page, RecordStatus, VerificationRecord } from '../../models/record.model';
import { AnalyticsService } from '../../services/analytics.service';
import { RecordsService } from '../../services/records.service';

interface RecordsState {
  page: number;
  size: number;
  search: string;
  status: RecordStatus | 'ALL';
}

@Component({
  selector: 'vf-dashboard-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    PageHeaderComponent,
    AnalyticsGridComponent,
    RecordsTableComponent,
    ActivityFeedComponent,
    AdminQuickActionsComponent,
    GlassCardComponent,
    SkeletonComponent,
    HasRoleDirective,
  ],
  animations: [
    trigger('sectionEnter', [
      transition(':enter', [
        query(
          '[data-anim]',
          [
            style({ opacity: 0, transform: 'translateY(14px)' }),
            stagger(80, [
              animate(
                '360ms cubic-bezier(0.22, 1, 0.36, 1)',
                style({ opacity: 1, transform: 'translateY(0)' }),
              ),
            ]),
          ],
          { optional: true },
        ),
      ]),
    ]),
  ],
  templateUrl: './dashboard-overview.component.html',
  styleUrls: ['./dashboard-overview.component.scss'],
})
export class DashboardOverviewComponent {
  private readonly analyticsApi = inject(AnalyticsService);
  private readonly recordsApi = inject(RecordsService);
  private readonly auth = inject(AuthService);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);

  readonly user = this.auth.user;
  readonly greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 5) return 'Working late';
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  });

  // ── Analytics ──────────────────────────────────────────────────────────
  readonly summaryLoading = signal(true);
  readonly summary = signal<AnalyticsSummary | null>(null);

  // ── Records table state ────────────────────────────────────────────────
  readonly searchControl = new FormControl<string>('', { nonNullable: true });
  readonly statusControl = new FormControl<RecordStatus | 'ALL'>('ALL', { nonNullable: true });

  private readonly pageState$ = new BehaviorSubject<{ page: number; size: number }>({
    page: 0,
    size: 10,
  });
  private readonly refresh$ = new Subject<void>();

  readonly recordsLoading = signal(true);
  readonly records = signal<VerificationRecord[]>([]);
  readonly recordsTotal = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  // Derived stream wired declaratively, then converted to a signal for the template.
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
    tap(() => this.recordsLoading.set(true)),
    switchMap(([search, status, paging]) =>
      this.recordsApi
        .list({
          search: search?.trim() || undefined,
          status,
          page: paging.page + 1, // backend is 1-indexed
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
          finalize(() => this.recordsLoading.set(false)),
        ),
    ),
    tap((res) => {
      this.records.set(res.items);
      this.recordsTotal.set(res.total);
      this.pageIndex.set(res.page - 1);
      this.pageSize.set(res.limit);
    }),
  );

  // Activates the stream and binds the latest emission for change-detection-friendly access.
  readonly _recordsBinding = toSignal(this.records$, { initialValue: null });

  constructor() {
    this.loadSummary();
  }

  loadSummary(): void {
    this.summaryLoading.set(true);
    this.analyticsApi
      .getSummary()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err: { message?: string }) => {
          this.notify.error(err?.message ?? 'Analytics failed to load.');
          return of(null);
        }),
        finalize(() => this.summaryLoading.set(false)),
      )
      .subscribe((data) => this.summary.set(data));
  }

  onPage(event: PageEvent): void {
    this.pageState$.next({ page: event.pageIndex, size: event.pageSize });
  }

  refresh(): void {
    this.loadSummary();
    this.refresh$.next();
  }

  onView(row: VerificationRecord): void {
    // Read-only view is shown via the edit dialog with disabled controls.
    // For now we surface a quick summary in a snackbar; a detail drawer can come later.
    this.notify.info(
      `${row.title} · ${row.category} · ${row.status} · by ${row.ownerName}`,
    );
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
        this.recordsApi
          .create({ title: result.title, description: result.description, category: result.category })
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
        this.recordsApi.update(row.id, result).subscribe({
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
      message: `This record will be removed permanently. This action cannot be undone.`,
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
        this.recordsApi.remove(row.id).subscribe({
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
