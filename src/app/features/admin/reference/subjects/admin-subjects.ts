import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Observable, filter } from 'rxjs';
import {
  ReferencePage,
  ReferenceQuery,
  SubjectRow,
} from '../../../../core/reference/reference.models';
import { ReferenceList } from '../reference-list';
import { SubjectDialog } from './subject-dialog';

/** Admin list of senior certificate subjects (FR-REF-05, 07 and 08). */
@Component({
  selector: 'app-admin-subjects',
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
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './admin-subjects.html',
  styleUrl: '../reference-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSubjects extends ReferenceList<SubjectRow> {
  protected readonly type = 'subjects';
  protected readonly columns = ['name', 'specializations', 'updated', 'actions'];

  constructor() {
    super('name');
  }

  protected fetch(query: ReferenceQuery): Observable<ReferencePage<SubjectRow>> {
    return this.reference.getSubjects(query);
  }

  protected openDialog(row?: SubjectRow): void {
    this.dialog
      .open(SubjectDialog, { data: row ?? null, width: '480px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter((saved): saved is SubjectRow => !!saved))
      .subscribe((saved) => this.finish(`"${saved.name}" ${row ? 'saved' : 'added'}.`));
  }

  protected remove(row: SubjectRow): void {
    this.confirmDelete(row, row.name, 'It is removed from the school subjects of:');
  }
}
