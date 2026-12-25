import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { of } from 'rxjs';
import { adminGuard, authGuard, guestGuard, safeReturnUrl, testYourselfGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { CurrentUser } from './auth.models';

const user = (roles: string[], testYourselfEnabled = false): CurrentUser => ({
  id: '1',
  email: 'a@b.co.za',
  firstName: 'Thandi',
  lastName: 'Mokoena',
  dateOfBirth: '2008-04-05',
  schoolGrade: 11,
  province: 'Gauteng',
  testYourselfEnabled,
  roles,
});

describe('auth guards', () => {
  let auth: AuthService;
  let router: Router;
  const state = { url: '/admin/stats' } as RouterStateSnapshot;
  const route = {} as ActivatedRouteSnapshot;
  const run = (guard: typeof authGuard) => TestBed.runInInjectionContext(() => guard(route, state));
  const urlOf = (result: unknown) => router.serializeUrl(result as UrlTree);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  const logIn = (roles: string[]) => {
    vi.spyOn(auth['http'], 'post').mockReturnValue(of({ isAuthenticated: true, user: user(roles) }));
    auth.login({ email: 'a@b.co.za', password: 'x', rememberMe: false }).subscribe();
  };

  it('sends visitors to login with a return URL (FR-AUTH-09)', () => {
    expect(urlOf(run(authGuard))).toBe('/login?returnUrl=%2Fadmin%2Fstats');
    expect(urlOf(run(adminGuard))).toBe('/login?returnUrl=%2Fadmin%2Fstats');
  });

  it('sends users without the Admin role to 403 (FR-AUTH-08)', () => {
    logIn(['User']);
    expect(run(authGuard)).toBe(true);
    expect(urlOf(run(adminGuard))).toBe('/403');
  });

  it('lets admins in', () => {
    logIn(['User', 'Admin']);
    expect(run(adminGuard)).toBe(true);
  });

  it('opens Test yourself only when the user turned it on', () => {
    auth.setUser(user(['User']));
    expect(urlOf(run(testYourselfGuard))).toBe('/account');
    auth.setUser(user(['User'], true));
    expect(run(testYourselfGuard)).toBe(true);
  });

  it('sends logged-in users away from the login page', () => {
    expect(run(guestGuard)).toBe(true);
    logIn(['User']);
    expect(urlOf(run(guestGuard))).toBe('/home');
  });

  it('only follows return URLs inside the app', () => {
    expect(safeReturnUrl('/grading')).toBe('/grading');
    expect(safeReturnUrl('//evil.example')).toBe('/home');
    expect(safeReturnUrl('https://evil.example')).toBe('/home');
    expect(safeReturnUrl(null)).toBe('/home');
  });
});
