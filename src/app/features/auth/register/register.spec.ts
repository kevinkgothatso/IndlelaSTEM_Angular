import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { Router, provideRouter } from '@angular/router';
import { Register } from './register';

const SCRIPT = 'script[src^="https://challenges.cloudflare.com/turnstile/"]';

describe('Register security check (NFR-SEC-05)', () => {
  let fixture: ComponentFixture<Register>;
  let http: HttpTestingController;
  let options: Record<string, (token?: string) => void>;
  const turnstile = {
    render: vi.fn((_: HTMLElement, o: typeof options) => {
      options = o;
      return 'w1';
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  const el = () => fixture.nativeElement as HTMLElement;
  const submit = () => el().querySelector<HTMLButtonElement>('button[type=submit]')!.click();

  // The script is added once per page, so one test covers the whole life of the form.
  it('offers a retry, needs a token, sends it, and gets a new one after an error', async () => {
    TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNativeDateAdapter(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Register);
    fixture.detectChanges();
    await fixture.whenStable();

    // Blocked network.
    document.querySelector<HTMLScriptElement>(SCRIPT)!.onerror!(new Event('error'));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el().querySelector('app-turnstile [role=alert]')).not.toBeNull();
    });
    el().querySelector<HTMLButtonElement>('app-turnstile button')!.click();
    (window as unknown as { turnstile: typeof turnstile }).turnstile = turnstile;
    document.querySelector<HTMLScriptElement>(SCRIPT)!.onload!(new Event('load'));
    await vi.waitFor(() => expect(turnstile.render).toHaveBeenCalled());

    const form = (fixture.componentInstance as unknown as { form: Register['form'] })['form'];
    form.patchValue({
      firstName: 'Thandi',
      lastName: 'Dlamini',
      email: 'thandi@example.com',
      password: 'Passw0rd1',
      confirmPassword: 'Passw0rd1',
      dateOfBirth: new Date(2009, 4, 1),
      acceptPrivacy: true,
    });
    submit();
    fixture.detectChanges();
    http.expectNone('/api/auth/register');
    expect(el().textContent).toContain('Wait for the security check to finish');

    options['callback']('token-1');
    submit();
    const first = http.expectOne('/api/auth/register');
    expect(first.request.body.turnstileToken).toBe('token-1');
    first.flush({ title: 'No' }, { status: 400, statusText: 'Bad Request' });
    expect(turnstile.reset).toHaveBeenCalledWith('w1');
    submit();
    http.expectNone('/api/auth/register');

    options['callback']('token-2');
    submit();
    http.expectOne('/api/auth/register').flush({ isAuthenticated: true, user: { roles: [] } });
    expect(navigate).toHaveBeenCalled();
    fixture.destroy();
    expect(turnstile.remove).toHaveBeenCalledWith('w1');
    http.verify();
  });
});
