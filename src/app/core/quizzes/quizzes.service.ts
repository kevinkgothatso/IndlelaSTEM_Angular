import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EnrolmentStatus,
  Quiz,
  QuizAnswer,
  QuizCard,
  QuizResult,
  QuizType,
} from './quizzes.models';

/** Enrolment (FR-ENR) and comprehension quizzes (FR-QUIZ) of a specialization. */
@Injectable({ providedIn: 'root' })
export class QuizzesService {
  private readonly http = inject(HttpClient);

  getEnrolment(slug: string): Observable<EnrolmentStatus> {
    return this.http.get<EnrolmentStatus>(this.url(slug, 'enrolment'));
  }

  enrol(slug: string): Observable<EnrolmentStatus> {
    return this.http.post<EnrolmentStatus>(this.url(slug, 'enrolment'), {});
  }

  unenrol(slug: string): Observable<EnrolmentStatus> {
    return this.http.delete<EnrolmentStatus>(this.url(slug, 'enrolment'));
  }

  getQuizzes(slug: string): Observable<QuizCard[]> {
    return this.http.get<QuizCard[]>(this.url(slug, 'quiz'));
  }

  getQuiz(slug: string, type: QuizType, topic: string | null): Observable<Quiz> {
    return this.http.get<Quiz>(this.url(slug, `quiz/${type}`), { params: topicParams(topic) });
  }

  submitQuiz(
    slug: string,
    type: QuizType,
    topic: string | null,
    answers: QuizAnswer[],
  ): Observable<QuizResult> {
    return this.http.post<QuizResult>(
      this.url(slug, `quiz/${type}/attempts`),
      { answers },
      { params: topicParams(topic) },
    );
  }

  private url(slug: string, path: string): string {
    return `${environment.apiUrl}/specializations/${encodeURIComponent(slug)}/${path}`;
  }
}

function topicParams(topic: string | null): HttpParams {
  return topic ? new HttpParams().set('topic', topic) : new HttpParams();
}
