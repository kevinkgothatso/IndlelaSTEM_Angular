import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { attemptLabel } from '../../../core/grades/grades.models';
import { GradesService } from '../../../core/grades/grades.service';
import { AnswerReview } from '../../../shared/questions/answer-review';
import { ScoreSummary } from '../../../shared/questions/score-summary';

/** One graded quiz or test: the score, the user's answers and the correct answers (FR-GRD-03). */
@Component({
  selector: 'app-attempt-page',
  imports: [
    AnswerReview,
    DatePipe,
    MatButtonModule,
    MatProgressSpinnerModule,
    RouterLink,
    ScoreSummary,
  ],
  template: `
    @if (attempt.hasValue()) {
      @let current = attempt.value();
      <header class="title-row">
        <h1 class="section-title">{{ current.specializationName }}: {{ label(current) }}</h1>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a routerLink="/grading" queryParamsHandling="preserve">Grading</a>
          <span class="separator" aria-hidden="true">&rsaquo;</span>
          <span aria-current="page">{{ label(current) }}</span>
        </nav>
      </header>

      <section class="text-card">
        <h2 class="text-heading">Your result</h2>
        <app-score-summary [result]="current.result" />
        <p class="written">
          {{ current.fieldName }}. Written on
          {{ current.submittedAtUtc | date: 'dd/MM/yyyy HH:mm' : '+0200' }}.
        </p>
        <a mat-stroked-button routerLink="/grading" queryParamsHandling="preserve">
          Back to grading
        </a>
      </section>
      <app-answer-review [questions]="current.result.questions" />
    } @else if (attempt.isLoading()) {
      <div class="page-loading"><mat-spinner diameter="40" aria-label="Loading" /></div>
    } @else {
      <p class="state-message">
        We could not load this attempt.
        <button mat-button type="button" (click)="attempt.reload()">Try again</button>
      </p>
    }
  `,
  styles: `
    .written {
      margin: 0 0 16px;
      color: var(--color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttemptPage {
  private readonly gradesService = inject(GradesService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  /** From the :attemptId route parameter. */
  readonly attemptId = input.required<string>();

  protected readonly attempt = rxResource({
    params: () => this.attemptId(),
    stream: ({ params: attemptId }) => this.gradesService.getAttempt(attemptId),
  });

  protected readonly label = attemptLabel;

  constructor() {
    effect(() => {
      const error = this.attempt.error();
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.router.navigateByUrl('/404', { skipLocationChange: true });
      }
      if (this.attempt.hasValue()) {
        const current = this.attempt.value();
        this.title.setTitle(
          `${current.specializationName}: ${attemptLabel(current)} | Indlela STEM`,
        );
      }
    });
  }
}
