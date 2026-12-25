import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { QuizResult } from '../quizzes/quizzes.models';
import { StartedTest, Test, TestCard } from './tests.models';

/** Test yourself (FR-TEST). */
@Injectable({ providedIn: 'root' })
export class TestsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tests`;

  getTests(): Observable<TestCard[]> {
    return this.http.get<TestCard[]>(this.url);
  }

  /** Starts a test, or resumes the one in progress. */
  start(specializationSlug: string): Observable<StartedTest> {
    return this.http.post<StartedTest>(this.url, { specializationSlug });
  }

  getTest(attemptId: string): Observable<Test> {
    return this.http.get<Test>(`${this.url}/${encodeURIComponent(attemptId)}`);
  }

  saveAnswer(attemptId: string, questionId: number, optionId: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${encodeURIComponent(attemptId)}/answers/${questionId}`,
      { optionId },
    );
  }

  submit(attemptId: string): Observable<QuizResult> {
    return this.http.post<QuizResult>(`${this.url}/${encodeURIComponent(attemptId)}/submit`, {});
  }
}
