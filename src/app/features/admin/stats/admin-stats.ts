import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { debounceTime, finalize } from 'rxjs';
import { FieldsService } from '../../../core/fields/fields.service';
import {
  Stats,
  StatsFigures,
  StatsFormat,
  StatsQuery,
  StatsSortColumn,
} from '../../../core/stats/stats.models';
import { StatsService } from '../../../core/stats/stats.service';
import { readApiError } from '../../../shared/api-errors';

/** Statistics per specialization, with filters, totals and export (FR-STAT). */
@Component({
  selector: 'app-admin-stats',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './admin-stats.html',
  styleUrl: './admin-stats.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminStats {
  private readonly statsService = inject(StatsService);
  private readonly fieldsService = inject(FieldsService);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly figureColumns: {
    key: keyof StatsFigures;
    label: string;
    isPercent: boolean;
  }[] = [
    { key: 'views', label: 'Views', isPercent: false },
    { key: 'enrolments', label: 'Enrolments', isPercent: false },
    { key: 'quizAttempts', label: 'Quiz attempts', isPercent: false },
    { key: 'quizTakers', label: 'Unique quiz takers', isPercent: false },
    { key: 'quizAverage', label: 'Average best quiz score', isPercent: true },
    { key: 'quizPassRate', label: 'Quiz pass rate', isPercent: true },
    { key: 'testAttempts', label: 'Test attempts', isPercent: false },
    { key: 'testAverage', label: 'Average best test score', isPercent: true },
  ];
  protected readonly columns = ['field', 'name', ...this.figureColumns.map((c) => c.key)];

  protected readonly today = southAfricanToday();
  private readonly firstDay = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 29,
  );

  /** FR-STAT-02: the last 30 days, today included. */
  protected readonly dates = new FormGroup({
    from: new FormControl<Date | null>(this.firstDay, Validators.required),
    to: new FormControl<Date | null>(this.today, Validators.required),
  });

  protected readonly query = signal<StatsQuery>({
    from: this.firstDay,
    to: this.today,
    fieldId: null,
    sort: 'enrolments',
    descending: true,
    grouped: false,
  });

  protected readonly fields = rxResource({ stream: () => this.fieldsService.getAdminFields() });
  protected readonly stats = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.statsService.getStats(params),
  });
  /** Keeps the last table on screen while the next one loads. */
  protected readonly shown = linkedSignal<Stats | undefined, Stats | undefined>({
    source: () => (this.stats.hasValue() ? this.stats.value() : undefined),
    computation: (stats, previous) => stats ?? previous?.value,
  });
  protected readonly fieldOptions = computed(() =>
    this.fields.hasValue() ? this.fields.value() : [],
  );

  /** The file that is being made. */
  protected readonly exporting = signal<StatsFormat | null>(null);

  constructor() {
    // Choosing a new range clears the to date first, so wait for a complete range.
    this.dates.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(({ from, to }) => {
        if (this.dates.valid && from && to) {
          this.change({ from, to });
        }
      });
  }

  protected change(changes: Partial<StatsQuery>): void {
    this.query.update((query) => ({ ...query, ...changes }));
  }

  protected sortBy(sort: Sort): void {
    this.change({ sort: sort.active as StatsSortColumn, descending: sort.direction === 'desc' });
  }

  protected export(format: StatsFormat): void {
    this.exporting.set(format);
    this.statsService
      .export(this.query(), format)
      .pipe(finalize(() => this.exporting.set(null)))
      .subscribe({
        next: ({ name, content }) => download(name, content),
        error: (err: unknown) =>
          this.snackBar.open(
            readApiError(err, 'We could not make the file. Please try again.').message,
            'Close',
            { duration: 5000 },
          ),
      });
  }
}

/** Today's date in South Africa (UTC+2), wherever the browser is. */
function southAfricanToday(): Date {
  const now = new Date(Date.now() + 2 * 60 * 60 * 1000);
  return new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function download(name: string, content: Blob): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
