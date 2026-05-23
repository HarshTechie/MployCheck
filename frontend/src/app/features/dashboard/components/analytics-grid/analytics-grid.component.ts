import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { StatCardComponent } from '../../../../shared/components/stat-card/stat-card.component';
import { AnalyticsSummary } from '../../models/analytics.model';

@Component({
  selector: 'vf-analytics-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, StatCardComponent],
  template: `
    <div class="grid">
      <vf-stat-card
        label="Total Records"
        icon="fact_check"
        accent="indigo"
        [loading]="loading"
        [value]="summary?.totalRecords?.value ?? null"
        [deltaPct]="summary?.totalRecords?.deltaPct ?? null"
        [series]="summary?.totalRecords?.series ?? []"
      ></vf-stat-card>

      <vf-stat-card
        label="Verified"
        icon="task_alt"
        accent="emerald"
        [loading]="loading"
        [value]="summary?.verified?.value ?? null"
        [deltaPct]="summary?.verified?.deltaPct ?? null"
        [series]="summary?.verified?.series ?? []"
      ></vf-stat-card>

      <vf-stat-card
        label="Pending"
        icon="hourglass_top"
        accent="amber"
        [loading]="loading"
        [value]="summary?.pending?.value ?? null"
        [deltaPct]="summary?.pending?.deltaPct ?? null"
        [series]="summary?.pending?.series ?? []"
      ></vf-stat-card>

      <vf-stat-card
        label="Active Users"
        icon="group"
        accent="rose"
        [loading]="loading"
        [value]="summary?.activeUsers?.value ?? null"
        [deltaPct]="summary?.activeUsers?.deltaPct ?? null"
        [series]="summary?.activeUsers?.series ?? []"
      ></vf-stat-card>
    </div>
  `,
  styles: [
    `
      .grid {
        display: grid;
        gap: 16px;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      }
    `,
  ],
})
export class AnalyticsGridComponent {
  @Input() summary: AnalyticsSummary | null = null;
  @Input() loading = false;
}
