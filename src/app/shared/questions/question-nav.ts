import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { QuizQuestion } from '../../core/quizzes/quizzes.models';

/** Numbered buttons to jump to any question, filled in when it has an answer (FR-QUIZ-18). */
@Component({
  selector: 'app-question-nav',
  template: `
    <ul class="jump" aria-label="Go to a question">
      @for (item of questions(); track item.id) {
        <li>
          <button
            type="button"
            [class.answered]="answers().has(item.id)"
            [attr.aria-current]="$index === index() ? 'step' : null"
            [attr.aria-label]="
              'Question ' +
              ($index + 1) +
              (answers().has(item.id) ? ', answered' : ', not answered')
            "
            (click)="goTo.emit($index)"
          >
            {{ $index + 1 }}
          </button>
        </li>
      }
    </ul>
  `,
  styleUrl: './question-nav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionNav {
  readonly questions = input.required<readonly QuizQuestion[]>();
  /** Chosen option id by question id. */
  readonly answers = input.required<ReadonlyMap<number, number>>();
  readonly index = input.required<number>();
  readonly goTo = output<number>();
}
