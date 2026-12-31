import { NameListType } from '../../../../core/reference/reference.models';

/** What differs between the pages that maintain a list of names (FR-REF-05, 06, 09 and 10). */
export interface NameListPage {
  type: NameListType;
  heading: string;
  intro: string;
  /** One item, for example "subject". */
  noun: string;
  /** Several items, for example "school subjects". */
  plural: string;
  /** Must match ReferenceRules in the API. */
  maxLength: number;
}

export const NAME_LISTS: Record<NameListType, NameListPage> = {
  subjects: {
    type: 'subjects',
    heading: 'School subjects',
    intro:
      'The senior certificate subjects that you can choose for a specialization, as required or recommended.',
    noun: 'subject',
    plural: 'school subjects',
    maxLength: 100,
  },
  institutions: {
    type: 'institutions',
    heading: 'Tertiary institutions',
    intro: 'The universities and colleges that you can choose for a specialization.',
    noun: 'institution',
    plural: 'institutions',
    maxLength: 200,
  },
  tools: {
    type: 'tools',
    heading: 'Technologies and tools',
    intro: 'The digital and physical tools that you can choose for a specialization.',
    noun: 'tool',
    plural: 'tools',
    maxLength: 100,
  },
  companies: {
    type: 'companies',
    heading: 'Companies',
    intro: 'The companies that you can choose as notable companies of a specialization.',
    noun: 'company',
    plural: 'companies',
    maxLength: 150,
  },
};
