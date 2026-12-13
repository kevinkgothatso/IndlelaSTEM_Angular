import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminField, FieldCard, FieldPage, SaveFieldRequest } from './fields.models';

@Injectable({ providedIn: 'root' })
export class FieldsService {
  private readonly http = inject(HttpClient);
  private readonly publicUrl = `${environment.apiUrl}/fields`;
  private readonly adminUrl = `${environment.apiUrl}/admin/fields`;

  // Public (anonymous)
  getFields(): Observable<FieldCard[]> {
    return this.http.get<FieldCard[]>(this.publicUrl);
  }

  getFieldPage(slug: string): Observable<FieldPage> {
    return this.http.get<FieldPage>(`${this.publicUrl}/${encodeURIComponent(slug)}/specializations`);
  }

  // Admin
  getAdminFields(): Observable<AdminField[]> {
    return this.http.get<AdminField[]>(this.adminUrl);
  }

  createField(request: SaveFieldRequest): Observable<AdminField> {
    return this.http.post<AdminField>(this.adminUrl, request);
  }

  updateField(id: string, request: SaveFieldRequest): Observable<AdminField> {
    return this.http.put<AdminField>(`${this.adminUrl}/${id}`, request);
  }

  setVisibility(id: string, isVisible: boolean): Observable<AdminField> {
    return this.http.put<AdminField>(`${this.adminUrl}/${id}/visibility`, { isVisible });
  }

  reorder(fieldIds: string[]): Observable<AdminField[]> {
    return this.http.put<AdminField[]>(`${this.adminUrl}/order`, { fieldIds });
  }

  deleteField(id: string): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/${id}`);
  }
}
