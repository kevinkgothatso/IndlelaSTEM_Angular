import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TestCard } from '../../../core/tests/tests.models';
import { TestList } from './test-list';

const card: TestCard = {
  slug: 'ict-software-development',
  name: 'Software Development',
  fieldName: 'ICT',
  cardIntro: 'Build apps.',
  questionCount: 20,
  attemptCount: 0,
  bestScorePercent: null,
  latestScorePercent: null,
  inProgress: null,
};

describe('TestList', () => {
  let fixture: ComponentFixture<TestList>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent?.replace(/\s+/g, ' ') ?? '';

  async function open(cards: TestCard[]): Promise<void> {
    TestBed.configureTestingModule({
      imports: [TestList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(TestList);
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/tests').flush(cards);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('shows a message when no specialization has enough questions', async () => {
    await open([]);
    expect(text()).toContain('There are no tests yet');
  });

  it('shows the best and latest score, and a test to resume in SAST (FR-TEST-01 and 04)', async () => {
    await open([
      card,
      { ...card, slug: 'b', attemptCount: 2, bestScorePercent: 50, latestScorePercent: 45 },
      {
        ...card,
        slug: 'c',
        inProgress: {
          attemptId: 'x',
          answeredCount: 3,
          totalQuestions: 20,
          expiresAtUtc: '2026-12-26T12:30:00Z',
        },
      },
    ]);
    expect(Array.from(el().querySelectorAll('button')).map((b) => b.textContent?.trim())).toEqual([
      'Start test',
      'Write again',
      'Resume test',
    ]);
    expect(text()).toContain('Best 50% (Pass), latest 45%, 2 tests');
    expect(text()).toContain('3 of 20 answered. Submit before 26 Dec 2026, 14:30.');
  });

  it('starts a test and opens it (FR-TEST-02)', async () => {
    await open([card]);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    el().querySelector('button')!.click();
    const request = http.expectOne('/api/tests');
    expect(request.request.body).toEqual({ specializationSlug: 'ict-software-development' });
    request.flush({ attemptId: 'x', resumed: false });
    expect(navigate).toHaveBeenCalledWith(['/tests', 'x']);
  });
});
