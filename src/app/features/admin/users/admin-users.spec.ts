import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { AdminUser } from '../../../core/users/users.models';
import { AdminUsers } from './admin-users';

const user = (id: string, changes: Partial<AdminUser> = {}): AdminUser => ({
  id,
  firstName: 'First',
  lastName: id,
  email: `${id}@example.com`,
  role: 'User',
  isActive: true,
  createdAtUtc: '2026-12-01T23:00:00Z',
  lastLoginAtUtc: null,
  ...changes,
});

describe('AdminUsers', () => {
  let fixture: ComponentFixture<AdminUsers>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const rows = () => Array.from(el().querySelectorAll('tr[mat-row]'));
  const menuButton = (row: Element) => row.querySelector<HTMLButtonElement>('.actions button');
  const clickIn = (selector: string, text: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>(`${selector} button`))
      .find((b) => b.textContent?.includes(text))!
      .click();

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Answers the open list request and returns its query parameters. */
  function flushList(items: AdminUser[], totalCount = items.length): Record<string, string> {
    const request = http.expectOne((r) => r.url === '/api/admin/users');
    request.flush({ items, totalCount });
    const { params } = request.request;
    return Object.fromEntries(params.keys().map((key) => [key, params.get(key)!]));
  }

  const flushSummary = () =>
    http
      .expectOne('/api/admin/user-summary')
      .flush({ activeUsers: 7, inactiveUsers: 2, admins: 1 });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AdminUsers],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).setUser({
      id: 'me',
      email: 'me@example.com',
      firstName: 'Me',
      lastName: 'Admin',
      dateOfBirth: null,
      schoolGrade: null,
      province: null,
      testYourselfEnabled: false,
      roles: ['User', 'Admin'],
    });
    fixture = TestBed.createComponent(AdminUsers);
    expect(
      flushList([user('me', { role: 'Admin' }), user('a'), user('b', { isActive: false })], 60),
    ).toEqual({ page: '1', pageSize: '25', sort: 'name' });
    flushSummary();
    await settle();
  });

  afterEach(() => http.verify());

  it('shows the counts and users, with dates in South African time (FR-USR-01, FR-USR-02)', () => {
    expect(Array.from(el().querySelectorAll('.counts dd')).map((d) => d.textContent)).toEqual([
      '7',
      '2',
      '1',
    ]);
    expect(rows()).toHaveLength(3);
    expect(rows()[1].textContent).toContain('02/12/2026');
    expect(rows()[1].textContent).toContain('Never');
    expect(rows()[2].textContent).toContain('Inactive');
  });

  it('offers no actions on your own account (FR-USR-05)', () => {
    expect(menuButton(rows()[0])).toBeNull();
    expect(menuButton(rows()[1])).not.toBeNull();
  });

  it('sorts and pages on the server, and a search starts at page 1 (FR-USR-01)', async () => {
    el().querySelector<HTMLElement>('th.mat-column-email .mat-sort-header-container')!.click();
    expect(flushList([user('a')], 60)).toMatchObject({ sort: 'email', page: '1' });
    await settle();
    el().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    expect(flushList([user('a')], 60)).toMatchObject({ sort: 'email', page: '2' });

    const input = el().querySelector('input')!;
    input.value = ' thandi ';
    input.dispatchEvent(new Event('input'));
    const params = await vi.waitFor(() => flushList([]));
    expect(params).toMatchObject({ search: 'thandi', page: '1' });
    await settle();
    expect(el().textContent).toContain('No users match your search.');
  });

  it('deactivates after confirming, then loads the list and counts again (FR-USR-04)', async () => {
    menuButton(rows()[1])!.click();
    await settle();
    clickIn('.mat-mdc-menu-panel', 'Deactivate');
    await settle();
    clickIn('app-confirm-dialog', 'Deactivate');
    // The dialog closes first.
    const request = await vi.waitFor(() =>
      http.expectOne({ method: 'POST', url: '/api/admin/users/a/deactivate' }),
    );
    request.flush(user('a', { isActive: false }));
    flushList([user('a', { isActive: false })]);
    flushSummary();
    await settle();
    expect(rows()[0].textContent).toContain('Inactive');
  });

  it('makes a user an admin after confirming (FR-USR-03)', async () => {
    menuButton(rows()[1])!.click();
    await settle();
    clickIn('.mat-mdc-menu-panel', 'Make admin');
    await settle();
    clickIn('app-confirm-dialog', 'Make admin');
    const request = await vi.waitFor(() =>
      http.expectOne({ method: 'POST', url: '/api/admin/users/a/role' }),
    );
    expect(request.request.body).toEqual({ role: 'Admin' });
    request.flush(user('a', { role: 'Admin' }));
    flushList([user('a', { role: 'Admin' })]);
    flushSummary();
    await settle();
    expect(rows()[0].querySelector('.tag')?.textContent).toBe('Admin');
  });

  it('goes back a page when the last page has become empty', async () => {
    el().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    flushList([], 25);
    expect(flushList([user('a')], 25)).toMatchObject({ page: '1' });
    await settle();
    expect(rows()).toHaveLength(1);
  });
});
