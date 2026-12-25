import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { TestCard } from '../../../core/tests/tests.models';
import { TestsService } from '../../../core/tests/tests.service';
import { readApiError } from '../../../shared/api-errors';
import { passLabel } from '../../../shared/questions/pass-mark';

/** The Test yourself page: the specializations the user can write a test on (FR-TEST-01, 02 and 04). */
@Component({
  selector: 'app-test-list',
  imports: [DatePipe, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './test-list.html',
  styleUrl: './test-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestList {
  private readonly testsService = inject(TestsService);
  private readonly router = inject(Router);

  protected readonly tests = rxResource({ stream: () => this.testsService.getTests() });
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly passLabel = passLabel;

  protected action(test: TestCard): string {
    if (test.inProgress) {
      return 'Resume test';
    }
    return test.attemptCount > 0 ? 'Write again' : 'Start test';
  }

  /** The API starts a new test, or gives back the one in progress. */
  protected start(test: TestCard): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    this.testsService.start(test.slug).subscribe({
      next: ({ attemptId }) => this.router.navigate(['/tests', attemptId]),
      error: (error: unknown) => {
        this.errorMessage.set(readApiError(error, 'We could not start this test.').message);
        this.busy.set(false);
      },
    });
  }
}
