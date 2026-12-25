import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AttemptRow, SpecializationGrades } from '../../../core/grades/grades.models';
import { GradingPage } from './grading-page';

const row = (attemptId: string, values: Partial<AttemptRow>): AttemptRow => ({
  attemptId,
  type: 'quiz',
  quizType: null,
  topicName: null,
  submittedAtUtc: '2026-12-24T22:30:00Z',
  scorePercent: 0,
  passed: false,
  isBest: false,
  ...values,
});
const software: SpecializationGrades = {
  slug: 'ict-software-development',
  name: 'Software Development',
  fieldSlug: 'ict',
  fieldName: 'ICT',
  isAvailable: true,
  quizAttemptCount: 2,
  testAttemptCount: 1,
  bestScorePercent: 80,
  latestAttemptAtUtc: '2026-12-24T22:30:00Z',
  attempts: [
    row('abc', { type: 'test', scorePercent: 50, passed: true, isBest: true }),
    row('def', { quizType: 'basic', scorePercent: 45 }),
    row('ghi', { quizType: 'basic', scorePercent: 80, passed: true, isBest: true }),
  ],
};
const civil: SpecializationGrades = {
  ...software,
  slug: 'civil',
  name: 'Civil Engineering',
  fieldSlug: 'engineering',
  fieldName: 'Engineering',
  isAvailable: false,
  quizAttemptCount: 1,
  testAttemptCount: 0,
  bestScorePercent: 90,
  latestAttemptAtUtc: '2026-12-20T08:00:00Z',
  attempts: [row('jkl', { quizType: 'specific', topicName: 'CAD', scorePercent: 90 })],
};

describe('GradingPage', () => {
  let fixture: ComponentFixture<GradingPage>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const text = (node: Element) => node.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const names = () => Array.from(el().querySelectorAll('.name')).map(text);

  async function open(grades: SpecializationGrades[], query: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [GradingPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(GradingPage);
    for (const [name, value] of Object.entries(query)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/grades').flush(grades);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('shows a message when nothing was written yet', async () => {
    await open([]);
    expect(text(el())).toContain('You have not written a quiz or test yet');
  });

  it('shows one table per specialization, with a row per attempt (FR-GRD-02, 03 and 05)', async () => {
    await open([software]);
    expect(text(el().querySelector('mat-expansion-panel-header')!)).toMatch(
      /ICT ?Software Development ?2 quiz attempts, 1 test/,
    );
    const rows = Array.from(el().querySelectorAll('tbody tr')).map((tr) =>
      Array.from(tr.children).map(text),
    );
    // The date is in South African time.
    expect(rows).toEqual([
      ['View answers', 'Test', '25/12/2026 00:30', '50% Best', 'check_circle Pass'],
      ['View answers', 'Basic quiz', '25/12/2026 00:30', '45%', 'cancel Fail'],
      ['View answers', 'Basic quiz', '25/12/2026 00:30', '80% Best', 'check_circle Pass'],
    ]);
    expect(el().querySelector('td a')?.getAttribute('href')).toBe(
      '/grading/abc?open=ict-software-development',
    );
  });

  it('opens the first panel, or the one the user came back to', async () => {
    const expanded = () =>
      Array.from(el().querySelectorAll('mat-expansion-panel-header')).map((h) =>
        h.getAttribute('aria-expanded'),
      );
    await open([civil, software]);
    expect(expanded()).toEqual(['true', 'false']);
    fixture.componentRef.setInput('open', 'civil');
    fixture.detectChanges();
    expect(expanded()).toEqual(['false', 'true']);
  });

  it('sorts by latest attempt, best score or specialization (FR-GRD-04)', async () => {
    await open([civil, software]);
    expect(names()).toEqual(['Software Development', 'Civil Engineering']);
    fixture.componentRef.setInput('sort', 'best');
    fixture.detectChanges();
    expect(names()).toEqual(['Civil Engineering', 'Software Development']);
    fixture.componentRef.setInput('sort', 'name');
    fixture.detectChanges();
    expect(names()).toEqual(['Civil Engineering', 'Software Development']);
  });

  it('filters by STEM field, and does not link a hidden specialization (FR-GRD-04)', async () => {
    await open([civil, software], { field: 'engineering' });
    expect(names()).toEqual(['Civil Engineering']);
    expect(el().querySelector('.more a')).toBeNull();
    expect(text(el())).toContain('not available at the moment');
  });
});
