import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../../../core/auth/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  cardEnter,
  errorShake,
  staggerFields,
} from '../../../../shared/animations/auth.animations';
import {
  strongPasswordValidator,
  trim,
  userIdValidator,
} from '../../../../shared/validators/form.validators';

interface RegisterForm {
  userId: FormControl<string>;
  fullName: FormControl<string>;
  email: FormControl<string>;
  password: FormControl<string>;
  confirmPassword: FormControl<string>;
}

/** Cross-field validator — confirmPassword must equal password. */
const passwordsMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const pw = group.get('password')?.value;
  const cpw = group.get('confirmPassword')?.value;
  if (!pw || !cpw) return null;
  return pw === cpw ? null : { passwordsMismatch: true };
};

@Component({
  selector: 'vf-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  animations: [cardEnter, staggerFields, errorShake],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly hidePassword = signal(true);
  readonly hideConfirm = signal(true);
  readonly submitting = signal(false);
  readonly shakeState = signal<'idle' | 'shake'>('idle');

  readonly form: FormGroup<RegisterForm> = this.fb.nonNullable.group(
    {
      userId: this.fb.nonNullable.control('', {
        validators: [Validators.required, Validators.minLength(3), userIdValidator],
      }),
      fullName: this.fb.nonNullable.control('', {
        validators: [Validators.required, Validators.minLength(2)],
      }),
      email: this.fb.nonNullable.control('', {
        validators: [Validators.required, Validators.email],
      }),
      password: this.fb.nonNullable.control('', {
        validators: [Validators.required, Validators.minLength(8), strongPasswordValidator],
      }),
      confirmPassword: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    },
    { validators: [passwordsMatchValidator] },
  );

  togglePassword(event?: MouseEvent): void {
    event?.stopPropagation();
    this.hidePassword.update((v) => !v);
  }

  toggleConfirm(event?: MouseEvent): void {
    event?.stopPropagation();
    this.hideConfirm.update((v) => !v);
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
      .register({
        userId: trim(raw.userId),
        fullName: trim(raw.fullName),
        email: trim(raw.email).toLowerCase(),
        password: raw.password,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (user) => {
          this.notify.success(`Welcome to VerifyFlow, ${user.fullName.split(' ')[0]}`);
          this.router.navigateByUrl('/app/dashboard');
        },
        error: (err: { message?: string }) => {
          this.triggerShake();
          this.notify.error(err?.message ?? 'Could not create account');
        },
      });
  }

  hasError(controlName: keyof RegisterForm, errorKey: string): boolean {
    const c = this.form.controls[controlName];
    return c.touched && c.hasError(errorKey);
  }

  passwordsMismatch(): boolean {
    return (
      this.form.hasError('passwordsMismatch') &&
      (this.form.controls.confirmPassword.touched || this.form.controls.confirmPassword.dirty)
    );
  }

  private triggerShake(): void {
    this.shakeState.set('shake');
    setTimeout(() => this.shakeState.set('idle'), 450);
  }
}
