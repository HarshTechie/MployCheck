import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../core/auth/auth.service';
import { GlassCardComponent } from '../../shared/components/glass-card/glass-card.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { InitialsPipe } from '../../shared/pipes/initials.pipe';
import { TimeAgoPipe } from '../../shared/pipes/time-ago.pipe';

@Component({
  selector: 'vf-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    PageHeaderComponent,
    GlassCardComponent,
    InitialsPipe,
    TimeAgoPipe,
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent {
  private readonly auth = inject(AuthService);
  readonly user = this.auth.user;

  readonly memberSinceLabel = computed(() => {
    const u = this.user();
    if (!u) return '';
    // Backend doesn't return createdAt on AuthUser; fall back to lastLoginAt.
    return u.lastLoginAt ?? '';
  });
}
