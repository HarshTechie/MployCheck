import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import { Role } from '../../../../core/models/user.model';
import { AdminUser, UserStatus } from '../../services/users.service';

export type UserFormMode = 'create' | 'edit';

export interface UserFormDialogData {
  mode: UserFormMode;
  user?: AdminUser;
}

export interface UserFormResult {
  userId?: string;
  email: string;
  password?: string;
  fullName: string;
  role: Role;
  status: UserStatus;
}

interface UserForm {
  userId: FormControl<string>;
  email: FormControl<string>;
  password: FormControl<string>;
  fullName: FormControl<string>;
  role: FormControl<Role>;
  status: FormControl<UserStatus>;
}

@Component({
  selector: 'vf-user-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './user-form-dialog.component.html',
  styleUrls: ['./user-form-dialog.component.scss'],
})
export class UserFormDialogComponent {
  readonly mode: UserFormMode;
  readonly hidePassword = signal(true);
  readonly submitting = signal(false);
  readonly form: FormGroup<UserForm>;

  constructor(
    private readonly fb: FormBuilder,
    private readonly ref: MatDialogRef<UserFormDialogComponent, UserFormResult | undefined>,
    @Inject(MAT_DIALOG_DATA) public readonly data: UserFormDialogData,
  ) {
    this.mode = data.mode;
    const existing = data.user;

    this.form = this.fb.nonNullable.group<UserForm>({
      userId: this.fb.nonNullable.control(existing?.userId ?? '', {
        validators: [
          Validators.required,
          Validators.minLength(3),
          Validators.pattern(/^[a-zA-Z0-9._-]{3,32}$/),
        ],
      }),
      email: this.fb.nonNullable.control(existing?.email ?? '', {
        validators: [Validators.required, Validators.email],
      }),
      password: this.fb.nonNullable.control('', {
        validators:
          this.mode === 'create'
            ? [
                Validators.required,
                Validators.minLength(8),
                Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/),
              ]
            : [],
      }),
      fullName: this.fb.nonNullable.control(existing?.fullName ?? '', {
        validators: [Validators.required, Validators.minLength(2)],
      }),
      role: this.fb.nonNullable.control<Role>((existing?.role ?? 'USER') as Role, {
        validators: [Validators.required],
      }),
      status: this.fb.nonNullable.control<UserStatus>((existing?.status ?? 'ACTIVE') as UserStatus, {
        validators: [Validators.required],
      }),
    });

    // userId is immutable in edit mode — backend doesn't allow changing it.
    if (this.mode === 'edit') {
      this.form.controls.userId.disable();
    }
  }

  togglePassword(): void {
    this.hidePassword.update((v) => !v);
  }

  cancel(): void {
    this.ref.close(undefined);
  }

  submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const result: UserFormResult = {
      email: raw.email,
      fullName: raw.fullName,
      role: raw.role,
      status: raw.status,
    };

    if (this.mode === 'create') {
      result.userId = raw.userId;
      result.password = raw.password;
    } else if (raw.password) {
      // optional password reset on edit
      result.password = raw.password;
    }

    this.ref.close(result);
  }

  hasError(name: keyof UserForm, key: string): boolean {
    const c = this.form.controls[name];
    return c.touched && c.hasError(key);
  }
}
