import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';

import { AuthService } from '../../../../core/auth/auth.service';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { GlassCardComponent } from '../../../../shared/components/glass-card/glass-card.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import { TimeAgoPipe } from '../../../../shared/pipes/time-ago.pipe';
import { RecordStatus, VerificationRecord } from '../../models/record.model';

@Component({
  selector: 'vf-records-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatChipsModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    GlassCardComponent,
    SkeletonComponent,
    EmptyStateComponent,
    HasRoleDirective,
    InitialsPipe,
    TimeAgoPipe,
  ],
  templateUrl: './records-table.component.html',
  styleUrls: ['./records-table.component.scss'],
})
export class RecordsTableComponent {
  private readonly auth = inject(AuthService);

  @Input() records: VerificationRecord[] = [];
  @Input() total = 0;
  @Input() pageIndex = 0;
  @Input() pageSize = 10;
  @Input() loading = false;
  @Input() searchControl = new FormControl<string>('', { nonNullable: true });
  @Input() statusControl = new FormControl<RecordStatus | 'ALL'>('ALL', { nonNullable: true });

  @Output() page = new EventEmitter<PageEvent>();
  @Output() view = new EventEmitter<VerificationRecord>();
  @Output() edit = new EventEmitter<VerificationRecord>();
  @Output() remove = new EventEmitter<VerificationRecord>();
  @Output() create = new EventEmitter<void>();

  readonly displayedColumns = ['owner', 'title', 'category', 'status', 'updatedAt', 'actions'];
  readonly skeletonRows = Array.from({ length: 6 });
  readonly statuses: ReadonlyArray<{ value: RecordStatus | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'All statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'VERIFIED', label: 'Verified' },
    { value: 'REJECTED', label: 'Rejected' },
  ];

  statusTone(status: RecordStatus): 'success' | 'warn' | 'danger' {
    if (status === 'VERIFIED') return 'success';
    if (status === 'PENDING') return 'warn';
    return 'danger';
  }

  /** True when there are no filters applied — used to differentiate empty states. */
  isUnfiltered(): boolean {
    return !this.searchControl.value?.trim() && this.statusControl.value === 'ALL';
  }

  firstName(): string {
    const name = this.auth.user()?.fullName ?? '';
    return name.split(' ')[0] || 'there';
  }

  /** Admins can edit any record. Owners can edit only while it's still pending. */
  canEdit(row: VerificationRecord): boolean {
    const u = this.auth.user();
    if (!u) return false;
    if (u.role === 'ADMIN') return true;
    return row.ownerId === u.id && row.status === 'PENDING';
  }

  /** Admins can delete any record. Owners can delete only while it's still pending. */
  canDelete(row: VerificationRecord): boolean {
    return this.canEdit(row);
  }

  trackById(_i: number, row: VerificationRecord): string {
    return row.id;
  }
}
