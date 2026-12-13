/** A STEM field card on the home page (FR-FLD-01, FR-FLD-05). */
export interface FieldCard {
  slug: string;
  name: string;
  description: string;
  specializationCount: number;
  isAvailable: boolean;
}

/** A specialization card on a STEM field page (FR-FLD-03, FR-FLD-04). */
export interface SpecializationCard {
  slug: string;
  name: string;
  cardIntro: string;
  hasContent: boolean;
}

export interface FieldPage {
  slug: string;
  name: string;
  description: string;
  specializations: SpecializationCard[];
}

/** A row in the admin STEM fields list (FR-FLD-08). */
export interface AdminField {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isVisible: boolean;
  specializationCount: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  rowVersion: string;
}

export interface SaveFieldRequest {
  name: string;
  description: string;
  isVisible: boolean;
  rowVersion?: string;
}

/** Must match SaveFieldRequest in the API. */
export const FIELD_NAME_MIN = 2;
export const FIELD_NAME_MAX = 100;
export const FIELD_DESCRIPTION_MAX = 500;
