export type QuizType = 'basic' | 'advanced' | 'specific';

/** Whether the current user is enrolled in a specialization (FR-ENR). */
export interface EnrolmentStatus {
  isEnrolled: boolean;
  enrolledAtUtc: string | null;
}

/** One quiz to choose: Basic, Advanced, or Specific on one language or tool (FR-QUIZ-16). */
export interface QuizCard {
  type: QuizType;
  topicSlug: string | null;
  topicName: string | null;
  questionCount: number;
  attemptCount: number;
  bestScorePercent: number | null;
  latestScorePercent: number | null;
}

/** The questions of one quiz. The API never sends the correct answers here (FR-QUIZ-04). */
export interface Quiz {
  type: QuizType;
  topicSlug: string | null;
  topicName: string | null;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: number;
  /** Explains the idea before the question is asked (FR-QUIZ-19). */
  statement: string | null;
  text: string;
  codeSnippet: string | null;
  options: QuizOption[];
}

export interface QuizOption {
  id: number;
  text: string;
}

export interface QuizAnswer {
  questionId: number;
  optionId: number;
}

/** The graded attempt (FR-QUIZ-05 and 06). */
export interface QuizResult {
  attemptId: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  passed: boolean;
  questions: QuizResultQuestion[];
}

export interface QuizResultQuestion extends QuizQuestion {
  selectedOptionId: number;
  correctOptionId: number;
  isCorrect: boolean;
  explanation: string | null;
}
