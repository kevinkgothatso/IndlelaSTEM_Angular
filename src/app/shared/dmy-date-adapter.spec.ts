import { TestBed } from '@angular/core/testing';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { DMY_DATE_FORMATS, DmyDateAdapter } from './dmy-date-adapter';

describe('DmyDateAdapter', () => {
  let adapter: DmyDateAdapter;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [DmyDateAdapter, { provide: MAT_DATE_LOCALE, useValue: 'en-ZA' }],
    });
    adapter = TestBed.inject(DmyDateAdapter);
  });

  it('reads DD/MM/YYYY', () => {
    const date = adapter.parse('05/04/2008')!;
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2008, 3, 5]);
  });

  it('rejects impossible dates', () => {
    expect(adapter.isValid(adapter.parse('31/02/2008')!)).toBe(false);
  });

  it('writes DD/MM/YYYY in the input', () => {
    expect(adapter.format(new Date(2008, 3, 5), DMY_DATE_FORMATS.display.dateInput)).toBe('05/04/2008');
  });
});
