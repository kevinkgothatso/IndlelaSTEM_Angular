import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MAXIMUM_AGE, MINIMUM_AGE, PROVINCES, SCHOOL_GRADES } from '../../../core/auth/auth.models';
import { safeReturnUrl } from '../../../core/auth/auth.guards';
import { AuthService } from '../../../core/auth/auth.service';
import { readApiError } from '../../../shared/api-errors';
import { passwordsMatch, strongPassword } from '../../../shared/password.validators';
import { Turnstile } from '../../../shared/turnstile/turnstile';
import { AuthLayout } from '../auth-layout/auth-layout';

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    AuthLayout,
    Turnstile,
  ],
  templateUrl: './register.html',
  styleUrl: '../auth-forms.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly grades = SCHOOL_GRADES;
  protected readonly provinces = PROVINCES;
  protected readonly minimumAge = MINIMUM_AGE;

  private readonly today = new Date();
  /** Latest allowed birth date: MINIMUM_AGE years ago. */
  protected readonly maxBirthDate = new Date(
    this.today.getFullYear() - MINIMUM_AGE,
    this.today.getMonth(),
    this.today.getDate(),
  );
  protected readonly minBirthDate = new Date(
    this.today.getFullYear() - MAXIMUM_AGE,
    this.today.getMonth(),
    this.today.getDate(),
  );
  /** The calendar opens around a typical learner's age. */
  protected readonly calendarStart = new Date(this.today.getFullYear() - 16, 0, 1);

  protected readonly form = inject(FormBuilder).group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required],
      dateOfBirth: [null as Date | null, Validators.required],
      schoolGrade: [null as number | null],
      province: [null as string | null],
      acceptPrivacy: [false, Validators.requiredTrue],
      turnstileToken: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  private readonly turnstile = viewChild.required(Turnstile);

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

    const value = this.form.getRawValue();
    this.auth
      .register({
        firstName: value.firstName!.trim(),
        lastName: value.lastName!.trim(),
        email: value.email!.trim(),
        password: value.password!,
        confirmPassword: value.confirmPassword!,
        dateOfBirth: toIsoDate(value.dateOfBirth!),
        acceptPrivacy: value.acceptPrivacy!,
        schoolGrade: value.schoolGrade,
        province: value.province,
        turnstileToken: value.turnstileToken!,
      })
      .subscribe({
        next: () => {
          // FR-REG-08: logged in and returned to the page they came from.
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(safeReturnUrl(returnUrl));
        },
        error: (err) => {
          this.submitting.set(false);
          this.turnstile().reset();
          const { message, fieldErrors } = readApiError(err);
          this.error.set(message);
          for (const [field, messages] of Object.entries(fieldErrors)) {
            const control = this.form.get(field);
            control?.setErrors({ server: messages.join(' ') });
            control?.markAsTouched();
          }
        },
      });
  }
}

/** Local date as yyyy-MM-dd, without time zone shifts. */
function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
