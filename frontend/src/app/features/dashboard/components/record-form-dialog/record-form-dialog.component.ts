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
import { RecordStatus, VerificationRecord } from '../../models/record.model';

export type RecordFormMode = 'create' | 'edit';

export interface RecordFormDialogData {
  mode: RecordFormMode;
  record?: VerificationRecord;
  /** Caller passes the current user's role — admin gets a status field, owner doesn't. */
  actorRole: Role;
}

export interface RecordFormResult {
  title: string;
  description?: string;
  category: string;
  status?: RecordStatus;
}

interface RecordForm {
  title: FormControl<string>;
  description: FormControl<string>;
  category: FormControl<string>;
  status: FormControl<RecordStatus>;
}

const CATEGORIES = [
  'KYC',
  'Address Proof',
  'Income Verification',
  'Employment History',
  'Education',
  'Reference Check',
];

@Component({
  selector: 'vf-record-form-dialog',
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
  templateUrl: './record-form-dialog.component.html',
  styleUrls: ['./record-form-dialog.component.scss'],
})
export class RecordFormDialogComponent {
  readonly mode: RecordFormMode;
  readonly isAdmin: boolean;
  readonly submitting = signal(false);
  readonly form: FormGroup<RecordForm>;
  readonly categories = CATEGORIES;

  constructor(
    private readonly fb: FormBuilder,
    private readonly ref: MatDialogRef<RecordFormDialogComponent, RecordFormResult | undefined>,
    @Inject(MAT_DIALOG_DATA) public readonly data: RecordFormDialogData,
  ) {
    this.mode = data.mode;
    this.isAdmin = data.actorRole === 'ADMIN';
    const existing = data.record;

    this.form = this.fb.nonNullable.group<RecordForm>({
      title: this.fb.nonNullable.control(existing?.title ?? '', {
        validators: [Validators.required, Validators.minLength(2), Validators.maxLength(160)],
      }),
      description: this.fb.nonNullable.control('', {
        validators: [Validators.maxLength(2000)],
      }),
      category: this.fb.nonNullable.control(existing?.category ?? '', {
        validators: [Validators.required],
      }),
      status: this.fb.nonNullable.control<RecordStatus>(
        (existing?.status ?? 'PENDING') as RecordStatus,
        { validators: [Validators.required] },
      ),
    });

    // Only admins (and only in edit mode) get to change the verification status.
    if (this.mode === 'create' || !this.isAdmin) {
      this.form.controls.status.disable();
    }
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
    const result: RecordFormResult = {
      title: raw.title.trim(),
      description: raw.description?.trim() || undefined,
      category: raw.category,
    };

    // Admins editing an existing record may set status.
    if (this.mode === 'edit' && this.isAdmin) {
      result.status = raw.status;
    }

    this.ref.close(result);
  }

  hasError(name: keyof RecordForm, key: string): boolean {
    const c = this.form.controls[name];
    return c.touched && c.hasError(key);
  }
}
