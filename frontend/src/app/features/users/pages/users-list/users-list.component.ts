import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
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

import { NotificationService } from '../../../../core/services/notification.service';
import { Role } from '../../../../core/models/user.model';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { GlassCardComponent } from '../../../../shared/components/glass-card/glass-card.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import { TimeAgoPipe } from '../../../../shared/pipes/time-ago.pipe';
import {
  UserFormDialogComponent,
  UserFormDialogData,
  UserFormResult,
} from '../../components/user-form-dialog/user-form-dialog.component';
import { AdminUser, UserStatus, UsersService } from '../../services/users.service';

@Component({
  selector: 'vf-users-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    MatDialogModule,
    GlassCardComponent,
    PageHeaderComponent,
    SkeletonComponent,
    EmptyStateComponent,
    InitialsPipe,
    TimeAgoPipe,
  ],
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.scss'],
})
export class UsersListComponent {
  private readonly api = inject(UsersService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly displayedColumns = ['user', 'email', 'role', 'status', 'createdAt', 'actions'];
  readonly skeletonRows = Array.from({ length: 6 });

  readonly searchControl = new FormControl<string>('', { nonNullable: true });

  constructor() {
    // Prefill search from ?search= query param (used by global search nav).
    const initialSearch = this.route.snapshot.queryParamMap.get('search');
    if (initialSearch) this.searchControl.setValue(initialSearch);
  }
  readonly roleControl = new FormControl<Role | 'ALL'>('ALL', { nonNullable: true });
  readonly statusControl = new FormControl<UserStatus | 'ALL'>('ALL', { nonNullable: true });

  private readonly pageState$ = new BehaviorSubject<{ page: number; size: number }>({ page: 0, size: 10 });
  private readonly refresh$ = new Subject<void>();

  readonly loading = signal(true);
  readonly users = signal<AdminUser[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  private readonly users$ = combineLatest([
    this.searchControl.valueChanges.pipe(startWith(this.searchControl.value), debounceTime(300), distinctUntilChanged()),
    this.roleControl.valueChanges.pipe(startWith(this.roleControl.value), distinctUntilChanged()),
    this.statusControl.valueChanges.pipe(startWith(this.statusControl.value), distinctUntilChanged()),
    this.pageState$,
    this.refresh$.pipe(startWith(void 0)),
  ]).pipe(
    tap(() => this.loading.set(true)),
    switchMap(([search, role, status, paging]) =>
      this.api
        .list({
          search: search?.trim() || undefined,
          role: role === 'ALL' ? undefined : role,
          status: status === 'ALL' ? undefined : status,
          page: paging.page + 1,
          limit: paging.size,
        })
        .pipe(
          catchError((err: { message?: string }) => {
            this.notify.error(err?.message ?? 'Could not load users.');
            return of({ items: [] as AdminUser[], total: 0, page: paging.page + 1, limit: paging.size });
          }),
          finalize(() => this.loading.set(false)),
        ),
    ),
    tap((res) => {
      this.users.set(res.items);
      this.total.set(res.total);
      this.pageIndex.set(res.page - 1);
      this.pageSize.set(res.limit);
    }),
  );

  readonly _binding = toSignal(this.users$, { initialValue: null });

  trackById(_i: number, row: AdminUser): string {
    return row.id;
  }

  statusTone(status: UserStatus): 'success' | 'danger' {
    return status === 'ACTIVE' ? 'success' : 'danger';
  }

  onPage(event: PageEvent): void {
    this.pageState$.next({ page: event.pageIndex, size: event.pageSize });
  }

  openAdd(): void {
    this.openForm({ mode: 'create' });
  }

  openEdit(row: AdminUser): void {
    this.openForm({ mode: 'edit', user: row });
  }

  confirmDelete(row: AdminUser): void {
    const data: ConfirmDialogData = {
      title: `Delete ${row.fullName}?`,
      message: `This will deactivate the account and soft-delete the record. The user will no longer be able to sign in. Their submitted records remain intact.`,
      tone: 'danger',
      icon: 'delete_forever',
      confirmLabel: 'Delete user',
    };
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, { data })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.api.remove(row.id).subscribe({
          next: () => {
            this.notify.success(`Deleted ${row.fullName}`);
            this.refresh$.next();
          },
          error: (err: { message?: string }) => this.notify.error(err?.message ?? 'Delete failed'),
        });
      });
  }

  refresh(): void {
    this.refresh$.next();
  }

  private openForm(data: UserFormDialogData): void {
    this.dialog
      .open<UserFormDialogComponent, UserFormDialogData, UserFormResult | undefined>(
        UserFormDialogComponent,
        { data },
      )
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (!result) return;
        if (data.mode === 'create') {
          this.api
            .create({
              userId: result.userId!,
              email: result.email,
              password: result.password!,
              fullName: result.fullName,
              role: result.role,
              status: result.status,
            })
            .subscribe({
              next: (u) => {
                this.notify.success(`Added ${u.fullName}`);
                this.refresh$.next();
              },
              error: (err: { message?: string }) => this.notify.error(err?.message ?? 'Create failed'),
            });
        } else if (data.user) {
          this.api
            .update(data.user.id, {
              email: result.email,
              fullName: result.fullName,
              role: result.role,
              status: result.status,
            })
            .subscribe({
              next: (u) => {
                this.notify.success(`Updated ${u.fullName}`);
                this.refresh$.next();
              },
              error: (err: { message?: string }) => this.notify.error(err?.message ?? 'Update failed'),
            });
        }
      });
  }
}
