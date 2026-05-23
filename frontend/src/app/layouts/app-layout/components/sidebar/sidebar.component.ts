import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Role } from '../../../../core/models/user.model';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles: Role[];
  badge?: string;
}

@Component({
  selector: 'vf-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule, HasRoleDirective],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Output() collapsedChange = new EventEmitter<boolean>();

  readonly primary: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/app/dashboard', roles: ['ADMIN', 'USER'] },
    { label: 'Records',   icon: 'fact_check', route: '/app/records',   roles: ['ADMIN', 'USER'] },
    { label: 'Users',     icon: 'group',      route: '/app/users',     roles: ['ADMIN'] },
    { label: 'Analytics', icon: 'insights',   route: '/app/analytics', roles: ['ADMIN'] },
  ];

  readonly secondary: NavItem[] = [
    { label: 'Profile',  icon: 'person',      route: '/app/profile',  roles: ['ADMIN', 'USER'] },
    { label: 'Settings', icon: 'settings',    route: '/app/settings', roles: ['ADMIN', 'USER'] },
  ];

  toggle(): void {
    this.collapsed = !this.collapsed;
    this.collapsedChange.emit(this.collapsed);
  }
}
