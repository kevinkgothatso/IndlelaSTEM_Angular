import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { AdminField } from '../../../core/fields/fields.models';
import { FieldsService } from '../../../core/fields/fields.service';
import { readApiError } from '../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { FieldDialog } from './field-dialog';

/** Admin list of STEM fields: create, edit, reorder, hide and delete (FR-FLD-08, FR-FLD-09). */
@Component({
  selector: 'app-admin-fields',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    CdkDropList,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatTooltipModule,
    RouterLink,
  ],
  templateUrl: './admin-fields.html',
  styleUrl: './admin-fields.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminFields implements OnInit {
  private readonly fieldsService = inject(FieldsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly fields = signal<AdminField[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.fieldsService.getAdminFields().subscribe({
      next: (fields) => {
        this.fields.set(fields);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  protected openDialog(field?: AdminField): void {
    this.dialog
      .open(FieldDialog, { data: field ?? null, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter((saved): saved is AdminField => !!saved))
      .subscribe((saved) => {
        this.notify(field ? `"${saved.name}" saved.` : `"${saved.name}" added.`);
        this.load();
      });
  }

  protected toggleVisibility(field: AdminField, isVisible: boolean): void {
    this.fieldsService.setVisibility(field.id, isVisible).subscribe({
      next: (updated) => {
        this.replace(updated);
        this.notify(isVisible ? `"${field.name}" is now shown to users.` : `"${field.name}" is now hidden.`);
      },
      error: (err) => {
        this.replace({ ...field }); // put the toggle back
        this.notify(readApiError(err).message);
      },
    });
  }

  protected drop(event: CdkDragDrop<AdminField[]>): void {
    if (event.previousIndex === event.currentIndex) return;

    const previous = this.fields();
    const reordered = [...previous];
    moveItemInArray(reordered, event.previousIndex, event.currentIndex);
    this.fields.set(reordered);

    this.fieldsService.reorder(reordered.map((f) => f.id)).subscribe({
      next: (fields) => {
        this.fields.set(fields);
        this.notify('Order saved.');
      },
      error: (err) => {
        this.fields.set(previous);
        this.notify(readApiError(err).message);
      },
    });
  }

  protected confirmDelete(field: AdminField): void {
    const data: ConfirmDialogData = {
      title: 'Delete STEM field',
      message: `Delete "${field.name}"? It will no longer be shown anywhere.`,
      confirmLabel: 'Delete',
      destructive: true,
    };

    this.dialog
      .open(ConfirmDialog, { data, width: '440px' })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.fieldsService.deleteField(field.id)),
      )
      .subscribe({
        next: () => {
          this.notify(`"${field.name}" deleted.`);
          this.load();
        },
        error: (err) => this.notify(readApiError(err).message),
      });
  }

  private replace(updated: AdminField): void {
    this.fields.update((list) => list.map((f) => (f.id === updated.id ? updated : f)));
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 5000 });
  }
}
