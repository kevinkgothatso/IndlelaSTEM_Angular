import { QuizQuestion, QuizResult } from '../quizzes/quizzes.models';

/** A specialization the user can write a test on (FR-TEST-01). */
export interface TestCard {
  slug: string;
  name: string;
  fieldName: string;
  cardIntro: string;
  questionCount: number;
  attemptCount: number;
  bestScorePercent: number | null;
  latestScorePercent: number | null;
  inProgress: TestInProgress | null;
}

export interface TestInProgress {
  attemptId: string;
  answeredCount: number;
  totalQuestions: number;
  expiresAtUtc: string;
}

export interface StartedTest {
  attemptId: string;
  /** True when the test was already in progress (FR-TEST-04). */
  resumed: boolean;
}

/** One test: the questions while it is in progress, the result once it is submitted. */
export interface Test {
  attemptId: string;
  status: 'inProgress' | 'submitted' | 'abandoned';
  specializationSlug: string;
  specializationName: string;
  fieldSlug: string;
  fieldName: string;
  expiresAtUtc: string;
  questions: TestQuestion[] | null;
  result: QuizResult | null;
}

export interface TestQuestion extends QuizQuestion {
  /** The saved answer (FR-TEST-05). */
  selectedOptionId: number | null;
}
