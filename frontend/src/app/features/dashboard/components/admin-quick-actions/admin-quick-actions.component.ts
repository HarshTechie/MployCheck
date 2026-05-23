import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { GlassCardComponent } from '../../../../shared/components/glass-card/glass-card.component';

@Component({
  selector: 'vf-admin-quick-actions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, GlassCardComponent],
  template: `
    <vf-glass-card ariaLabel="Admin quick actions">
      <div class="qa">
        <header>
          <span class="qa__pill">
            <mat-icon fontIcon="shield_person"></mat-icon> Admin tools
          </span>
          <h3>Quick actions</h3>
          <p>Shortcuts to high-frequency administrative workflows.</p>
        </header>

        <div class="qa__grid">
          <a class="qa__tile" routerLink="/app/users/new">
            <span class="qa__icon" data-tone="indigo"><mat-icon fontIcon="person_add"></mat-icon></span>
            <div>
              <strong>Add user</strong>
              <small>Provision a new workspace member</small>
            </div>
          </a>
          <a class="qa__tile" routerLink="/app/records" [queryParams]="{ status: 'PENDING' }">
            <span class="qa__icon" data-tone="amber"><mat-icon fontIcon="rule"></mat-icon></span>
            <div>
              <strong>Review pending</strong>
              <small>Approve or reject queued items</small>
            </div>
          </a>
          <a class="qa__tile" routerLink="/app/analytics">
            <span class="qa__icon" data-tone="emerald"><mat-icon fontIcon="query_stats"></mat-icon></span>
            <div>
              <strong>Open analytics</strong>
              <small>Weekly trends and verification SLA</small>
            </div>
          </a>
          <a class="qa__tile" routerLink="/app/settings/audit">
            <span class="qa__icon" data-tone="rose"><mat-icon fontIcon="receipt_long"></mat-icon></span>
            <div>
              <strong>Audit log</strong>
              <small>Recent privileged actions</small>
            </div>
          </a>
        </div>
      </div>
    </vf-glass-card>
  `,
  styleUrls: ['./admin-quick-actions.component.scss'],
})
export class AdminQuickActionsComponent {}
