/**
 * Reference data that admins maintain (FR-REF): career paths, and the lists of names that the
 * specialization form chooses from.
 */

export type NameListType = 'subjects' | 'institutions' | 'tools' | 'companies';
export type ReferenceType = 'careers' | NameListType;

export interface ReferencePage<Row> {
  items: Row[];
  /** Items that match the search and filters, on all pages together. */
  totalCount: number;
}

export interface ReferenceQuery {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  search: string;
  /** One of the sort columns of the list. */
  sort: string;
  descending: boolean;
  /** Only for career paths; null shows all. */
  fieldId?: string | null;
}

export interface CareerRow {
  id: string;
  title: string;
  fieldName: string;
  positionCount: number;
  updatedAtUtc: string;
}

export interface CareerDetail {
  id: string;
  fieldId: string;
  title: string;
  /** What a person in this career does. */
  description: string;
  /** From the first to the most senior. */
  positions: string[];
  rowVersion: string;
}

export interface SaveCareer extends Omit<CareerDetail, 'id' | 'rowVersion'> {
  rowVersion?: string;
}

/** A school subject, institution, tool or company. */
export interface NamedItem {
  id: number;
  name: string;
  /** Specializations that use it. */
  specializationCount: number;
  updatedAtUtc: string;
  rowVersion: string;
}

export interface SaveName {
  name: string;
  rowVersion?: string;
}

/** A specialization that changes when a reference item is deleted (FR-REF-08). */
export interface AffectedSpecialization {
  name: string;
  fieldName: string;
  status: 'Published' | 'Hidden';
}

/** Must match ReferenceRules in the API. */
export const CAREER_DESCRIPTION_MAX = 4000;
export const CAREER_POSITIONS_MAX = 15;
