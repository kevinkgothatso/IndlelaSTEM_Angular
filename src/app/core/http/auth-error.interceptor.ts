import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

/** Auth calls handle their own 401 messages (for example a failed login). */
const AUTH_ENDPOINTS = ['/auth/me', '/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password'];

/**
 * 401 from the API: the session has ended (expired, logged out elsewhere or deactivated),
 * so go to the login page and come back afterwards (FR-AUTH-09).
 * 403: the user is logged in but not allowed (FR-AUTH-08).
 */
export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !AUTH_ENDPOINTS.some((url) => req.url.includes(url))) {
        if (error.status === 401) {
          auth.clearUser();
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (error.status === 403) {
          router.navigateByUrl('/403');
        }
      }
      return throwError(() => error);
    }),
  );
};
