import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CareerPage } from './careers.models';

@Injectable({ providedIn: 'root' })
export class CareersService {
  private readonly http = inject(HttpClient);

  /** Anonymous. */
  getCareer(slug: string): Observable<CareerPage> {
    return this.http.get<CareerPage>(`${environment.apiUrl}/careers/${encodeURIComponent(slug)}`);
  }
}
