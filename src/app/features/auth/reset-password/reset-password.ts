import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { readApiError } from '../../../shared/api-errors';
import { passwordsMatch, strongPassword } from '../../../shared/password.validators';
import { AuthLayout } from '../auth-layout/auth-layout';

/** Opened from the link in the password reset email: /reset-password?email=...&token=... */
@Component({
  selector: 'app-reset-password',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    AuthLayout,
  ],
  templateUrl: './reset-password.html',
  styleUrl: '../auth-forms.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPassword {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly email = this.params.get('email') ?? '';
  protected readonly token = this.params.get('token') ?? '';
  protected readonly linkIsValid = !!this.email && !!this.token;

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected readonly hidePassword = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    this.auth
      .resetPassword({ email: this.email, token: this.token, ...this.form.getRawValue() })
      .subscribe({
        next: () => this.router.navigate(['/login'], { queryParams: { reset: 1 } }),
        error: (err) => {
          this.submitting.set(false);
          const { message, fieldErrors } = readApiError(err);
          this.error.set(fieldErrors['password']?.join(' ') ?? message);
        },
      });
  }
}
