import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'vf-glass-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="glass-card" [class.glass-card--flush]="flush" [attr.aria-label]="ariaLabel">
      <ng-content></ng-content>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .glass-card {
        position: relative;
        border-radius: 18px;
        padding: 24px;
        background: var(--vf-glass-bg, linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.025)));
        border: var(--vf-glass-border, 1px solid rgba(255, 255, 255, 0.08));
        backdrop-filter: blur(20px) saturate(140%);
        -webkit-backdrop-filter: blur(20px) saturate(140%);
        box-shadow: var(--vf-glass-shadow, 0 18px 50px -22px rgba(0, 0, 0, 0.55));
        overflow: hidden;
      }
      .glass-card::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        background: radial-gradient(
          120% 80% at 0% 0%,
          rgba(108, 140, 255, 0.12),
          transparent 60%
        );
      }
      .glass-card--flush {
        padding: 0;
      }
    `,
  ],
})
export class GlassCardComponent {
  @Input() flush = false;
  @Input() ariaLabel?: string;
}
