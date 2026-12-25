import { QuizResult, QuizType } from '../quizzes/quizzes.models';

/** What was written: one quiz, or a test. */
export interface AttemptKind {
  type: 'quiz' | 'test';
  /** Null for a test. */
  quizType: QuizType | null;
  /** Set for Specific quizzes only. */
  topicName: string | null;
}

/** The scores of one specialization the user has written a quiz or test on (FR-GRD-01 and 02). */
export interface SpecializationGrades {
  slug: string;
  name: string;
  fieldSlug: string;
  fieldName: string;
  /** False when an admin has hidden or deleted it. The grades are kept. */
  isAvailable: boolean;
  quizAttemptCount: number;
  testAttemptCount: number;
  bestScorePercent: number;
  latestAttemptAtUtc: string;
  /** Newest first. */
  attempts: AttemptRow[];
}

export interface AttemptRow extends AttemptKind {
  attemptId: string;
  submittedAtUtc: string;
  scorePercent: number;
  passed: boolean;
  /** The best score of this quiz, or of the tests. */
  isBest: boolean;
}

/** One graded attempt with the answers (FR-GRD-03). */
export interface AttemptDetail extends AttemptKind {
  specializationName: string;
  fieldName: string;
  submittedAtUtc: string;
  result: QuizResult;
}

/** "Basic quiz", "CSS quiz" or "Test". */
export function attemptLabel({ type, quizType, topicName }: AttemptKind): string {
  if (type === 'test') {
    return 'Test';
  }
  switch (quizType) {
    case 'basic':
      return 'Basic quiz';
    case 'advanced':
      return 'Advanced quiz';
    default:
      return `${topicName ?? 'Specific'} quiz`;
  }
}
