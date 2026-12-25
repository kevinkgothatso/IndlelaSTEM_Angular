import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { QaRow } from '../../../../core/qa/qa.models';
import { QaList } from './qa-list';

const base = '/api/admin/specializations';
const row = (id: string, changes: Partial<QaRow> = {}): QaRow => ({
  id,
  slug: `ict-${id}`,
  name: `Name ${id}`,
  fieldName: 'ICT',
  status: 'Published',
  hasBasicQuiz: true,
  questionCount: 4,
  videoCount: 1,
  updatedAtUtc: '2026-12-25T23:00:00Z',
  ...changes,
});

describe('QaList', () => {
  let fixture: ComponentFixture<QaList>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const rows = () => Array.from(el().querySelectorAll('tr[mat-row]'));
  const clickIn = (selector: string, text: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>(`${selector} button`))
      .find((b) => b.textContent?.includes(text))!
      .click();

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Answers the open list request and returns its query string. */
  function flushList(items: QaRow[], publishedCount = 2, hiddenCount = 1): string {
    const request = http.expectOne((r) => r.url === base);
    request.flush({ items, totalCount: items.length, publishedCount, hiddenCount });
    return request.request.params.toString();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [QaList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(QaList);
    http.expectOne(`${base}/options`).flush({ fields: [{ id: 'f1', name: 'ICT' }] });
    expect(flushList([row('a'), row('b', { status: 'Hidden', hasBasicQuiz: false })])).toBe(
      'page=1&pageSize=25&sort=name',
    );
    await settle();
  });

  afterEach(() => http.verify());

  it('shows the counts and rows, with dates in South African time (FR-QA-01)', () => {
    expect(Array.from(el().querySelectorAll('.counts dd')).map((d) => d.textContent)).toEqual([
      '2',
      '1',
    ]);
    expect(rows()[0].textContent).toContain('26/12/2026 01:00');
    expect(rows()[1].textContent).toContain('No Basic quiz yet');
    expect(rows()[1].textContent).toContain('Hidden');
  });

  it('sorts on the server (FR-QA-01)', async () => {
    el().querySelector<HTMLElement>('th.mat-column-questions .mat-sort-header-container')!.click();
    expect(flushList([row('a')])).toContain('sort=-questions');
  });

  it('hides a specialization after confirming, then loads the list again (FR-QA-16)', async () => {
    rows()[0].querySelector<HTMLButtonElement>('.actions button')!.click();
    await settle();
    clickIn('.mat-mdc-menu-panel', 'Hide');
    await settle();
    clickIn('app-confirm-dialog', 'Hide');
    const request = await vi.waitFor(() =>
      http.expectOne({ method: 'POST', url: `${base}/a/hide` }),
    );
    request.flush(null);
    flushList([row('a', { status: 'Hidden' })], 1, 2);
    await settle();
    expect(rows()[0].textContent).toContain('Hidden');
  });
});
