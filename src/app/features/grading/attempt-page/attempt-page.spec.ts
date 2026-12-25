import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AttemptDetail } from '../../../core/grades/grades.models';
import { AttemptPage } from './attempt-page';

const attempt: AttemptDetail = {
  specializationName: 'Software Development',
  fieldName: 'ICT',
  type: 'quiz',
  quizType: 'specific',
  topicName: 'CSS',
  submittedAtUtc: '2026-12-24T22:30:00Z',
  result: {
    attemptId: 'abc',
    correctCount: 0,
    totalQuestions: 1,
    scorePercent: 0,
    passed: false,
    questions: [
      {
        id: 1,
        statement: null,
        text: 'Which one?',
        codeSnippet: null,
        options: [
          { id: 10, text: 'One' },
          { id: 11, text: 'Two' },
        ],
        selectedOptionId: 10,
        correctOptionId: 11,
        isCorrect: false,
        explanation: null,
      },
    ],
  },
};

describe('AttemptPage', () => {
  function open() {
    TestBed.configureTestingModule({
      imports: [AttemptPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(AttemptPage);
    fixture.componentRef.setInput('attemptId', 'abc');
    fixture.detectChanges();
    const request = TestBed.inject(HttpTestingController).expectOne('/api/attempts/abc');
    return { fixture, request };
  }

  it('shows the score, the chosen answer and the correct answer (FR-GRD-03)', async () => {
    const { fixture, request } = open();
    request.flush(attempt);
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Software Development: CSS quiz');
    expect(text).toContain('Written on 25/12/2026 00:30');
    expect(text).toMatch(/0% ?Fail/);
    expect(text).toMatch(/One ?Your answer/);
    expect(text).toMatch(/Two ?Correct answer/);
  });

  it('shows Page not found for an attempt that is not the user’s', async () => {
    const { fixture, request } = open();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    request.flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith('/404', { skipLocationChange: true });
  });
});
