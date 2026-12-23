import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AccountService } from '../../../core/account/account.service';
import { CurrentUser, PROVINCES, SCHOOL_GRADES } from '../../../core/auth/auth.models';
import { readApiError } from '../../../shared/api-errors';

/** View and edit the name, school grade and province (FR-ACC-01). */
@Component({
  selector: 'app-profile-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './profile-form.html',
  styleUrl: '../account-forms.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileForm implements OnInit {
  private readonly account = inject(AccountService);
  private readonly snackBar = inject(MatSnackBar);

  readonly user = input.required<CurrentUser>();

  protected readonly grades = SCHOOL_GRADES;
  protected readonly provinces = PROVINCES;
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  /** dd/MM/yyyy, as everywhere in the app. */
  protected readonly dateOfBirth = computed(() =>
    this.user().dateOfBirth?.split('-').reverse().join('/'),
  );

  protected readonly form = inject(FormBuilder).group({
    firstName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    schoolGrade: [null as number | null],
    province: [null as string | null],
  });

  ngOnInit(): void {
    this.show(this.user());
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    this.account
      .updateProfile({
        firstName: value.firstName!.trim(),
        lastName: value.lastName!.trim(),
        schoolGrade: value.schoolGrade,
        province: value.province,
      })
      .subscribe({
        next: (user) => {
          this.saving.set(false);
          this.show(user);
          this.snackBar.open('Your details have been saved.', undefined, { duration: 4000 });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          const { message, fieldErrors } = readApiError(err);
          this.error.set(message);
          for (const [field, messages] of Object.entries(fieldErrors)) {
            this.form.get(field)?.setErrors({ server: messages.join(' ') });
          }
          this.form.markAllAsTouched();
        },
      });
  }

  private show(user: CurrentUser): void {
    this.form.reset({
      firstName: user.firstName,
      lastName: user.lastName,
      schoolGrade: user.schoolGrade,
      province: user.province,
    });
  }
}
