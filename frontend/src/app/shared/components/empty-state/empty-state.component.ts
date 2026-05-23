import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'vf-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="empty">
      <span class="empty__icon"><mat-icon [fontIcon]="icon"></mat-icon></span>
      <h3>{{ title }}</h3>
      <p *ngIf="message">{{ message }}</p>
      <div class="empty__cta"><ng-content></ng-content></div>
    </div>
  `,
  styles: [
    `
      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 48px 24px;
        color: rgba(255, 255, 255, 0.7);
      }
      .empty__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 56px;
        height: 56px;
        border-radius: 16px;
        background: rgba(108, 140, 255, 0.14);
        color: #9bb0ff;
        margin-bottom: 14px;
      }
      .empty__icon mat-icon { font-size: 28px; height: 28px; width: 28px; }
      h3 { margin: 0 0 6px; font-size: 18px; color: rgba(255, 255, 255, 0.95); }
      p  { margin: 0; font-size: 14px; max-width: 380px; }
      .empty__cta { margin-top: 16px; }
    `,
  ],
})
export class EmptyStateComponent {
  @Input() title = 'Nothing here yet';
  @Input() message?: string;
  @Input() icon = 'inbox';
}
