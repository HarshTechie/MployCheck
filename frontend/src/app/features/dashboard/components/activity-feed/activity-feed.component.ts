import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';

import { GlassCardComponent } from '../../../../shared/components/glass-card/glass-card.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import { TimeAgoPipe } from '../../../../shared/pipes/time-ago.pipe';
import {
  ACTIVITY_VISUALS,
  ActivityCategory,
  ActivityEvent,
} from '../../models/activity.model';
import { ActivityService } from '../../services/activity.service';

interface FilterChip {
  value: ActivityCategory | 'all';
  label: string;
  icon: string;
}

@Component({
  selector: 'vf-activity-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    RouterLink,
    GlassCardComponent,
    SkeletonComponent,
    InitialsPipe,
    TimeAgoPipe,
  ],
  templateUrl: './activity-feed.component.html',
  styleUrls: ['./activity-feed.component.scss'],
})
export class ActivityFeedComponent {
  private readonly api = inject(ActivityService);

  readonly filters: ReadonlyArray<FilterChip> = [
    { value: 'all',      label: 'All',           icon: 'all_inclusive' },
    { value: 'records',  label: 'Records',       icon: 'fact_check' },
    { value: 'users',    label: 'Users',         icon: 'group' },
    { value: 'comments', label: 'Comments',      icon: 'chat_bubble_outline' },
  ];

  readonly active = signal<ActivityCategory | 'all'>('all');
  readonly skeletonRows = Array.from({ length: 5 });

  private readonly events = toSignal(this.api.events$, { initialValue: null });

  readonly loading = computed(() => this.events() === null);

  readonly filtered = computed<ActivityEvent[]>(() => {
    const data = this.events() ?? [];
    const active = this.active();
    return active === 'all' ? data : data.filter((e) => e.category === active);
  });

  readonly isEmpty = computed(() => !this.loading() && this.filtered().length === 0);

  setFilter(value: ActivityCategory | 'all'): void {
    this.active.set(value);
  }

  refresh(): void {
    this.api.refresh();
  }

  visual(event: ActivityEvent): { icon: string; severity: string } {
    return ACTIVITY_VISUALS[event.kind] ?? { icon: 'info', severity: 'info' };
  }

  trackById(_index: number, event: ActivityEvent): string {
    return event.id;
  }
}
