import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { QuizResult } from '../../core/quizzes/quizzes.models';

/** The score, Pass or Fail, and the number of right answers (FR-QUIZ-05, FR-TEST-06). */
@Component({
  selector: 'app-score-summary',
  imports: [MatIconModule],
  template: `
    @let graded = result();
    <p class="score" [class.failed]="!graded.passed">
      <mat-icon aria-hidden="true">{{ graded.passed ? 'check_circle' : 'cancel' }}</mat-icon>
      <span>{{ graded.scorePercent }}%</span>
      <span class="outcome">{{ graded.passed ? 'Pass' : 'Fail' }}</span>
    </p>
    <p class="muted">
      You got {{ graded.correctCount }} of {{ graded.totalQuestions }} questions right. The pass
      mark is 50%.
    </p>
  `,
  styles: `
    .score {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 8px;
      font: 400 2.4rem var(--font-title);
      color: var(--color-primary);

      mat-icon {
        width: 40px;
        height: 40px;
        font-size: 40px;
      }

      &.failed {
        color: var(--color-tertiary);
      }
    }

    .muted {
      margin: 0 0 16px;
      color: var(--color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScoreSummary {
  readonly result = input.required<QuizResult>();
}
