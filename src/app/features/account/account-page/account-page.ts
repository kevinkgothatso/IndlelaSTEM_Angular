import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { AccountService } from '../../../core/account/account.service';
import { readApiError } from '../../../shared/api-errors';
import { DeleteAccountDialog } from '../delete-account-dialog/delete-account-dialog';
import { MyEnrolments } from '../my-enrolments/my-enrolments';
import { PasswordForm } from '../password-form/password-form';
import { ProfileForm } from '../profile-form/profile-form';
import { TestYourselfSetting } from '../test-yourself-setting/test-yourself-setting';

/** Account page (FR-ACC): profile, password, enrolments, Test yourself, download my data and delete account. */
@Component({
  selector: 'app-account-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MyEnrolments,
    PasswordForm,
    ProfileForm,
    TestYourselfSetting,
  ],
  templateUrl: './account-page.html',
  styleUrl: './account-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPage {
  private readonly account = inject(AccountService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly profile = rxResource({ stream: () => this.account.getProfile() });

  protected readonly downloading = signal(false);
  protected readonly downloadError = signal('');

  /** FR-ACC-04. */
  protected download(): void {
    this.downloading.set(true);
    this.downloadError.set('');
    this.account.exportData().subscribe({
      next: (file) => {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = `indlela-stem-my-data-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        // Give the browser a moment to start the download before the address stops working.
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        this.downloading.set(false);
      },
      error: () => {
        // The error body is a Blob here, so there is no API message to read.
        this.downloadError.set('We could not prepare your file. Please try again.');
        this.downloading.set(false);
      },
    });
  }

  /** FR-ACC-05. The dialog asks for the password and deletes the account. */
  protected openDelete(): void {
    this.dialog
      .open<DeleteAccountDialog, void, boolean>(DeleteAccountDialog, { maxWidth: 480 })
      .afterClosed()
      .subscribe((deleted) => {
        if (deleted) {
          this.snackBar.open('Your account has been deleted.', 'OK', { duration: 8000 });
          this.router.navigateByUrl('/');
        }
      });
  }

  protected loadError(): string {
    return readApiError(this.profile.error(), 'We could not load your account.').message;
  }
}
