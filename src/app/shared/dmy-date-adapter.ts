import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

/**
 * Native date adapter that reads and writes dates typed in the input as DD/MM/YYYY
 * (the browser's own parser would read 05/04/2008 as 4 May). Calendar labels still
 * come from the locale.
 */
@Injectable()
export class DmyDateAdapter extends NativeDateAdapter {
  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (typeof value === 'string') {
      const match = value.trim().match(/^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$/);
      if (match) {
        const [, d, m, y] = match.map(Number);
        const date = new Date(y, m - 1, d);
        // Reject impossible dates such as 31/02/2008.
        return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
          ? date
          : this.invalid();
      }
      return value.trim() ? this.invalid() : null;
    }
    return super.parse(value, parseFormat);
  }

  override format(date: Date, displayFormat: object): string {
    // The input field shows DD/MM/YYYY; other formats (calendar headers) use the locale.
    if (displayFormat === DMY_DATE_FORMATS.display.dateInput) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    }
    return super.format(date, displayFormat);
  }
}

export const DMY_DATE_FORMATS = {
  parse: { dateInput: null },
  display: {
    dateInput: { year: 'numeric', month: '2-digit', day: '2-digit' },
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};
