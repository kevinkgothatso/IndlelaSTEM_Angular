import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Quiz, QuizCard, QuizResult } from '../../../core/quizzes/quizzes.models';
import { QuizTab } from './quiz-tab';

const base = '/api/specializations/ict-software-development/quiz';
const card = (type: QuizCard['type'], topicSlug: string | null, topicName: string | null): QuizCard => ({
  type,
  topicSlug,
  topicName,
  questionCount: 2,
  attemptCount: 0,
  bestScorePercent: null,
  latestScorePercent: null,
});

describe('QuizTab', () => {
  let fixture: ComponentFixture<QuizTab>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    Array.from(el().querySelectorAll('button')).find((b) => b.textContent?.trim() === text)!;

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(cards: QuizCard[]): Promise<void> {
    TestBed.configureTestingModule({
      imports: [QuizTab],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(QuizTab);
    fixture.componentRef.setInput('slug', 'ict-software-development');
    fixture.componentRef.setInput('specializationName', 'Software Development');
    fixture.componentRef.setInput('fieldSlug', 'ict');
    fixture.componentRef.setInput('fieldName', 'ICT');
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
    http.expectOne(base).flush(cards);
    await settle();
  }

  afterEach(() => http.verify());

  it('says "No quiz yet" when there are no questions (FR-QUIZ-09)', async () => {
    await open([]);
    expect(el().textContent).toContain('No quiz yet');
  });

  it('lists Basic, Advanced and one card per topic (FR-QUIZ-01)', async () => {
    await open([
      card('basic', null, null),
      { ...card('advanced', null, null), attemptCount: 2, bestScorePercent: 50, latestScorePercent: 40 },
      card('specific', 'css', 'CSS'),
    ]);
    const titles = Array.from(el().querySelectorAll('.info-card h3')).map((h) => h.textContent?.trim());
    expect(titles).toEqual(['Basic', 'Advanced', 'CSS']);
    expect(el().querySelector('.scores')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Best 50% (Pass), latest 40%, 2 attempts',
    );
  });

  it('submits only when every question has an answer, then shows the result', async () => {
    await open([card('specific', 'css', 'CSS')]);
    button('Start').click();
    const quiz: Quiz = {
      type: 'specific',
      topicSlug: 'css',
      topicName: 'CSS',
      questions: [1, 2].map((id) => ({
        id,
        statement: id === 1 ? 'An idea, explained first.' : null,
        text: `Question text ${id}`,
        codeSnippet: id === 1 ? 'a {\n  color: red;\n}' : null,
        options: [
          { id: id * 10, text: 'Right' },
          { id: id * 10 + 1, text: 'Wrong' },
        ],
      })),
    };
    http.expectOne(`${base}/specific?topic=css`).flush(quiz);
    await settle();
    expect(fixture.componentInstance.hasUnsentAnswers()).toBe(false);
    // FR-QUIZ-19: statement, then code, then the question at the bottom.
    expect(
      Array.from(el().querySelectorAll('.statement, .code, .question-text')).map((e) => e.className),
    ).toEqual(['statement', 'code', 'question-text']);
    expect(el().querySelector('pre')?.textContent).toBe('a {\n  color: red;\n}');

    button('Next').click();
    await settle();
    el().querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await settle();
    expect(button('Submit answers').disabled).toBe(true);

    button('Previous').click();
    await settle();
    el().querySelectorAll<HTMLInputElement>('input[type=radio]')[0].click();
    await settle();
    expect(button('Submit answers').disabled).toBe(false);
    expect(fixture.componentInstance.hasUnsentAnswers()).toBe(true);
    // FR-QUIZ-18: closing the browser tab asks first.
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    button('Submit answers').click();

    const request = http.expectOne(`${base}/specific/attempts?topic=css`);
    expect(request.request.body.answers).toHaveLength(2);
    expect(request.request.body.answers).toContainEqual({ questionId: 1, optionId: 10 });
    expect(request.request.body.answers).toContainEqual({ questionId: 2, optionId: 21 });
    const result: QuizResult = {
      attemptId: 'a',
      correctCount: 1,
      totalQuestions: 2,
      scorePercent: 50,
      passed: true,
      questions: quiz.questions.map((q) => ({
        ...q,
        selectedOptionId: q.id === 1 ? 10 : 21,
        correctOptionId: q.id * 10,
        isCorrect: q.id === 1,
        explanation: null,
      })),
    };
    request.flush(result);
    fixture.detectChanges(); // not settle: it would wait for the videos
    // FR-QUIZ-07: a link opens the site, an uploaded file its own address.
    const video = { title: 'A day at work', speakerName: 'Thandi', speakerJobTitle: 'Developer', description: null };
    http.expectOne('/api/specializations/ict-software-development/videos').flush([
      { ...video, id: 'v1', externalUrl: 'https://youtu.be/aqz-KE-bpKQ' },
      { ...video, id: 'v2', externalUrl: null },
    ]);
    await settle();
    expect(Array.from(el().querySelectorAll('.videos a')).map((a) => a.getAttribute('href'))).toEqual([
      'https://youtu.be/aqz-KE-bpKQ',
      '/api/videos/v2/stream',
    ]);
    expect(fixture.componentInstance.hasUnsentAnswers()).toBe(false);
    expect(el().querySelector('.score')?.textContent).toContain('Pass');
    expect(el().textContent).toContain('You got 1 of 2 questions right');
    expect(el().querySelector('.fit a')?.getAttribute('href')).toBe('/fields/ict');
    expect(Array.from(el().querySelectorAll('.review-options .wrong span')).map((s) => s.textContent)).toEqual([
      'Wrong',
      'Your answer',
    ]);
  });
});
