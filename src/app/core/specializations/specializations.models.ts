/** The specialization page: the Information tab (FR-SPC). */
export interface SpecializationPage {
  slug: string;
  name: string;
  fieldSlug: string;
  fieldName: string;
  /** The person who works in it, for headings: "software developer". */
  practitionerTitle: string | null;
  practitionerTitlePlural: string | null;
  overview: string | null;
  /** What is studied at a tertiary institution (FR-SPC-03). */
  tertiaryStudy: string | null;
  /** What people in this field do every day at work (FR-SPC-04). */
  dayToDayWork: string | null;
  /** Running a business in this field (FR-SPC-05). */
  businessOpportunities: string | null;
  /** Digital and physical tools, as short names. */
  tools: string[];
  /** Technologies and tools: the basic first paragraph. */
  toolsSummary: string | null;
  /** Technologies and tools: the detailed second part. */
  toolsDetail: string | null;
  salary: SalaryRange | null;
  /** Required subjects first, then recommended (FR-SPC-07). */
  subjects: SchoolSubject[];
  subjectsNote: string | null;
  companies: string[];
  careers: Career[];
  /** True when none were chosen yet, so that `careers` has all those of the STEM field. */
  careersAreForField: boolean;
  institutions: string[];
}

/** Market-related annual salary in rand, from a beginner to the most senior position. */
export interface SalaryRange {
  minAnnual: number | null;
  maxAnnual: number | null;
  updatedYear: number | null;
}

/** A career that the specialization leads to, with its positions from the first job to the most senior. */
export interface Career {
  slug: string;
  title: string;
  description: string;
  positions: string[];
}

/** A National Senior Certificate subject. */
export interface SchoolSubject {
  name: string;
  isRequired: boolean;
}
