import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { MyEnrolment } from '../../../core/account/account.models';
import { AccountService } from '../../../core/account/account.service';
import { QuizzesService } from '../../../core/quizzes/quizzes.service';
import { readApiError } from '../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';

/** The specializations the user is enrolled in, with an Unenrol button for each (FR-ACC-03). */
@Component({
  selector: 'app-my-enrolments',
  imports: [DatePipe, MatButtonModule, MatProgressSpinnerModule, RouterLink],
  templateUrl: './my-enrolments.html',
  styleUrl: './my-enrolments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyEnrolments {
  private readonly account = inject(AccountService);
  private readonly quizzes = inject(QuizzesService);
  private readonly dialog = inject(MatDialog);

  protected readonly enrolments = rxResource({ stream: () => this.account.getEnrolments() });
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected confirmUnenrol(enrolment: MyEnrolment): void {
    const data: ConfirmDialogData = {
      title: `Unenrol from ${enrolment.name}?`,
      message: enrolment.isAvailable
        ? 'Your quiz scores are kept. You can enrol again at any time.'
        : 'Your quiz scores are kept. You can enrol again only when it is available again.',
      confirmLabel: 'Unenrol',
    };
    this.dialog
      .open(ConfirmDialog, { data, maxWidth: 420 })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.unenrol(enrolment);
        }
      });
  }

  private unenrol(enrolment: MyEnrolment): void {
    this.busy.set(true);
    this.error.set('');
    this.quizzes.unenrol(enrolment.slug).subscribe({
      next: () => {
        this.enrolments.update((list) => list?.filter((e) => e.slug !== enrolment.slug));
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.error.set(readApiError(err).message);
        this.busy.set(false);
      },
    });
  }
}
