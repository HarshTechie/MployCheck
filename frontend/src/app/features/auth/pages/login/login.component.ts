import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../../../core/auth/auth.service';
import { Role } from '../../../../core/models/user.model';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  cardEnter,
  errorShake,
  staggerFields,
} from '../../../../shared/animations/auth.animations';
import {
  trim,
  userIdValidator,
} from '../../../../shared/validators/form.validators';

interface LoginForm {
  userId: FormControl<string>;
  password: FormControl<string>;
  role: FormControl<Role>;
  remember: FormControl<boolean>;
}

@Component({
  selector: 'vf-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  animations: [cardEnter, staggerFields, errorShake],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly hidePassword = signal(true);
  readonly submitting = signal(false);
  readonly shakeState = signal<'idle' | 'shake'>('idle');

  readonly roles: ReadonlyArray<{ value: Role; label: string; icon: string }> = [
    { value: 'ADMIN', label: 'Administrator', icon: 'shield_person' },
    { value: 'USER', label: 'General User', icon: 'person' },
  ];

  readonly form: FormGroup<LoginForm> = this.fb.nonNullable.group({
    userId: this.fb.nonNullable.control('', {
      validators: [Validators.required, Validators.minLength(3), userIdValidator],
    }),
    password: this.fb.nonNullable.control('', {
      validators: [Validators.required, Validators.minLength(6)],
    }),
    role: this.fb.nonNullable.control<Role>('USER', { validators: [Validators.required] }),
    remember: this.fb.nonNullable.control(true),
  });

  togglePassword(event?: MouseEvent): void {
    event?.stopPropagation();
    this.hidePassword.update((v) => !v);
  }

  submit(): void {
    if (this.submitting()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.triggerShake();
      return;
    }

    const raw = this.form.getRawValue();
    this.submitting.set(true);

    this.auth
      .login({
        userId: trim(raw.userId),
        password: raw.password,
        role: raw.role,
        remember: raw.remember,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (user) => {
          this.notify.success(`Welcome back, ${user.fullName.split(' ')[0]}`);
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl ?? '/app/dashboard');
        },
        error: (err: { message?: string }) => {
          this.triggerShake();
          this.notify.error(err?.message ?? 'Invalid credentials');
        },
      });
  }

  hasError(controlName: keyof LoginForm, errorKey: string): boolean {
    const c = this.form.controls[controlName];
    return c.touched && c.hasError(errorKey);
  }

  private triggerShake(): void {
    this.shakeState.set('shake');
    setTimeout(() => this.shakeState.set('idle'), 450);
  }
}
