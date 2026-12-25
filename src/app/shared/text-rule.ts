import { AbstractControl, ValidatorFn } from '@angular/forms';

/**
 * Checks the length of typed text without the spaces around it, as the API does. The error is the
 * message to show: `control.getError('message')`.
 */
export function textRule(
  label: string,
  { min = 0, max, required = true }: { min?: number; max: number; required?: boolean },
): ValidatorFn {
  return (control) => {
    const length = ((control.value as string | null) ?? '').trim().length;
    if (length === 0) {
      return required ? { message: `Enter ${label}.` } : null;
    }
    if (length < min || length > max) {
      return {
        message: min > 0 ? `Use ${min} to ${max} characters.` : `Use at most ${max} characters.`,
      };
    }
    return null;
  };
}

/** The message of a `textRule`, or an empty string. */
export function ruleMessage(control: AbstractControl | null): string {
  return (control?.getError('message') as string | undefined) ?? '';
}

/** Trimmed text, or null when there is none. */
export function textOrNull(value: string | null | undefined): string | null {
  return value?.trim() || null;
}
