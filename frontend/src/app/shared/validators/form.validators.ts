import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const USER_ID_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;

export const userIdValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = (control.value ?? '').toString().trim();
  if (!value) return null;
  return USER_ID_PATTERN.test(value) ? null : { userId: true };
};

export const strongPasswordValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value: string = control.value ?? '';
  if (!value) return null;
  const checks = {
    length: value.length >= 8,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    digit: /\d/.test(value),
  };
  const passed = Object.values(checks).every(Boolean);
  return passed ? null : { strength: checks };
};

export function trim(value: string | null | undefined): string {
  return (value ?? '').toString().trim();
}
