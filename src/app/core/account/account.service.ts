import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CurrentUser } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { ChangePasswordRequest, MyEnrolment, UpdateProfileRequest } from './account.models';

/** The logged-in user's own account (FR-ACC). */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/account`;

  getProfile(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(this.baseUrl);
  }

  /** Also updates the name and initials in the nav bar. */
  updateProfile(request: UpdateProfileRequest): Observable<CurrentUser> {
    return this.http
      .put<CurrentUser>(this.baseUrl, request)
      .pipe(tap((user) => this.auth.setUser(user)));
  }

  /** Also shows or hides Test yourself in the menu. */
  setTestYourself(enabled: boolean): Observable<CurrentUser> {
    return this.http
      .put<CurrentUser>(`${this.baseUrl}/test-yourself`, { enabled })
      .pipe(tap((user) => this.auth.setUser(user)));
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/password`, request);
  }

  getEnrolments(): Observable<MyEnrolment[]> {
    return this.http.get<MyEnrolment[]>(`${environment.apiUrl}/enrolments`);
  }

  exportData(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/export`, { responseType: 'blob' });
  }

  /** The API ends the session, so the user is forgotten here too. */
  deleteAccount(password: string): Observable<void> {
    return this.http
      .delete<void>(this.baseUrl, { body: { password } })
      .pipe(tap(() => this.auth.clearUser()));
  }
}
