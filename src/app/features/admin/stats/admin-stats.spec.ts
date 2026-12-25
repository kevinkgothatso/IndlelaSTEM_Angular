import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { Stats, StatsFigures } from '../../../core/stats/stats.models';
import { DMY_DATE_FORMATS, DmyDateAdapter } from '../../../shared/dmy-date-adapter';
import { AdminStats } from './admin-stats';

const figures = (changes: Partial<StatsFigures> = {}): StatsFigures => ({
  views: 0,
  enrolments: 0,
  quizAttempts: 0,
  quizTakers: 0,
  quizAverage: null,
  quizPassRate: null,
  testAttempts: 0,
  testAverage: null,
  ...changes,
});

const stats: Stats = {
  from: '2026-11-26',
  to: '2026-12-25',
  fieldName: null,
  rows: [
    {
      fieldName: 'ICT',
      specialization: 'DevOps',
      status: 'published',
      figures: figures({ views: 1234, quizTakers: 3, quizAverage: 61.7, quizPassRate: 66.7 }),
    },
    { fieldName: 'ICT', specialization: 'Networking', status: 'hidden', figures: figures() },
  ],
  totals: figures({ views: 1234, quizTakers: 3, quizAverage: 61.7, quizPassRate: 66.7 }),
};

describe('AdminStats', () => {
  let fixture: ComponentFixture<AdminStats>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const texts = (selector: string) =>
    Array.from(el().querySelectorAll(selector)).map((e) => e.textContent!.trim());
  const isTable = (r: { url: string }) => r.url === '/api/admin/stats';

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Answers the open table request and returns its query parameters. */
  async function flushTable(table = stats): Promise<Record<string, string>> {
    const request = http.expectOne(isTable);
    request.flush(table);
    await settle();
    const { params } = request.request;
    return Object.fromEntries(params.keys().map((key) => [key, params.get(key)!]));
  }

  beforeEach(async () => {
    // 23:30 UTC on 24 December is already 25 December in South Africa.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T23:30:00Z') });
    TestBed.configureTestingModule({
      imports: [AdminStats],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DateAdapter, useClass: DmyDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: DMY_DATE_FORMATS },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminStats);
    fixture.detectChanges();
    http.expectOne('/api/admin/fields').flush([{ id: 'ict', name: 'ICT' }]);
    expect(await flushTable()).toEqual({
      from: '2026-11-26',
      to: '2026-12-25',
      sort: '-enrolments',
      grouped: 'false',
    });
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  it('shows a row per specialization and the totals (FR-STAT-01, FR-STAT-04)', () => {
    expect(texts('tr[mat-row]:first-of-type td')).toEqual([
      'ICT',
      'DevOps',
      '1,234',
      '0',
      '0',
      '3',
      '61.7%',
      '66.7%',
      '0',
      '–',
    ]);
    expect(texts('tr[mat-row]')[1]).toContain('Hidden');
    expect(texts('tr[mat-footer-row] td')).toEqual([
      'Total',
      '',
      '1,234',
      '0',
      '0',
      '3',
      '61.7%',
      '66.7%',
      '0',
      '–',
    ]);
  });

  it('sorts numbers highest first (FR-STAT-03)', async () => {
    el().querySelector<HTMLElement>('th.mat-column-views .mat-sort-header-container')!.click();
    fixture.detectChanges();
    expect(await flushTable()).toMatchObject({ sort: '-views' });
  });

  it('loads again for a complete date range only (FR-STAT-02)', async () => {
    vi.useRealTimers(); // debounceTime needs a clock that moves
    const [from, to] = Array.from(el().querySelectorAll<HTMLInputElement>('.filters input'));
    const type = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    type(from, '01/01/2027');
    await new Promise((resolve) => setTimeout(resolve, 350));
    fixture.detectChanges();
    http.expectNone(isTable);

    type(from, '01/11/2026');
    type(to, '30/11/2026');
    await new Promise((resolve) => setTimeout(resolve, 350));
    fixture.detectChanges();
    expect(await flushTable()).toMatchObject({ from: '2026-11-01', to: '2026-11-30' });
  });

  it('asks for a summary per STEM field and marks it (FR-STAT-07)', async () => {
    el().querySelector<HTMLButtonElement>('mat-slide-toggle button')!.click();
    fixture.detectChanges();
    const summary = { fieldName: 'ICT', specialization: null, status: null, figures: figures() };
    expect(await flushTable({ ...stats, rows: [summary, ...stats.rows] })).toMatchObject({
      grouped: 'true',
    });
    expect(texts('tr.summary .name')).toEqual(['All specializations']);
  });

  it('downloads the export under the name from the API (FR-STAT-05)', () => {
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    URL.createObjectURL = () => 'blob:stats';
    URL.revokeObjectURL = () => undefined;

    Array.from(el().querySelectorAll<HTMLButtonElement>('.export button'))
      .find((b) => b.textContent?.includes('CSV'))!
      .click();
    const request = http.expectOne((r) => r.url === '/api/admin/stats/export');
    expect(request.request.params.get('format')).toBe('csv');
    expect(request.request.params.get('sort')).toBe('-enrolments');
    request.flush(new Blob(['x']), {
      headers: { 'Content-Disposition': 'attachment; filename=stats_ict.csv; filename*=UTF-8' },
    });
    expect(names).toEqual(['stats_ict.csv']);
    vi.restoreAllMocks();
  });
});
