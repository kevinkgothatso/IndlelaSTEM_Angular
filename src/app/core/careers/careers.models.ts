/** A career path with its own page (FR-SPC-12). */
export interface CareerPage {
  slug: string;
  title: string;
  fieldSlug: string;
  fieldName: string;
  /** What a person in this role does. */
  description: string;
  /** From the first job to the most senior. */
  positions: string[];
  /** The specializations that lead to it, and that users can open. */
  specializations: { slug: string; name: string; cardIntro: string }[];
}
