import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { TestsService } from '../../../core/tests/tests.service';
import { readApiError } from '../../../shared/api-errors';
import { AnswerReview } from '../../../shared/questions/answer-review';
import { QuestionForm } from '../../../shared/questions/question-form';
import { QuestionNav } from '../../../shared/questions/question-nav';
import { ScoreSummary } from '../../../shared/questions/score-summary';

/**
 * One test (FR-TEST-05 and 06): the questions one at a time, with every answer saved as it is
 * chosen, then the result. Opening the address again resumes the test or shows its result.
 */
@Component({
  selector: 'app-test-page',
  imports: [
    AnswerReview,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    QuestionForm,
    QuestionNav,
    RouterLink,
    ScoreSummary,
  ],
  templateUrl: './test-page.html',
  styleUrl: './test-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestPage {
  private readonly testsService = inject(TestsService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** From the :attemptId route parameter. */
  readonly attemptId = input.required<string>();

  protected readonly test = rxResource({
    params: () => this.attemptId(),
    stream: ({ params: attemptId }) => this.testsService.getTest(attemptId),
  });

  protected readonly questions = computed(() =>
    this.test.hasValue() ? (this.test.value().questions ?? []) : [],
  );

  /** Chosen option id by question id. Starts with the saved answers. */
  protected readonly answers = linkedSignal<ReadonlyMap<number, number>>(
    () =>
      new Map(
        this.questions().flatMap((q) =>
          q.selectedOptionId === null ? [] : [[q.id, q.selectedOptionId] as const],
        ),
      ),
  );

  /** A resumed test opens on the first question without an answer. */
  protected readonly index = linkedSignal(() =>
    Math.max(
      0,
      this.questions().findIndex((q) => q.selectedOptionId === null),
    ),
  );

  protected readonly question = computed(() => this.questions()[this.index()]);
  protected readonly total = computed(() => this.questions().length);
  protected readonly unanswered = computed(() => this.total() - this.answers().size);
  protected readonly isLast = computed(() => this.index() === this.total() - 1);

  /** Answers that the API does not have yet, sent one at a time so that the latest choice wins. */
  private readonly unsaved = signal<ReadonlyMap<number, number>>(new Map());
  private readonly saving = signal(false);
  protected readonly saveFailed = signal(false);
  protected readonly allSaved = computed(() => this.unsaved().size === 0);

  /** Submitting, or starting the next test. */
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');

  constructor() {
    effect(() => {
      const error = this.test.error();
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.router.navigateByUrl('/404', { skipLocationChange: true });
      }
      if (this.test.hasValue()) {
        this.title.setTitle(`${this.test.value().specializationName} test | Indlela STEM`);
      }
    });
  }

  protected choose(questionId: number, optionId: number): void {
    this.answers.update((current) => new Map(current).set(questionId, optionId));
    this.unsaved.update((current) => new Map(current).set(questionId, optionId));
    this.saveNext();
  }

  protected goTo(index: number): void {
    this.index.set(index);
    this.focusHeading();
  }

  /** Sends the unsaved answers, one after the other. */
  protected saveNext(): void {
    const next = this.unsaved().entries().next();
    if (this.saving() || next.done) {
      return;
    }
    const [questionId, optionId] = next.value;
    this.saving.set(true);
    this.saveFailed.set(false);
    this.testsService.saveAnswer(this.attemptId(), questionId, optionId).subscribe({
      next: () => {
        // The user may have chosen another option meanwhile; then that one still has to be saved.
        if (this.unsaved().get(questionId) === optionId) {
          this.unsaved.update((current) => {
            const rest = new Map(current);
            rest.delete(questionId);
            return rest;
          });
        }
        this.saving.set(false);
        this.saveNext();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (!this.reloadIfClosed(error)) {
          this.saveFailed.set(true);
        }
      },
    });
  }

  protected submit(): void {
    if (this.busy() || this.unanswered() > 0 || !this.allSaved()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    this.testsService.submit(this.attemptId()).subscribe({
      next: (result) => {
        this.test.update(
          (test) => test && { ...test, status: 'submitted', questions: null, result },
        );
        this.busy.set(false);
        this.focusHeading();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        if (!this.reloadIfClosed(error)) {
          this.errorMessage.set(readApiError(error, 'We could not submit your test.').message);
        }
      },
    });
  }

  protected startAgain(specializationSlug: string): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    this.testsService.start(specializationSlug).subscribe({
      next: ({ attemptId }) => {
        this.busy.set(false);
        this.router.navigate(['/tests', attemptId]);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.errorMessage.set(readApiError(error, 'We could not start a new test.').message);
      },
    });
  }

  /** 409: the test ran out of time or was submitted in another tab, so show what became of it. */
  private reloadIfClosed(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse) || error.status !== 409) {
      return false;
    }
    this.unsaved.set(new Map());
    this.test.reload();
    return true;
  }

  /** Moves the keyboard and screen reader to the new heading when the view changes. */
  private focusHeading(): void {
    afterNextRender(
      () => {
        const heading = this.host.nativeElement.querySelector<HTMLElement>('[data-focus]');
        heading?.focus({ preventScroll: true });
        heading?.scrollIntoView?.({ block: 'nearest' });
      },
      { injector: this.injector },
    );
  }
}
