import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'vf-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="sk"
    [style.width]="width"
    [style.height]="height"
    [style.borderRadius]="radius"
    role="status"
    aria-label="Loading"
  ></span>`,
  styles: [
    `
      :host {
        display: inline-block;
        width: 100%;
      }
      .sk {
        display: block;
        position: relative;
        overflow: hidden;
        background: rgba(255, 255, 255, 0.06);
      }
      .sk::after {
        content: '';
        position: absolute;
        inset: 0;
        transform: translateX(-100%);
        background: linear-gradient(
          90deg,
          transparent,
          rgba(255, 255, 255, 0.08),
          transparent
        );
        animation: shimmer 1.4s ease-in-out infinite;
      }
      @keyframes shimmer {
        100% {
          transform: translateX(100%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .sk::after {
          animation: none;
        }
      }
    `,
  ],
})
export class SkeletonComponent {
  @Input() width = '100%';
  @Input() height = '14px';
  @Input() radius = '8px';
}
