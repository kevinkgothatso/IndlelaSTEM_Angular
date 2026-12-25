import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';
import { QuizQuestion } from '../../core/quizzes/quizzes.models';

/** One question to answer: statement, code snippet, question, options. Used by quizzes and tests. */
@Component({
  selector: 'app-question-form',
  imports: [MatRadioModule],
  template: `
    @let q = question();
    <!-- FR-QUIZ-19: explain first; the question is at the bottom. -->
    @if (q.statement) {
      <p class="statement" id="quiz-statement">{{ q.statement }}</p>
    }
    @if (q.codeSnippet) {
      <pre class="code" tabindex="0"><code>{{ q.codeSnippet }}</code></pre>
    }
    <h3 class="question-text" id="quiz-question">{{ q.text }}</h3>
    <mat-radio-group
      class="options"
      aria-labelledby="quiz-question"
      [attr.aria-describedby]="q.statement ? 'quiz-statement' : null"
      [name]="'question-' + q.id"
      [value]="selected()"
      [disabled]="disabled()"
      (change)="choose.emit($event.value)"
    >
      @for (option of q.options; track option.id) {
        <mat-radio-button [value]="option.id">{{ option.text }}</mat-radio-button>
      }
    </mat-radio-group>
  `,
  styleUrl: './question-text.scss',
  styles: `
    .options {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionForm {
  readonly question = input.required<QuizQuestion>();
  /** The id of the chosen option. */
  readonly selected = input<number | null>(null);
  readonly disabled = input(false);
  readonly choose = output<number>();
}
