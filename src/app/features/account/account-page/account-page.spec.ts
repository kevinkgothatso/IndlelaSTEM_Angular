import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { MyEnrolment } from '../../../core/account/account.models';
import { CurrentUser } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { AccountPage } from './account-page';

const user: CurrentUser = {
  id: 'u1',
  email: 'thandi@example.com',
  firstName: 'Thandi',
  lastName: 'Dlamini',
  dateOfBirth: '2009-05-01',
  schoolGrade: 10,
  province: 'Gauteng',
  testYourselfEnabled: false,
  roles: ['User'],
};
const enrolment = (slug: string, isAvailable = true): MyEnrolment => ({
  slug,
  name: `Name ${slug}`,
  fieldName: 'ICT',
  enrolledAtUtc: '2026-12-23T08:00:00Z',
  isAvailable,
});

describe('AccountPage', () => {
  let fixture: ComponentFixture<AccountPage>;
  let http: HttpTestingController;
  let auth: AuthService;
  const el = () => fixture.nativeElement as HTMLElement;
  const button = (text: string, root: ParentNode = el()) =>
    Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.trim() === text)!;
  const type = (selector: string, value: string, root: ParentNode = el()) => {
    const field = root.querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
  };

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AccountPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.setUser(user);
    fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    http.expectOne('/api/account').flush(user);
    // The enrolments are asked for once the profile is shown.
    const enrolments = await vi.waitFor(() => {
      fixture.detectChanges();
      return http.expectOne('/api/enrolments');
    });
    enrolments.flush([enrolment('a'), enrolment('b', false)]);
    await settle();
  });

  afterEach(() => http.verify());

  it('shows the profile and saves changes, also in the nav bar (FR-ACC-01)', async () => {
    expect(el().querySelector('.facts')?.textContent).toContain('01/05/2009');
    type('[formControlName=firstName]', ' Zola ');
    button('Save changes').click();
    const request = http.expectOne({ method: 'PUT', url: '/api/account' });
    expect(request.request.body).toEqual({
      firstName: 'Zola',
      lastName: 'Dlamini',
      schoolGrade: 10,
      province: 'Gauteng',
    });
    request.flush({ ...user, firstName: 'Zola' });
    await settle();
    expect(auth.initials()).toBe('ZD');
  });

  it('shows a wrong current password at its field (FR-ACC-02)', async () => {
    type('[formControlName=currentPassword]', 'wrong');
    type('[formControlName=password]', 'Newpass12');
    type('[formControlName=confirmPassword]', 'Newpass12');
    button('Change password').click();
    http
      .expectOne('/api/account/password')
      .flush(
        { errors: { CurrentPassword: ['Your current password is incorrect.'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    await settle();
    expect(el().querySelector('app-password-form mat-error')?.textContent).toBe(
      'Your current password is incorrect.',
    );
  });

  it('lists enrolments and unenrols, also from a hidden specialization (FR-ACC-03)', async () => {
    const rows = () => Array.from(el().querySelectorAll('app-my-enrolments li'));
    expect(rows()).toHaveLength(2);
    expect(rows()[0].querySelector('a')?.getAttribute('href')).toBe('/specializations/a');
    expect(rows()[1].querySelector('a')).toBeNull();
    expect(rows()[1].textContent).toContain('Not available at the moment');

    button('Unenrol', rows()[1]).click();
    await settle();
    button('Unenrol', document.querySelector('app-confirm-dialog')!).click();
    // The dialog closes first.
    const request = await vi.waitFor(() =>
      http.expectOne({ method: 'DELETE', url: '/api/specializations/b/enrolment' }),
    );
    request.flush({});
    await settle();
    expect(rows()).toHaveLength(1);
  });

  it('turns Test yourself on, and puts the switch back when that fails', async () => {
    const toggle = () =>
      el().querySelector<HTMLButtonElement>('app-test-yourself-setting [role=switch]')!;
    const url = '/api/account/test-yourself';
    expect(toggle().getAttribute('aria-checked')).toBe('false');
    toggle().click();
    http.expectOne(url).flush({}, { status: 500, statusText: 'Error' });
    await settle();
    expect(toggle().getAttribute('aria-checked')).toBe('false');
    expect(auth.user()?.testYourselfEnabled).toBe(false);

    toggle().click();
    const request = http.expectOne({ method: 'PUT', url });
    expect(request.request.body).toEqual({ enabled: true });
    request.flush({ ...user, testYourselfEnabled: true });
    await settle();
    expect(toggle().getAttribute('aria-checked')).toBe('true');
    expect(auth.user()?.testYourselfEnabled).toBe(true);
  });

  it('deletes the account with the password, then forgets the user (FR-ACC-05)', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    button('Delete my account').click();
    await settle();
    const dialog = document.querySelector('app-delete-account-dialog')!;
    type('input', 'Passw0rd1', dialog);
    button('Delete my account', dialog).click();
    const request = http.expectOne({ method: 'DELETE', url: '/api/account' });
    expect(request.request.body).toEqual({ password: 'Passw0rd1' });
    request.flush(null);
    await settle();
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith('/'));
    expect(auth.isAuthenticated()).toBe(false);
  });
});
