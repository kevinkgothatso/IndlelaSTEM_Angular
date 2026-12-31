import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { QaDetail, QaOptions, QaQuestion, QuizTypeName } from '../../../../core/qa/qa.models';
import { QaForm } from './qa-form';

const base = '/api/admin/specializations';
const options: QaOptions = {
  fields: [
    { id: 'f1', name: 'ICT' },
    { id: 'f2', name: 'Engineering' },
  ],
  subjects: [
    { id: 1, name: 'Mathematics' },
    { id: 2, name: 'Physical Sciences' },
  ],
  institutions: [
    { id: 11, name: 'Eduvos' },
    { id: 12, name: 'Rhodes University' },
  ],
  tools: [{ id: 21, name: 'Docker' }],
  companies: [],
  careers: [
    { id: 31, name: 'DevOps Engineer', fieldId: 'f1' },
    { id: 32, name: 'Civil Engineer', fieldId: 'f2' },
  ],
  maxInstitutions: 15,
  maxTools: 15,
  maxCompanies: 30,
  maxCareers: 40,
  maxVideos: 20,
  maxVideoBytes: 500 * 1024 * 1024,
};
const question = (id: number, quizType: QuizTypeName, topic: string | null = null): QaQuestion => ({
  id,
  quizType,
  topic,
  statement: 'S'.repeat(60),
  text: `Question number ${id}`,
  codeSnippet: null,
  explanation: null,
  options: [
    { text: 'Right', isCorrect: true },
    { text: 'Wrong', isCorrect: false },
  ],
});
const detail = (questions: QaQuestion[]): QaDetail => ({
  id: 's1',
  slug: 'ict-devops',
  status: 'Published',
  rowVersion: 'v1',
  fieldId: 'f1',
  name: 'DevOps',
  cardIntro: 'Building and running software.',
  overview: 'O'.repeat(60),
  tertiaryStudy: 'T'.repeat(60),
  dayToDayWork: 'D'.repeat(60),
  businessOpportunities: 'B'.repeat(60),
  practitionerTitle: null,
  practitionerTitlePlural: null,
  subjects: [
    { subjectId: 1, isRequired: true },
    { subjectId: 2, isRequired: false },
  ],
  subjectsNote: null,
  institutions: [11],
  tools: [21],
  toolsSummary: null,
  toolsDetail: null,
  companies: [],
  careers: [31],
  salaryMinAnnual: null,
  salaryMaxAnnual: null,
  salaryUpdatedYear: null,
  salarySource: null,
  questions,
  videos: [],
});

