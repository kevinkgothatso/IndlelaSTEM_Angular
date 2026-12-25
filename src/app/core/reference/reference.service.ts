import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AffectedSpecialization,
  CareerDetail,
  CareerRow,
  ReferencePage,
  ReferenceQuery,
  SaveCareer,
  SaveSubject,
  SubjectRow,
} from './reference.models';

export type ReferenceType = 'careers' | 'subjects';

/** Admin maintenance of career paths and school subjects (FR-REF). */
@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;

  getCareers(query: ReferenceQuery): Observable<ReferencePage<CareerRow>> {
    return this.http.get<ReferencePage<CareerRow>>(`${this.baseUrl}/careers`, {
      params: toParams(query),
    });
  }

  getCareer(id: string): Observable<CareerDetail> {
    return this.http.get<CareerDetail>(`${this.baseUrl}/careers/${id}`);
  }

  createCareer(request: SaveCareer): Observable<CareerDetail> {
    return this.http.post<CareerDetail>(`${this.baseUrl}/careers`, request);
  }

  updateCareer(id: string, request: SaveCareer): Observable<CareerDetail> {
    return this.http.put<CareerDetail>(`${this.baseUrl}/careers/${id}`, request);
  }

  getSubjects(query: ReferenceQuery): Observable<ReferencePage<SubjectRow>> {
    return this.http.get<ReferencePage<SubjectRow>>(`${this.baseUrl}/subjects`, {
      params: toParams(query),
    });
  }

  createSubject(request: SaveSubject): Observable<SubjectRow> {
    return this.http.post<SubjectRow>(`${this.baseUrl}/subjects`, request);
  }

  updateSubject(id: number, request: SaveSubject): Observable<SubjectRow> {
    return this.http.put<SubjectRow>(`${this.baseUrl}/subjects/${id}`, request);
  }

  /** The specializations that change when the item is deleted (FR-REF-08). */
  getAffected(type: ReferenceType, id: string | number): Observable<AffectedSpecialization[]> {
    return this.http.get<AffectedSpecialization[]>(`${this.baseUrl}/${type}/${id}/specializations`);
  }

  /** `confirmed` says that the admin has seen the affected specializations; the API refuses without it. */
  delete(type: ReferenceType, id: string | number, confirmed: boolean): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${type}/${id}`, { params: { confirmed } });
  }
}

function toParams(query: ReferenceQuery): HttpParams {
  let params = new HttpParams()
    .set('page', query.page)
    .set('pageSize', query.pageSize)
    .set('sort', (query.descending ? '-' : '') + query.sort);
  if (query.search) params = params.set('search', query.search);
  if (query.fieldId) params = params.set('fieldId', query.fieldId);
  return params;
}
