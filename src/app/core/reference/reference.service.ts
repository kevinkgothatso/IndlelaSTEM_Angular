import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AffectedSpecialization,
  CareerDetail,
  NameListType,
  NamedItem,
  ReferencePage,
  ReferenceQuery,
  ReferenceType,
  SaveCareer,
  SaveName,
} from './reference.models';

/** Admin maintenance of career paths and the lists of names (FR-REF). */
@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;

  /** One page of a list: `CareerRow` for career paths, `NamedItem` for the others. */
  getPage<Row>(type: ReferenceType, query: ReferenceQuery): Observable<ReferencePage<Row>> {
    return this.http.get<ReferencePage<Row>>(`${this.baseUrl}/${type}`, {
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

  createName(type: NameListType, request: SaveName): Observable<NamedItem> {
    return this.http.post<NamedItem>(`${this.baseUrl}/${type}`, request);
  }

  updateName(type: NameListType, id: number, request: SaveName): Observable<NamedItem> {
    return this.http.put<NamedItem>(`${this.baseUrl}/${type}/${id}`, request);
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
