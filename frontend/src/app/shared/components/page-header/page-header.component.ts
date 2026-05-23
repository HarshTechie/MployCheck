import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'vf-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <header class="ph">
      <div class="ph__text">
        <p class="ph__eyebrow" *ngIf="eyebrow">{{ eyebrow }}</p>
        <h1 class="ph__title">{{ title }}</h1>
        <p class="ph__subtitle" *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      <div class="ph__actions">
        <ng-content></ng-content>
      </div>
    </header>
  `,
  styles: [
    `
      .ph {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 24px;
        flex-wrap: wrap;
      }
      .ph__eyebrow {
        margin: 0 0 6px;
        font-size: 12px;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: rgba(255, 255, 255, 0.5);
        font-weight: 600;
      }
      .ph__title {
        margin: 0;
        font-size: 28px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: rgba(255, 255, 255, 0.96);
      }
      .ph__subtitle {
        margin: 6px 0 0;
        font-size: 14px;
        color: rgba(255, 255, 255, 0.6);
      }
      .ph__actions {
        display: flex;
        gap: 10px;
        align-items: center;
      }
    `,
  ],
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() subtitle?: string;
  @Input() eyebrow?: string;
}
