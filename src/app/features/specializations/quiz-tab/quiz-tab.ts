import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { Observable, map, of } from 'rxjs';
import { Quiz, QuizCard, QuizResult } from '../../../core/quizzes/quizzes.models';
import { QuizzesService } from '../../../core/quizzes/quizzes.service';
import { readVideoLink } from '../../../core/videos/video-link';
import { VideosService } from '../../../core/videos/videos.service';
import { readApiError } from '../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { CanLeave } from '../../../shared/leave-guard';
import { AnswerReview } from '../../../shared/questions/answer-review';
import { passLabel } from '../../../shared/questions/pass-mark';
import { QuestionForm } from '../../../shared/questions/question-form';
import { QuestionNav } from '../../../shared/questions/question-nav';
import { ScoreSummary } from '../../../shared/questions/score-summary';

/**
 * The Comprehension quiz tab for an enrolled user (FR-QUIZ): choose a quiz, answer its questions
 * one at a time, then see the result with the correct answers.
 */
@Component({
  selector: 'app-quiz-tab',
  imports: [
    AnswerReview,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    NgTemplateOutlet,
    QuestionForm,
    QuestionNav,
    RouterLink,
    ScoreSummary,
  ],
  templateUrl: './quiz-tab.html',
  styleUrl: './quiz-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
})
export class QuizTab implements CanLeave {
  private readonly quizzesService = inject(QuizzesService);
  private readonly videosService = inject(VideosService);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly slug = input.required<string>();
  readonly specializationName = input.required<string>();
  readonly fieldSlug = input.required<string>();
  readonly fieldName = input.required<string>();

  protected readonly cards = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.quizzesService.getQuizzes(slug),
  });

  private readonly allCards = computed(() => (this.cards.hasValue() ? this.cards.value() : []));
  protected readonly mainCards = computed(() => this.allCards().filter((c) => c.type !== 'specific'));
  protected readonly topicCards = computed(() => this.allCards().filter((c) => c.type === 'specific'));

  /** The quiz being answered or reviewed; null shows the list of quizzes. */
  protected readonly quiz = signal<Quiz | null>(null);
  protected readonly result = signal<QuizResult | null>(null);
  protected readonly index = signal(0);

  /** Chosen option id by question id. */
  protected readonly answers = signal<ReadonlyMap<number, number>>(new Map());
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly question = computed(() => this.quiz()?.questions[this.index()]);
  protected readonly total = computed(() => this.quiz()?.questions.length ?? 0);
  protected readonly unanswered = computed(() => this.total() - this.answers().size);
  protected readonly isLast = computed(() => this.index() === this.total() - 1);

  /** True from the first result on, so that the videos are loaded once. */
  private readonly showVideos = linkedSignal<boolean, boolean>({
    source: () => this.result() !== null,
    computation: (hasResult, previous) => hasResult || (previous?.value ?? false),
  });

  /** FR-QUIZ-07: the videos of the specialization. */
  private readonly videos = rxResource({
    params: () => (this.showVideos() ? this.slug() : undefined),
    stream: ({ params: slug }) => this.videosService.getVideos(slug),
  });
  protected readonly videoLinks = computed(() =>
    (this.videos.hasValue() ? this.videos.value() : []).map((video) => ({
      id: video.id,
      title: video.title,
      speaker: [video.speakerName, video.speakerJobTitle].filter((text) => text).join(', '),
      // An uploaded file opens in the browser's own player.
      url: video.externalUrl ?? this.videosService.streamUrl(video.id),
      site: video.externalUrl ? readVideoLink(video.externalUrl).site : null,
    })),
  );

  protected title(quiz: Pick<Quiz, 'type' | 'topicName'>): string {
    switch (quiz.type) {
      case 'basic':
        return 'Basic';
      case 'advanced':
        return 'Advanced';
      case 'specific':
        return quiz.topicName ?? 'Specific';
    }
  }

  protected description(card: QuizCard): string {
    return card.type === 'basic'
      ? 'No experience needed. Each question first explains an idea, then asks about it.'
      : 'A taste of what comes later in the course, such as design patterns and security, explained step by step.';
  }

  protected readonly passLabel = passLabel;

  protected start(quiz: Pick<Quiz, 'type' | 'topicSlug'>): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    this.quizzesService.getQuiz(this.slug(), quiz.type, quiz.topicSlug).subscribe({
      next: (loaded) => {
        this.quiz.set(loaded);
        this.result.set(null);
        this.answers.set(new Map());
        this.index.set(0);
        this.busy.set(false);
        this.focusHeading();
      },
      error: (error: unknown) => {
        this.errorMessage.set(readApiError(error, 'We could not load this quiz.').message);
        this.busy.set(false);
      },
    });
  }

  protected choose(questionId: number, optionId: number): void {
    this.answers.update((current) => new Map(current).set(questionId, optionId));
  }

  protected goTo(index: number): void {
    this.index.set(index);
    this.focusHeading();
  }

  protected submit(): void {
    const quiz = this.quiz();
    if (!quiz || this.busy() || this.unanswered() > 0) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set('');
    const answers = [...this.answers()].map(([questionId, optionId]) => ({ questionId, optionId }));
    this.quizzesService.submitQuiz(this.slug(), quiz.type, quiz.topicSlug, answers).subscribe({
      next: (result) => {
        this.result.set(result);
        this.busy.set(false);
        this.focusHeading();
      },
      error: (error: unknown) => {
        this.errorMessage.set(readApiError(error, 'We could not submit your answers.').message);
        this.busy.set(false);
      },
    });
  }

  hasUnsentAnswers(): boolean {
    return this.quiz() !== null && this.result() === null && this.answers().size > 0;
  }

  /** Back to the list. */
  protected leave(): void {
    this.canLeave().subscribe((confirmed) => {
      if (confirmed) {
        this.showList();
      }
    });
  }

  /** Closing or reloading the browser tab: the browser asks, in its own words. */
  protected warnBeforeUnload(event: Event): void {
    if (this.hasUnsentAnswers()) {
      event.preventDefault();
    }
  }

  /** Asks first when there are answers that have not been submitted (FR-QUIZ-18). */
  canLeave(): Observable<boolean> {
    if (!this.hasUnsentAnswers()) {
      return of(true);
    }
    const data: ConfirmDialogData = {
      title: 'Leave this quiz?',
      message: 'Your answers have not been submitted and will be lost.',
      confirmLabel: 'Leave quiz',
      destructive: true,
    };
    return this.dialog
      .open(ConfirmDialog, { data, maxWidth: 420 })
      .afterClosed()
      .pipe(map((confirmed) => confirmed === true));
  }

  private showList(): void {
    this.quiz.set(null);
    this.result.set(null);
    this.errorMessage.set('');
    this.cards.reload();
    this.focusHeading();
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
