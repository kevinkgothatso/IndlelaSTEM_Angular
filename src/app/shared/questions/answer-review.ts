import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { QuizResultQuestion } from '../../core/quizzes/quizzes.models';

/** Every question of a graded attempt with the user's answer and the correct one (FR-QUIZ-06, FR-TEST-06). */
@Component({
  selector: 'app-answer-review',
  imports: [MatIconModule],
  templateUrl: './answer-review.html',
  styleUrls: ['./question-text.scss', './answer-review.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnswerReview {
  readonly questions = input.required<readonly QuizResultQuestion[]>();
}
