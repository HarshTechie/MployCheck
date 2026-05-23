import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warn' | 'info';
  icon?: string;
}

@Component({
  selector: 'vf-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="cd" [attr.data-tone]="data.tone ?? 'info'">
      <div class="cd__icon" aria-hidden="true">
        <mat-icon [fontIcon]="data.icon ?? defaultIcon()"></mat-icon>
      </div>
      <h2 mat-dialog-title class="cd__title">{{ data.title }}</h2>
      <mat-dialog-content class="cd__message">{{ data.message }}</mat-dialog-content>
      <mat-dialog-actions class="cd__actions">
        <button mat-stroked-button [mat-dialog-close]="false" type="button">
          {{ data.cancelLabel ?? 'Cancel' }}
        </button>
        <button
          mat-flat-button
          [color]="data.tone === 'danger' ? 'warn' : 'primary'"
          [mat-dialog-close]="true"
          type="button"
          cdkFocusInitial
        >
          {{ data.confirmLabel ?? 'Confirm' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [
    `
      :host { display: block; min-width: 340px; max-width: 460px; }
      .cd {
        --tone: #6c8cff;
        padding: 8px 4px 4px;

        &[data-tone='danger'] { --tone: #ff6b6b; }
        &[data-tone='warn']   { --tone: #ffc857; }
      }
      .cd__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 48px; height: 48px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--tone) 18%, transparent);
        color: var(--tone);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 32%, transparent);
        margin-bottom: 14px;

        mat-icon { font-size: 24px; height: 24px; width: 24px; }
      }
      .cd__title {
        margin: 0 0 8px;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .cd__message {
        padding: 0 0 16px;
        color: rgba(255, 255, 255, 0.72);
        font-size: 13.5px;
        line-height: 1.55;
      }
      .cd__actions {
        padding: 8px 0 0;
        gap: 8px;
        justify-content: flex-end;
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA) public readonly data: ConfirmDialogData,
    private readonly ref: MatDialogRef<ConfirmDialogComponent, boolean>,
  ) {}

  defaultIcon(): string {
    if (this.data.tone === 'danger') return 'warning_amber';
    if (this.data.tone === 'warn') return 'priority_high';
    return 'help_outline';
  }
}
