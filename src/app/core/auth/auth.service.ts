import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, firstValueFrom, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CurrentUser,
  LoginRequest,
  MeResponse,
  MessageResponse,
  RegisterRequest,
  ResetPasswordRequest,
} from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  private readonly _user = signal<CurrentUser | null>(null);

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.roles.includes('Admin') ?? false);
  readonly initials = computed(() => {
    const user = this._user();
    return user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() : '';
  });

  /** Show changed details, e.g. after the user edits their profile (FR-ACC-01). */
  setUser(user: CurrentUser): void {
    this._user.set(user);
  }

  /** Forget the user locally, e.g. when the API says the session has ended. */
  clearUser(): void {
    this._user.set(null);
  }

  /** Called once on start-up: learns who is logged in and gets the XSRF-TOKEN cookie. */
  loadCurrentUser(): Promise<void> {
    return firstValueFrom(
      this.http.get<MeResponse>(`${this.baseUrl}/me`).pipe(
        tap((res) => this._user.set(res.isAuthenticated ? res.user : null)),
        map(() => undefined),
        catchError(() => {
          this._user.set(null);
          return of(undefined);
        }),
      ),
    );
  }

  login(request: LoginRequest): Observable<CurrentUser> {
    return this.http.post<MeResponse>(`${this.baseUrl}/login`, request).pipe(
      map((res) => res.user!),
      tap((user) => this._user.set(user)),
    );
  }

  register(request: RegisterRequest): Observable<CurrentUser> {
    return this.http.post<MeResponse>(`${this.baseUrl}/register`, request).pipe(
      map((res) => res.user!),
      tap((user) => this._user.set(user)),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/logout`, {}).pipe(tap(() => this._user.set(null)));
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.baseUrl}/forgot-password`, { email });
  }

  resetPassword(request: ResetPasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.baseUrl}/reset-password`, request);
  }
}
