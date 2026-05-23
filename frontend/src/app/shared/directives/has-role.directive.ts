import { Directive, EmbeddedViewRef, Input, TemplateRef, ViewContainerRef, effect, inject } from '@angular/core';

import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/models/user.model';

/**
 * Structural directive — renders the element only when the current user's role
 * matches one of the provided roles.
 *
 *   <button *vfHasRole="'ADMIN'">Add user</button>
 *   <a     *vfHasRole="['ADMIN','USER']">Profile</a>
 */
@Directive({
  selector: '[vfHasRole]',
  standalone: true,
})
export class HasRoleDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly auth = inject(AuthService);

  private allowed: Role[] = [];
  private viewRef: EmbeddedViewRef<unknown> | null = null;

  constructor() {
    effect(() => {
      const current = this.auth.role();
      const shouldRender = current !== null && this.allowed.includes(current);
      if (shouldRender && !this.viewRef) {
        this.viewRef = this.vcr.createEmbeddedView(this.tpl);
      } else if (!shouldRender && this.viewRef) {
        this.vcr.clear();
        this.viewRef = null;
      }
    });
  }

  @Input() set vfHasRole(value: Role | Role[]) {
    this.allowed = Array.isArray(value) ? value : [value];
  }
}
