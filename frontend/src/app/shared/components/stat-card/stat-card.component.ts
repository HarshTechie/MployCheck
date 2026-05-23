import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { GlassCardComponent } from '../glass-card/glass-card.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';

@Component({
  selector: 'vf-stat-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatIconModule, GlassCardComponent, SkeletonComponent],
  templateUrl: './stat-card.component.html',
  styleUrls: ['./stat-card.component.scss'],
})
export class StatCardComponent {
  @Input() label = '';
  @Input() icon = 'insights';
  @Input() accent: 'indigo' | 'emerald' | 'amber' | 'rose' = 'indigo';

  private readonly _value = signal<number | null>(null);
  private readonly _deltaPct = signal<number | null>(null);
  private readonly _series = signal<number[]>([]);
  private readonly _loading = signal<boolean>(true);

  @Input('value') set valueIn(v: number | null | undefined) {
    this._value.set(v ?? null);
  }
  @Input('deltaPct') set deltaPctIn(v: number | null | undefined) {
    this._deltaPct.set(v ?? null);
  }
  @Input('series') set seriesIn(v: number[] | null | undefined) {
    this._series.set(v ?? []);
  }
  @Input('loading') set loadingIn(v: boolean) {
    this._loading.set(v);
  }

  readonly loading = this._loading.asReadonly();
  readonly value$ = this._value.asReadonly();
  readonly deltaPct$ = this._deltaPct.asReadonly();

  readonly trend = computed<'up' | 'down' | 'flat'>(() => {
    const d = this._deltaPct() ?? 0;
    if (d > 0.05) return 'up';
    if (d < -0.05) return 'down';
    return 'flat';
  });

  readonly sparkPath = computed(() => {
    const data = this._series();
    if (data.length < 2) return '';
    const w = 120;
    const h = 36;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const step = w / (data.length - 1);
    return data
      .map((v, i) => {
        const x = i * step;
        const y = h - ((v - min) / range) * h;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  readonly formattedValue = computed(() => {
    const v = this._value();
    if (v === null) return '—';
    return new Intl.NumberFormat(undefined, { notation: v >= 10_000 ? 'compact' : 'standard' }).format(v);
  });

  readonly formattedDelta = computed(() => {
    const d = this._deltaPct();
    if (d === null) return '';
    const sign = d > 0 ? '+' : '';
    return `${sign}${d.toFixed(1)}%`;
  });
}
