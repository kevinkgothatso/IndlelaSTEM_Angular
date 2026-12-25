import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EMPTY, Observable, catchError, filter } from 'rxjs';
import { FieldsService } from '../../../../core/fields/fields.service';
import {
  CareerDetail,
  CareerRow,
  ReferencePage,
  ReferenceQuery,
} from '../../../../core/reference/reference.models';
import { readApiError } from '../../../../shared/api-errors';
import { ReferenceList } from '../reference-list';
import { CareerDialog, CareerDialogData } from './career-dialog';

/** Admin list of career paths (FR-REF-01, 07 and 08). */
@Component({
  selector: 'app-admin-careers',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './admin-careers.html',
  styleUrl: '../reference-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCareers extends ReferenceList<CareerRow> {
  protected readonly type = 'careers';
  protected readonly columns = ['title', 'field', 'positions', 'updated', 'actions'];
  protected readonly fields = signal<{ id: string; name: string }[]>([]);

  constructor() {
    super('title');
    inject(FieldsService)
      .getAdminFields()
      .pipe(
        catchError(() => EMPTY), // the list shows its own error
        takeUntilDestroyed(),
      )
      .subscribe((fields) => this.fields.set(fields));
  }

  protected fetch(query: ReferenceQuery): Observable<ReferencePage<CareerRow>> {
    return this.reference.getCareers(query);
  }

  protected openDialog(row?: CareerRow): void {
    if (!row) {
      this.edit(null);
      return;
    }
    // The list does not have the description and the positions.
    this.busy.set(true);
    this.reference.getCareer(row.id).subscribe({
      next: (career) => {
        this.busy.set(false);
        this.edit(career);
      },
      error: (err: unknown) => this.finish(readApiError(err).message),
    });
  }

  protected remove(row: CareerRow): void {
    this.confirmDelete(
      row,
      row.title,
      `It is removed from the Information tab of the specializations in ${row.fieldName}:`,
    );
  }

  private edit(existing: CareerDetail | null): void {
    const data: CareerDialogData = {
      existing,
      fields: this.fields(),
      fieldId: this.query().fieldId ?? null,
    };
    this.dialog
      .open(CareerDialog, { data, width: '760px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter((saved): saved is CareerDetail => !!saved))
      .subscribe((saved) => this.finish(`"${saved.title}" ${existing ? 'saved' : 'added'}.`));
  }
}
