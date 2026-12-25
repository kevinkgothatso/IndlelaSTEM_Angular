import { Directive, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Sort } from '@angular/material/sort';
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
  AffectedSpecialization,
  ReferencePage,
  ReferenceQuery,
} from '../../../core/reference/reference.models';
import { ReferenceService, ReferenceType } from '../../../core/reference/reference.service';
import { readApiError } from '../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';

/** What the career paths and school subjects lists share: paging, search, sort and delete (FR-REF-07, 08). */
@Directive()
export abstract class ReferenceList<Row extends { id: string | number }> {
  protected readonly reference = inject(ReferenceService);
  protected readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly query = signal<ReferenceQuery>({
    page: 1,
    pageSize: 25,
    search: '',
    sort: '',
    descending: false,
  });
  protected readonly page = signal<ReferencePage<Row> | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  /** A row is being opened or deleted. */
  protected readonly busy = signal(false);

  private readonly loadRequests = new Subject<void>();

  protected abstract readonly type: ReferenceType;
  protected abstract fetch(query: ReferenceQuery): Observable<ReferencePage<Row>>;

  constructor(defaultSort: string) {
    this.query.update((query) => ({ ...query, sort: defaultSort }));

    // switchMap drops the answer to an older search when a newer one has started.
    this.loadRequests
      .pipe(
        switchMap(() =>
          this.fetch(this.query()).pipe(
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

    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.loadRequests.next();
  }

  protected sortBy(sort: Sort): void {
    this.change({ sort: sort.active, descending: sort.direction === 'desc', page: 1 });
  }

  protected goToPage(event: PageEvent): void {
    this.change({ page: event.pageIndex + 1, pageSize: event.pageSize });
  }

  protected change(changes: Partial<ReferenceQuery>): void {
    this.query.update((query) => ({ ...query, ...changes }));
    this.load();
  }

  /** Asks first, with the specializations that change (FR-REF-08). */
  protected confirmDelete(row: Row, name: string, consequence: string): void {
    this.busy.set(true);
    this.reference.getAffected(this.type, row.id).subscribe({
      next: (affected) => {
        this.busy.set(false);
        const data: ConfirmDialogData = {
          title: `Delete ${name}?`,
          message: affected.length > 0 ? consequence : 'No specialization uses it.',
          items: affected.map(describe),
          confirmLabel: 'Delete',
          destructive: true,
        };
        this.dialog
          .open(ConfirmDialog, { data, width: '480px' })
          .afterClosed()
          .pipe(filter((confirmed) => confirmed === true))
          .subscribe(() => this.delete(row, name, affected.length > 0));
      },
      error: (err: unknown) => this.finish(readApiError(err).message),
    });
  }

  private delete(row: Row, name: string, confirmed: boolean): void {
    this.busy.set(true);
    this.reference.delete(this.type, row.id, confirmed).subscribe({
      next: () => this.finish(`"${name}" deleted.`),
      error: (err: unknown) => this.finish(readApiError(err).message),
    });
  }

  protected finish(message: string): void {
    this.busy.set(false);
    this.snackBar.open(message, 'Close', { duration: 5000 });
    this.load();
  }
}

function describe({ name, fieldName, status }: AffectedSpecialization): string {
  return `${name} (${fieldName})${status === 'Hidden' ? ', hidden' : ''}`;
}
