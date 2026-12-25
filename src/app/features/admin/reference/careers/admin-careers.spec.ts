import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CareerDetail, CareerRow } from '../../../../core/reference/reference.models';
import { AdminCareers } from './admin-careers';

const base = '/api/admin/careers';
const row: CareerRow = {
  id: 'c1',
  title: 'Software Developer',
  fieldName: 'ICT',
  positionCount: 2,
  updatedAtUtc: '2026-12-25T23:00:00Z',
};
const detail: CareerDetail = {
  id: 'c1',
  fieldId: 'f1',
  title: row.title,
  description: 'Writes code.',
  positions: ['Junior developer', 'Senior developer'],
  rowVersion: 'v1',
};

describe('AdminCareers', () => {
  let fixture: ComponentFixture<AdminCareers>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const click = (selector: string, text = '') =>
    Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
      .find((b) => b.textContent?.includes(text))!
      .click();

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Answers the open list request and returns its query string. */
  function flushList(items = [row]): string {
    const request = http.expectOne((r) => r.method === 'GET' && r.url === base);
    request.flush({ items, totalCount: items.length });
    return request.request.params.toString();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AdminCareers],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminCareers);
    http.expectOne('/api/admin/fields').flush([{ id: 'f1', name: 'ICT' }]);
    expect(flushList()).toBe('page=1&pageSize=25&sort=title');
    await settle();
  });

  afterEach(() => http.verify());

  it('sorts on the server (FR-REF-07)', () => {
    el().querySelector<HTMLElement>('th.mat-column-positions .mat-sort-header-container')!.click();
    expect(flushList()).toBe('page=1&pageSize=25&sort=-positions');
  });

  it('opens a career path and saves it with its row version (FR-REF-01)', async () => {
    click('[aria-label="Edit Software Developer"]');
    http.expectOne(`${base}/c1`).flush(detail);
    await settle();
    const positions = Array.from(document.querySelectorAll('app-career-dialog li > span'));
    expect(positions.map((p) => p.textContent)).toEqual(detail.positions);

    click('app-career-dialog button', 'Save');
    const request = http.expectOne({ method: 'PUT', url: `${base}/c1` });
    const { id, ...body } = detail;
    expect(id).toBe('c1');
    expect(request.request.body).toEqual(body);
    request.flush(detail);
    await vi.waitFor(() => flushList());
  });

  it('does not save a career path without its required parts (FR-REF-01)', async () => {
    click('.header button', 'Add career path');
    await settle();
    click('app-career-dialog button', 'Save');
    await settle();
    const text = document.querySelector('app-career-dialog')!.textContent;
    expect(text).toContain('Enter a title.');
    expect(text).toContain('Choose a STEM field.');
    expect(text).toContain('Enter at least one position.');
    click('app-career-dialog button', 'Cancel');
    await settle();
  });

  it('lists the affected specializations before deleting (FR-REF-08)', async () => {
    click('[aria-label="Delete Software Developer"]');
    http.expectOne(`${base}/c1/specializations`).flush([
      { name: 'DevOps', fieldName: 'ICT', status: 'Published' },
      { name: 'Networking', fieldName: 'ICT', status: 'Hidden' },
    ]);
    await settle();
    const items = Array.from(document.querySelectorAll('app-confirm-dialog li'));
    expect(items.map((i) => i.textContent)).toEqual(['DevOps (ICT)', 'Networking (ICT), hidden']);

    click('app-confirm-dialog button', 'Delete');
    const request = await vi.waitFor(() =>
      http.expectOne({ method: 'DELETE', url: `${base}/c1?confirmed=true` }),
    );
    request.flush(null);
    flushList([]);
    await settle();
    expect(el().textContent).toContain('No career paths found.');
  });
});
