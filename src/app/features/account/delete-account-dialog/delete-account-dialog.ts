import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AccountService } from '../../../core/account/account.service';
import { readApiError } from '../../../shared/api-errors';

/** Asks for the password, then deletes the account (FR-ACC-05). Closes with true when deleted. */
@Component({
  selector: 'app-delete-account-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>Delete your account?</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <mat-dialog-content class="dialog-content">
        <p>
          This cannot be undone. You will be logged out and cannot log in again with this account.
          To keep a copy of your results, download your data first.
        </p>
        @if (error()) {
          <p class="dialog-error" role="alert">{{ error() }}</p>
        }
        <mat-form-field appearance="outline">
          <mat-label>Your password</mat-label>
          <input
            matInput
            type="password"
            formControlName="password"
            autocomplete="current-password"
          />
          @if (form.controls.password.getError('server'); as message) {
            <mat-error>{{ message }}</mat-error>
          } @else if (form.controls.password.hasError('required')) {
            <mat-error>Enter your password to confirm.</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" class="destructive" [disabled]="deleting()">
          Delete my account
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    p {
      margin: 0;
      line-height: 1.6;
    }

    .destructive:not(:disabled) {
      background-color: var(--color-tertiary);
      color: var(--color-white);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteAccountDialog {
  private readonly account = inject(AccountService);
  private readonly dialogRef = inject<MatDialogRef<DeleteAccountDialog, boolean>>(MatDialogRef);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', Validators.required],
  });
  protected readonly deleting = signal(false);
  protected readonly error = signal('');

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.deleting.set(true);
    this.error.set('');
    // Closing half-way would hide the result.
    this.dialogRef.disableClose = true;
    this.account.deleteAccount(this.form.getRawValue().password).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err: unknown) => {
        this.deleting.set(false);
        this.dialogRef.disableClose = false;
        const { message, fieldErrors } = readApiError(err);
        if (fieldErrors['password']) {
          this.form.controls.password.setErrors({ server: fieldErrors['password'].join(' ') });
        } else {
          this.error.set(message);
        }
      },
    });
  }
}
