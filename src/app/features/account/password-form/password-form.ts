import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AccountService } from '../../../core/account/account.service';
import { readApiError } from '../../../shared/api-errors';
import { passwordsMatch, strongPassword } from '../../../shared/password.validators';

/** Change the password by giving the current one (FR-ACC-02). */
@Component({
  selector: 'app-password-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './password-form.html',
  styleUrl: '../account-forms.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordForm {
  private readonly account = inject(AccountService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly formDirective = viewChild.required(FormGroupDirective);

  /** Tells password managers which account the new password belongs to. */
  readonly email = input.required<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected readonly hidePassword = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.account.changePassword(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        // Clears "submitted" too, so the empty fields do not turn red.
        this.formDirective().resetForm();
        this.snackBar.open('Your password has been changed.', undefined, { duration: 4000 });
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const { message, fieldErrors } = readApiError(err);
        this.error.set(message);
        for (const [field, messages] of Object.entries(fieldErrors)) {
          this.form.get(field)?.setErrors({ server: messages.join(' ') });
        }
      },
    });
  }
}
