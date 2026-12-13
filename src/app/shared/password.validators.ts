import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** FR-REG-04: at least 8 characters with an upper-case letter, a lower-case letter and a digit. */
export const strongPassword: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value: string = control.value ?? '';
  if (!value) return null;
  const ok = value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value);
  return ok ? null : { strongPassword: true };
};

/** Group validator: confirmPassword must equal password. */
export const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword');
  if (!confirm) return null;
  const mismatch = !!confirm.value && password !== confirm.value;
  const errors = { ...(confirm.errors ?? {}) };
  if (mismatch) {
    errors['mismatch'] = true;
  } else {
    delete errors['mismatch'];
  }
  confirm.setErrors(Object.keys(errors).length ? errors : null);
  return null;
};
