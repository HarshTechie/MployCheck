import { AsyncPipe, CommonModule, DatePipe, DecimalPipe, JsonPipe, NgClass, NgStyle, TitleCasePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterModule, RouterOutlet } from '@angular/router';

/**
 * Use this whenever a standalone component's template needs:
 *   - structural directives (*ngIf / *ngFor / *ngSwitch)
 *   - built-in pipes (date, titlecase, decimal, async, json)
 *   - template-driven forms ([(ngModel)])
 *   - reactive forms ([formGroup], formControlName)
 *   - router directives (routerLink, routerLinkActive, <router-outlet>)
 *
 * Missing any of these is the #1 reason interpolation/templates
 * "render as raw HTML" in standalone components.
 */
export const COMMON_IMPORTS = [
  CommonModule,
  FormsModule,
  ReactiveFormsModule,
  RouterModule,
] as const;

/**
 * Granular re-exports for components that want a smaller import surface.
 * Prefer these over COMMON_IMPORTS when you know exactly what you need.
 */
export const ROUTER_IMPORTS = [RouterModule, RouterOutlet, RouterLink, RouterLinkActive] as const;
export const FORM_IMPORTS = [FormsModule, ReactiveFormsModule] as const;
export const COMMON_PIPES = [AsyncPipe, DatePipe, DecimalPipe, JsonPipe, TitleCasePipe] as const;
export const COMMON_DIRECTIVES = [NgClass, NgStyle] as const;
