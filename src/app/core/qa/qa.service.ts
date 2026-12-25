import { HttpClient, HttpEvent, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { QaDetail, QaListQuery, QaOptions, QaPage, SaveSpecialization } from './qa.models';

/** Admin maintenance of specializations (FR-QA). */
@Injectable({ providedIn: 'root' })
export class QaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/specializations`;

  getList(query: QaListQuery): Observable<QaPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize)
      .set('sort', (query.descending ? '-' : '') + query.sort);
    if (query.search) params = params.set('search', query.search);
    if (query.fieldId) params = params.set('fieldId', query.fieldId);
    if (query.status) params = params.set('status', query.status);

    return this.http.get<QaPage>(this.baseUrl, { params });
  }

  getOptions(): Observable<QaOptions> {
    return this.http.get<QaOptions>(`${this.baseUrl}/options`);
  }

  get(id: string): Observable<QaDetail> {
    return this.http.get<QaDetail>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  create(request: SaveSpecialization): Observable<QaDetail> {
    return this.http.post<QaDetail>(this.baseUrl, request);
  }

  update(id: string, request: SaveSpecialization): Observable<QaDetail> {
    return this.http.put<QaDetail>(`${this.baseUrl}/${id}`, request);
  }

  /** Sends the file as the request body, and reports the progress (FR-QA-20). */
  uploadVideo(file: File, contentType: string): Observable<HttpEvent<{ id: string }>> {
    return this.http.post<{ id: string }>(`${environment.apiUrl}/admin/uploads/videos`, file, {
      params: { fileName: file.name },
      headers: { 'Content-Type': contentType },
      reportUploadProgress: true,
      observe: 'events',
    });
  }

  publish(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/publish`, {});
  }

  hide(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/hide`, {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
