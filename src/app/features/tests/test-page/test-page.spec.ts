import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Test } from '../../../core/tests/tests.models';
import { TestPage } from './test-page';

const base = '/api/tests/abc';
const inProgress = (...saved: (number | null)[]): Test => ({
  attemptId: 'abc',
  status: 'inProgress',
  specializationSlug: 'ict-software-development',
  specializationName: 'Software Development',
  fieldSlug: 'ict',
  fieldName: 'ICT',
  expiresAtUtc: '2026-12-26T12:30:00Z',
  questions: saved.map((selectedOptionId, i) => ({
    id: i + 1,
    statement: null,
    text: `Question text ${i + 1}`,
    codeSnippet: null,
    options: [
      { id: (i + 1) * 10, text: 'One' },
      { id: (i + 1) * 10 + 1, text: 'Two' },
    ],
    selectedOptionId,
  })),
  result: null,
});

describe('TestPage', () => {
  let fixture: ComponentFixture<TestPage>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    Array.from(el().querySelectorAll('button')).find((b) => b.textContent?.trim() === text)!;
  const radio = (index: number) =>
    el().querySelectorAll<HTMLInputElement>('input[type=radio]')[index];
  const answer = (id: number) => http.expectOne(`${base}/answers/${id}`);

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(test: Test): Promise<void> {
    TestBed.configureTestingModule({
      imports: [TestPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(TestPage);
    fixture.componentRef.setInput('attemptId', 'abc');
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
    http.expectOne(base).flush(test);
    await settle();
  }

  afterEach(() => http.verify());

  it('resumes on the first question without an answer (FR-TEST-05)', async () => {
    await open(inProgress(10, null, null));
    expect(el().querySelector('h2')?.textContent).toContain('Question 2 of 3, 1 answered');
    button('Previous').click();
    await settle();
    expect(radio(0).checked).toBe(true);
  });

  it('saves one answer at a time, and the last choice wins', async () => {
    await open(inProgress(null, null));
    radio(0).click();
    radio(1).click();
    const first = answer(1);
    expect(first.request.body).toEqual({ optionId: 10 });
    first.flush(null);
    const second = answer(1);
    expect(second.request.body).toEqual({ optionId: 11 });
    second.flush(null);
    await settle();
    expect(el().querySelector('.save-state')?.textContent).toContain('All answers saved');
  });

  it('keeps an answer that could not be saved, and submits only after it is saved', async () => {
    await open(inProgress(10, null));
    radio(0).click();
    answer(2).error(new ProgressEvent('error'));
    await settle();
    expect(el().querySelector('[role=alert]')?.textContent).toContain('could not save');
    expect(button('Submit test').disabled).toBe(true);
    button('Try again').click();
    answer(2).flush(null);
    await settle();
    expect(el().querySelector('[role=alert]')).toBeNull();
    button('Submit test').click();
    http.expectOne(`${base}/submit`).flush({
      attemptId: 'abc',
      correctCount: 1,
      totalQuestions: 2,
      scorePercent: 50,
      passed: true,
      questions: inProgress(10, 20).questions!.map((q) => ({
        ...q,
        correctOptionId: q.id === 1 ? 10 : 21,
        isCorrect: q.id === 1,
        explanation: null,
      })),
    });
    await settle();
    expect(el().querySelector('.score')?.textContent).toContain('Pass');
    expect(el().textContent).toContain('You got 1 of 2 questions right');
    expect(el().querySelectorAll('.review > li')).toHaveLength(2);
  });

  it('shows that the test has ended when it ran out of time (FR-TEST-07)', async () => {
    await open(inProgress(null, null));
    radio(0).click();
    answer(1).flush({ title: 'Ended' }, { status: 409, statusText: 'Conflict' });
    // Not settle(): the page is not stable until the reload is answered.
    fixture.detectChanges();
    TestBed.tick();
    http.expectOne(base).flush({ ...inProgress(), status: 'abandoned', questions: null });
    await settle();
    expect(el().textContent).toContain('This test has ended');
    expect(button('Start a new test')).toBeTruthy();
  });
});