describe('QaForm', () => {
  let fixture: ComponentFixture<QaForm>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === text)!;
  const stage = () =>
    Array.from(el().querySelectorAll('mat-step-header')).findIndex(
      (h) => h.getAttribute('aria-selected') === 'true',
    );

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(existing: QaDetail | null): Promise<void> {
    TestBed.configureTestingModule({
      imports: [QaForm],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(QaForm);
    if (existing) fixture.componentRef.setInput('id', existing.id);
    fixture.detectChanges();
    http.expectOne(`${base}/options`).flush(options);
    if (existing) http.expectOne(`${base}/${existing.id}`).flush(existing);
    await settle();
  }

  /** Opens the quiz type drop-down and returns its choices. */
  async function quizTypes(): Promise<string[]> {
    const select = Array.from(el().querySelectorAll('mat-form-field')).find((f) =>
      f.textContent?.includes('Quiz type'),
    )!;
    select.querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await settle();
    return Array.from(document.querySelectorAll('mat-option')).map((o) => o.textContent!.trim());
  }

  afterEach(() => http.verify());

  it('stays on the Introduction until it is valid (FR-QA-10)', async () => {
    await open(null);
    button('Next: Quiz').click();
    await settle();
    expect(stage()).toBe(0);
    for (const text of [
      'Choose a STEM field.',
      'Enter a name.',
      'Choose at least one institution.',
      'Choose at least one tool.',
      'Choose at least one school subject.',
      'Enter what is studied.',
      'Enter the day-to-day work.',
      'Enter the business opportunities.',
    ]) {
      expect(el().textContent).toContain(text);
    }
  });

  it('always offers all three quiz types (FR-QA-11)', async () => {
    await open(detail([question(1, 'specific', 'CSS')]));
    button('Next: Quiz').click();
    await settle();
    expect(stage()).toBe(1);
    expect(await quizTypes()).toEqual(['Basic (0)', 'Advanced (0)', 'Specific (1)']);
  });

  it('says that users see "Coming soon" until there is a Basic question (FR-FLD-04)', async () => {
    await open(detail([question(1, 'advanced')]));
    button('Next: Quiz').click();
    await settle();
    expect(el().querySelector('.coming-soon')).not.toBeNull();
  });

  it('does not say so when there is a Basic question', async () => {
    await open(detail([question(1, 'basic')]));
    button('Next: Quiz').click();
    await settle();
    expect(el().querySelector('.coming-soon')).toBeNull();
  });

  it('moves a question within its own quiz, and saves all stages together (FR-QA-14)', async () => {
    await open(detail([question(1, 'basic'), question(2, 'advanced'), question(3, 'basic')]));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
    button('Next: Quiz').click();
    await settle();
    el()
      .querySelectorAll('.handle')[1]
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true }));
    await settle();
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);

    button('Save changes').click();
    const save = http.expectOne({ method: 'PUT', url: `${base}/s1` });
    expect(save.request.body.questions.map((q: QaQuestion) => q.id)).toEqual([3, 2, 1]);
    expect(save.request.body).toMatchObject({
      rowVersion: 'v1',
      institutions: [11],
      tools: [21],
      careers: [31],
      tertiaryStudy: 'T'.repeat(60),
      subjects: [
        { subjectId: 1, isRequired: true },
        { subjectId: 2, isRequired: false },
      ],
    });
    save.flush(detail([]));
    await settle();
    expect(navigate).toHaveBeenCalledWith('/admin/specializations');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });

  it('needs a career path of the chosen STEM field, and keeps the choice per field (FR-QA-06)', async () => {
    await open(detail([question(1, 'basic')]));
    const list = () => el().querySelector('ol[aria-label^="Careers"]')?.textContent ?? '';
    const chooseField = async (name: string) => {
      el().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
      await settle();
      Array.from(document.querySelectorAll<HTMLElement>('mat-option'))
        .find((o) => o.textContent!.trim() === name)!
        .click();
      await settle();
    };
    expect(list()).toContain('DevOps Engineer');

    await chooseField('Engineering');
    expect(list()).toBe('');
    button('Save changes').click(); // sends nothing
    await settle();
    expect(el().textContent).toContain('Choose at least one career path.');

    await chooseField('ICT');
    expect(list()).toContain('DevOps Engineer');
  });

  it('says which question an API message is about', async () => {
    await open(detail([question(1, 'basic')]));
    button('Save changes').click();
    http
      .expectOne({ method: 'PUT', url: `${base}/s1` })
      .flush(
        { errors: { 'Questions[0].Text': ['Too short.'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    await settle();
    expect(el().querySelector('.dialog-error')?.textContent).toContain(
      '"Question number 1": Too short.',
    );
  });

  it('loads the lists again after the admin added something in another tab', async () => {
    await open(detail([question(1, 'basic')]));
    window.dispatchEvent(new Event('focus')); // nothing was opened yet, so no request
    const link = el().querySelector<HTMLAnchorElement>('a[href="/admin/reference/institutions"]')!;
    link.addEventListener('click', (event) => event.preventDefault()); // jsdom has no tabs
    link.click();
    window.dispatchEvent(new Event('focus'));
    http
      .expectOne(`${base}/options`)
      .flush({ ...options, institutions: [{ id: 11, name: 'Eduvos (Pty) Ltd' }] });
    await settle();
    expect(el().textContent).toContain('Eduvos (Pty) Ltd');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });
});
