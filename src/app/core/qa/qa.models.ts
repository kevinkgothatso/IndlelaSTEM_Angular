import { SelectItem } from '../../shared/search-select/search-select';

/** Admins create and edit specializations (FR-QA). */

export type SpecializationStatus = 'Published' | 'Hidden';

/** One row of the admin list of specializations (FR-QA-01). */
export interface QaRow {
  id: string;
  slug: string;
  name: string;
  fieldName: string;
  status: SpecializationStatus;
  /** Without a Basic question users see "Coming soon" and cannot open it (FR-FLD-04). */
  hasBasicQuiz: boolean;
  questionCount: number;
  videoCount: number;
  updatedAtUtc: string;
}

export interface QaPage {
  items: QaRow[];
  /** Specializations that match the search and filters, on all pages together. */
  totalCount: number;
  /** All published specializations, whatever the filters. */
  publishedCount: number;
  hiddenCount: number;
}

export type QaSortColumn = 'name' | 'field' | 'questions' | 'updated';

export interface QaListQuery {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  search: string;
  sort: QaSortColumn;
  descending: boolean;
  /** null shows all. */
  fieldId: string | null;
  /** null shows all. */
  status: SpecializationStatus | null;
}

/** The choices and limits of the form. They come from the API, so that a limit is changed in one place. */
export interface QaOptions {
  fields: { id: string; name: string }[];
  subjects: SelectItem[];
  institutions: SelectItem[];
  tools: SelectItem[];
  companies: SelectItem[];
  /** A specialization can only have those of its own STEM field. */
  careers: CareerItem[];
  maxInstitutions: number;
  maxTools: number;
  maxCompanies: number;
  maxCareers: number;
  maxVideos: number;
  maxVideoBytes: number;
}

export interface CareerItem extends SelectItem {
  fieldId: string;
}

export type QuizTypeName = 'basic' | 'advanced' | 'specific';

export interface QaQuestion {
  /** null for a question that is not saved yet. */
  id: number | null;
  quizType: QuizTypeName;
  /** The language or tool of a Specific question. */
  topic: string | null;
  statement: string | null;
  text: string;
  codeSnippet: string | null;
  explanation: string | null;
  options: QaOption[];
}

export interface QaOption {
  text: string;
  isCorrect: boolean;
}

export interface QaVideo {
  /** null for a video that is not saved yet. */
  id: number | null;
  /** YouTube or Vimeo; null for an uploaded file. */
  url: string | null;
  /** A file that was uploaded in this form and is not saved yet (FR-QA-20). */
  uploadId?: string;
  /** Of the uploaded file. */
  sizeBytes: number | null;
  title: string;
  speakerName: string | null;
  speakerJobTitle: string | null;
  description: string | null;
}

/** All three stages, sent and saved together (FR-QA-14). */
export interface SaveSpecialization {
  fieldId: string;
  name: string;
  cardIntro: string;
  overview: string;
  tertiaryStudy: string;
  dayToDayWork: string;
  businessOpportunities: string;
  practitionerTitle: string | null;
  practitionerTitlePlural: string | null;
  subjects: { subjectId: number; isRequired: boolean }[];
  subjectsNote: string | null;
  /** Ids from the lists in `QaOptions`, in the order users see the tools and companies. */
  institutions: number[];
  tools: number[];
  toolsSummary: string | null;
  toolsDetail: string | null;
  companies: number[];
  careers: number[];
  salaryMinAnnual: number | null;
  salaryMaxAnnual: number | null;
  salaryUpdatedYear: number | null;
  /** Where the salaries come from (FR-REF-04). Not shown to users. */
  salarySource: string | null;
  questions: QaQuestion[];
  videos: QaVideo[];
  /** Only when editing: catches changes by someone else in the meantime. */
  rowVersion?: string;
}

type LongText = 'overview' | 'tertiaryStudy' | 'dayToDayWork' | 'businessOpportunities';

/** The long texts are null while they are not written yet. */
export interface QaDetail
  extends Omit<SaveSpecialization, LongText | 'rowVersion'>, Record<LongText, string | null> {
  id: string;
  slug: string;
  status: SpecializationStatus;
  rowVersion: string;
}
