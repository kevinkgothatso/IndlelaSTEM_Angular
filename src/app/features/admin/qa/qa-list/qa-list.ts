import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  switchMap,
} from 'rxjs';
import {
  QaListQuery,
  QaPage,
  QaRow,
  QaSortColumn,
  SpecializationStatus,
} from '../../../../core/qa/qa.models';
import { QaService } from '../../../../core/qa/qa.service';
import { readApiError } from '../../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../../shared/confirm-dialog/confirm-dialog';

/** Admin list of specializations: search, filter, sort, hide, publish and delete specializations (FR-QA-01, 16, 17). */
@Component({
  selector: 'app-qa-list',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './qa-list.html',
  styleUrl: './qa-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QaList {
  private readonly qaService = inject(QaService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = [
    'name',
    'field',
    'status',
    'questions',
    'videos',
    'updated',
    'actions',
  ];
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly query = signal<QaListQuery>({
    page: 1,
    pageSize: 25,
    search: '',
    sort: 'name',
    descending: false,
    fieldId: null,
    status: null,
  });
  protected readonly page = signal<QaPage | null>(null);
  protected readonly fields = signal<{ id: string; name: string }[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  /** A change to one of the rows is being saved. */
  protected readonly saving = signal(false);

  private readonly loadRequests = new Subject<void>();

  constructor() {
    // switchMap drops the answer to an older search when a newer one has started.
    this.loadRequests
      .pipe(
        switchMap(() =>
          this.qaService.getList(this.query()).pipe(
            catchError(() => {
              this.loading.set(false);
              this.loadError.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        const { page, pageSize } = this.query();
        const lastPage = Math.max(1, Math.ceil(result.totalCount / pageSize));
        if (page > lastPage) {
          // The last row of the last page is gone, so go back a page.
          this.change({ page: lastPage });
          return;
        }
        this.page.set(result);
        this.loading.set(false);
      });

    this.search.valueChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => this.change({ search, page: 1 }));

    this.qaService
      .getOptions()
      .pipe(
        catchError(() => EMPTY), // the list shows its own error; only the field filter is missing
        takeUntilDestroyed(),
      )
      .subscribe((options) => this.fields.set(options.fields));

    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.loadRequests.next();
  }

  protected filterField(fieldId: string | null): void {
    this.change({ fieldId, page: 1 });
  }

  protected filterStatus(status: SpecializationStatus | null): void {
    this.change({ status, page: 1 });
  }

  protected sortBy(sort: Sort): void {
    this.change({
      sort: sort.active as QaSortColumn,
      descending: sort.direction === 'desc',
      page: 1,
    });
  }

  protected goToPage(event: PageEvent): void {
    this.change({ page: event.pageIndex + 1, pageSize: event.pageSize });
  }

  protected publish(row: QaRow): void {
    this.save(this.qaService.publish(row.id), `"${row.name}" is now shown to users.`);
  }

  protected confirmHide(row: QaRow): void {
    this.confirm(
      {
        title: `Hide ${row.name}?`,
        message:
          'Users can no longer open it, enrol or take its quizzes until you publish it again.',
        confirmLabel: 'Hide',
      },
      () => this.qaService.hide(row.id),
      `"${row.name}" is now hidden.`,
    );
  }

  protected confirmDelete(row: QaRow): void {
    this.confirm(
      {
        title: `Delete ${row.name}?`,
        message:
          'It is removed for everyone, and you cannot undo this here. Results that users already have are kept. To take it offline for a while, hide it instead.',
        confirmLabel: 'Delete',
        destructive: true,
      },
      () => this.qaService.delete(row.id),
      `"${row.name}" deleted.`,
    );
  }

  private confirm(data: ConfirmDialogData, request: () => Observable<void>, done: string): void {
    this.dialog
      .open(ConfirmDialog, { data, maxWidth: 440 })
      .afterClosed()
      .pipe(filter((confirmed) => confirmed === true))
      .subscribe(() => this.save(request(), done));
  }

  private save(request: Observable<void>, done: string): void {
    this.saving.set(true);
    request.subscribe({
      next: () => this.finish(done),
      error: (err: unknown) => this.finish(readApiError(err).message),
    });
  }

  private finish(message: string): void {
    this.saving.set(false);
    this.snackBar.open(message, 'Close', { duration: 5000 });
    this.load(); // the counts change, and the row may no longer match the filters
  }

  private change(changes: Partial<QaListQuery>): void {
    this.query.update((query) => ({ ...query, ...changes }));
    this.load();
  }
}
