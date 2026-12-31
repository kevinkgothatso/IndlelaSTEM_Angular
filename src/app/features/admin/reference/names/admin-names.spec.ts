import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { NamedItem } from '../../../../core/reference/reference.models';
import { AdminNames } from './admin-names';
import { NAME_LISTS } from './name-lists';

const base = '/api/admin/institutions';
const row: NamedItem = {
  id: 7,
  name: 'Eduvos',
  specializationCount: 0,
  updatedAtUtc: '2026-12-25T10:00:00Z',
  rowVersion: 'v1',
};

describe('AdminNames', () => {
  let fixture: ComponentFixture<AdminNames>;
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
      imports: [AdminNames],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { list: NAME_LISTS.institutions } } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminNames);
    flushList();
    await settle();
  });

  afterEach(() => http.verify());

  it('shows a name that is already taken on the form, then saves another (FR-REF-09)', async () => {
    click('.header button', 'Add institution');
    await settle();
    const input = document.querySelector<HTMLInputElement>('app-name-dialog input')!;
    const save = (name: string) => {
      input.value = name;
      input.dispatchEvent(new Event('input'));
      click('app-name-dialog button', 'Save');
      return http.expectOne({ method: 'POST', url: base });
    };

    save('eduvos').flush(
      { errors: { Name: ['This institution is already in the list.'] } },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();
    expect(document.querySelector('app-name-dialog mat-error')?.textContent).toContain(
      'This institution is already in the list.',
    );

    const request = save(' Rosebank College ');
    expect(request.request.body).toEqual({ name: 'Rosebank College' });
    request.flush({ ...row, id: 8, name: 'Rosebank College' });
    await vi.waitFor(() => flushList());
  });

  it('does not claim a confirmation when nothing uses it (FR-REF-08)', async () => {
    click('[aria-label="Delete Eduvos"]');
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
