import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AttemptDetail, SpecializationGrades } from './grades.models';

/** Grading (FR-GRD). */
@Injectable({ providedIn: 'root' })
export class GradesService {
  private readonly http = inject(HttpClient);

  getGrades(): Observable<SpecializationGrades[]> {
    return this.http.get<SpecializationGrades[]>(`${environment.apiUrl}/grades`);
  }

  getAttempt(attemptId: string): Observable<AttemptDetail> {
    return this.http.get<AttemptDetail>(
      `${environment.apiUrl}/attempts/${encodeURIComponent(attemptId)}`,
    );
  }
}
