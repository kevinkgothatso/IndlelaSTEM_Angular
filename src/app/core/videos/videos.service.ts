import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Video } from './videos.models';

/** The videos of a specialization, for enrolled users (FR-VID). */
@Injectable({ providedIn: 'root' })
export class VideosService {
  private readonly http = inject(HttpClient);

  getVideos(slug: string): Observable<Video[]> {
    return this.http.get<Video[]>(
      `${environment.apiUrl}/specializations/${encodeURIComponent(slug)}/videos`,
    );
  }

  /** The address of an uploaded file. The browser's player asks for the parts it needs (FR-VID-05). */
  streamUrl(id: string): string {
    return `${environment.apiUrl}/videos/${id}/stream`;
  }
}
