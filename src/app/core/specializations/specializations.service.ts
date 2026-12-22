import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SpecializationPage } from './specializations.models';

@Injectable({ providedIn: 'root' })
export class SpecializationsService {
  private readonly http = inject(HttpClient);
  private readonly publicUrl = `${environment.apiUrl}/specializations`;

  /** Anonymous. The API records the view for statistics (FR-SPC-11). */
  getSpecialization(slug: string): Observable<SpecializationPage> {
    return this.http.get<SpecializationPage>(`${this.publicUrl}/${encodeURIComponent(slug)}`);
  }
}
