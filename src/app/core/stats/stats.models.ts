/** Counts and averages (SRS 7.3). An average is null when nobody took a quiz or test. */
export interface StatsFigures {
  views: number;
  enrolments: number;
  quizAttempts: number;
  /** Users with at least one quiz attempt. */
  quizTakers: number;
  quizAverage: number | null;
  quizPassRate: number | null;
  testAttempts: number;
  testAverage: number | null;
}

/** One row of the Stats table (FR-STAT-01). */
export interface StatsRow {
  fieldName: string;
  /** null on the summary row of a STEM field (FR-STAT-07). */
  specialization: string | null;
  status: 'published' | 'hidden' | 'deleted' | null;
  figures: StatsFigures;
}

export interface Stats {
  from: string;
  to: string;
  fieldName: string | null;
  /** In the order to show them. */
  rows: StatsRow[];
  totals: StatsFigures;
}

export type StatsSortColumn = 'field' | 'name' | keyof StatsFigures;

export interface StatsQuery {
  /** The first and last day, both included. */
  from: Date;
  to: Date;
  /** null shows all STEM fields. */
  fieldId: string | null;
  sort: StatsSortColumn;
  descending: boolean;
  /** Adds a summary row per STEM field. */
  grouped: boolean;
}

export type StatsFormat = 'xlsx' | 'csv';
