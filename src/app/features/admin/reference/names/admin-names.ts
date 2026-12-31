import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
import { ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs';
import { NamedItem } from '../../../../core/reference/reference.models';
import { ReferenceList } from '../reference-list';
import { NameDialog, NameDialogData } from './name-dialog';
import { NameListPage } from './name-lists';

/**
 * Admin page for one list of names: school subjects, institutions, tools or companies (FR-REF-05 to 10).
 * The route says which one.
 */
@Component({
  selector: 'app-admin-names',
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
  templateUrl: './admin-names.html',
  styleUrl: '../reference-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNames extends ReferenceList<NamedItem> {
  protected readonly list: NameListPage;
  protected readonly columns = ['name', 'specializations', 'updated', 'actions'];

  constructor() {
    const list = inject(ActivatedRoute).snapshot.data['list'] as NameListPage;
    super(list.type, 'name');
    this.list = list;
  }

  protected openDialog(row?: NamedItem): void {
    const data: NameDialogData = { existing: row ?? null, list: this.list };
    this.dialog
      .open(NameDialog, { data, width: '480px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter((saved): saved is NamedItem => !!saved))
      .subscribe((saved) => this.finish(`"${saved.name}" ${row ? 'saved' : 'added'}.`));
  }

  protected remove(row: NamedItem): void {
    this.confirmDelete(row, row.name, `It is removed from the ${this.list.plural} of:`);
  }
}
