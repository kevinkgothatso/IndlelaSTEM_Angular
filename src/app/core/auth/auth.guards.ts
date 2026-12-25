import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Pages that need login. Visitors go to the login page and come back afterwards (FR-AUTH-09). */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/**
 * Test yourself is off until the user turns it on, so its pages lead to the account page, where the
 * setting is. Use after authGuard, which handles visitors.
 */
export const testYourselfGuard: CanActivateFn = () => {
  const user = inject(AuthService).user();
  return !user || user.testYourselfEnabled ? true : inject(Router).createUrlTree(['/account']);
};

/** Admin screens (FR-AUTH-08). Visitors go to login; users without the Admin role see 403. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  return auth.isAdmin() ? true : router.createUrlTree(['/403']);
};

/** Login, register and password pages. Logged-in users go straight to the home page. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated() ? router.createUrlTree(['/home']) : true;
};

/** Only follow return URLs inside this app. */
export function safeReturnUrl(url: string | null | undefined): string {
  return url && url.startsWith('/') && !url.startsWith('//') ? url : '/home';
}
