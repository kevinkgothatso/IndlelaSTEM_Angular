import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SubjectRow } from '../../../../core/reference/reference.models';
import { AdminSubjects } from './admin-subjects';

const base = '/api/admin/subjects';
const row: SubjectRow = {
  id: 7,
  name: 'Accounting',
  specializationCount: 0,
  updatedAtUtc: '2026-12-25T10:00:00Z',
  rowVersion: 'v1',
};

describe('AdminSubjects', () => {
  let fixture: ComponentFixture<AdminSubjects>;
  let http: HttpTestingController;
  const click = (selector: string, text = '') =>
    Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
      .find((b) => b.textContent?.includes(text))!
      .click();

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const flushList = () =>
    http
      .expectOne((r) => r.method === 'GET' && r.url === base)
      .flush({ items: [row], totalCount: 1 });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AdminSubjects],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminSubjects);
    flushList();
    await settle();
  });

  afterEach(() => http.verify());

  it('shows a name that is already taken on the form, then saves another (FR-REF-05)', async () => {
    click('.header button', 'Add subject');
    await settle();
    const input = document.querySelector<HTMLInputElement>('app-subject-dialog input')!;
    const save = (name: string) => {
      input.value = name;
      input.dispatchEvent(new Event('input'));
      click('app-subject-dialog button', 'Save');
      return http.expectOne({ method: 'POST', url: base });
    };

    save('accounting').flush(
      { errors: { Name: ['There is already a subject with this name.'] } },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();
    expect(document.querySelector('app-subject-dialog mat-error')?.textContent).toContain(
      'There is already a subject with this name.',
    );

    const request = save(' Marine Sciences ');
    expect(request.request.body).toEqual({ name: 'Marine Sciences' });
    request.flush({ ...row, id: 8, name: 'Marine Sciences' });
    await vi.waitFor(() => flushList());
  });

  it('does not claim a confirmation when nothing uses the subject (FR-REF-08)', async () => {
    click('[aria-label="Delete Accounting"]');
    http.expectOne(`${base}/7/specializations`).flush([]);
    await settle();
    expect(document.querySelector('app-confirm-dialog')?.textContent).toContain(
      'No specialization uses it.',
    );
    click('app-confirm-dialog button', 'Delete');
    const request = await vi.waitFor(() =>
      http.expectOne({ method: 'DELETE', url: `${base}/7?confirmed=false` }),
    );
    request.flush(null);
    flushList();
  });
});
