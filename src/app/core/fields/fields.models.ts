/** A STEM field card on the home page (FR-FLD-01, FR-FLD-05). */
export interface FieldCard {
  slug: string;
  name: string;
  /** One or two sentences written for the card. */
  shortDescription: string;
  specializationCount: number;
  isAvailable: boolean;
}

/** A specialization card on a STEM field page (FR-FLD-03, FR-FLD-04). */
export interface SpecializationCard {
  slug: string;
  name: string;
  cardIntro: string;
  /** False shows "Coming soon": there is no Basic question yet, so it cannot be opened. */
  hasContent: boolean;
}

export interface FieldPage {
  slug: string;
  name: string;
  description: string;
  /** What professionals in this field do. */
  professionDescription: string;
  specializations: SpecializationCard[];
}

/** A row in the admin STEM fields list (FR-FLD-08). */
export interface AdminField {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  professionDescription: string;
  displayOrder: number;
  isVisible: boolean;
  specializationCount: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  rowVersion: string;
}

export interface SaveFieldRequest {
  name: string;
  shortDescription: string;
  description: string;
  professionDescription: string;
  isVisible: boolean;
  rowVersion?: string;
}

/** Must match SaveFieldRequest in the API. */
export const FIELD_NAME_MIN = 2;
export const FIELD_NAME_MAX = 100;
/** Description and profession text are nvarchar(max) in the database; the API allows 8000 characters. */
export const FIELD_TEXT_MAX = 8000;
/** The card text on the home page: nvarchar(300). */
export const FIELD_SHORT_DESCRIPTION_MAX = 300;
