import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Stats, StatsFormat, StatsQuery } from './stats.models';

/** Statistics per specialization, for admins (FR-STAT). */
@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/stats`;

  getStats(query: StatsQuery): Observable<Stats> {
    return this.http.get<Stats>(this.baseUrl, { params: toParams(query) });
  }

  /** The same table as a file. The API chooses the name, which has the filters in it (FR-STAT-05). */
  export(query: StatsQuery, format: StatsFormat): Observable<{ name: string; content: Blob }> {
    return this.http
      .get(`${this.baseUrl}/export`, {
        params: toParams(query).set('format', format),
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((response) => ({
          name:
            response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)/)?.[1] ??
            `indlela-stem-stats.${format}`,
          content: response.body!,
        })),
      );
  }
}

function toParams(query: StatsQuery): HttpParams {
  const params = new HttpParams()
    .set('from', isoDay(query.from))
    .set('to', isoDay(query.to))
    .set('sort', (query.descending ? '-' : '') + query.sort)
    .set('grouped', query.grouped);
  return query.fieldId ? params.set('fieldId', query.fieldId) : params;
}

/** The calendar day as yyyy-MM-dd. toISOString() would give the day in UTC, which can be the day before. */
function isoDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
