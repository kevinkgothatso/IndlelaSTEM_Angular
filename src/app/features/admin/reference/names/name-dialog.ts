import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { NamedItem } from '../../../../core/reference/reference.models';
import { ReferenceService } from '../../../../core/reference/reference.service';
import { readApiError } from '../../../../shared/api-errors';
import { ruleMessage, textRule } from '../../../../shared/text-rule';
import { NameListPage } from './name-lists';

export interface NameDialogData {
  /** null to add one. */
  existing: NamedItem | null;
  list: NameListPage;
}

/** Create or edit one name on a list (FR-REF-05 to 10). Closes with the saved item. */
@Component({
  selector: 'app-name-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ existing ? 'Edit' : 'Add' }} {{ list.noun }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <mat-dialog-content class="dialog-content">
        @if (error(); as message) {
          <p class="dialog-error" role="alert">{{ message }}</p>
        }
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input
            matInput
            formControlName="name"
            [maxlength]="list.maxLength"
            autocomplete="off"
            cdkFocusInitial
          />
          @if (existing && existing.specializationCount > 0) {
            <mat-hint>A new name also shows on the specializations that use it.</mat-hint>
          }
          <mat-error>{{ ruleMessage(form.controls.name) }}</mat-error>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving...' : 'Save' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NameDialog {
  private readonly reference = inject(ReferenceService);
  private readonly dialogRef = inject(MatDialogRef<NameDialog, NamedItem>);
  private readonly data = inject<NameDialogData>(MAT_DIALOG_DATA);
  protected readonly existing = this.data.existing;
  protected readonly list = this.data.list;
  protected readonly ruleMessage = ruleMessage;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.existing?.name ?? '', textRule('a name', { min: 2, max: this.list.maxLength })],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    const name = this.form.getRawValue().name.trim();
    const save$ = this.existing
      ? this.reference.updateName(this.list.type, this.existing.id, {
          name,
          rowVersion: this.existing.rowVersion,
        })
      : this.reference.createName(this.list.type, { name });

    save$.subscribe({
      next: (saved) => this.dialogRef.close(saved),
      error: (err: unknown) => {
        this.saving.set(false);
        const { message, fieldErrors } = readApiError(err);
        if (fieldErrors['name']) {
          this.form.controls.name.setErrors({ message: fieldErrors['name'].join(' ') });
          this.form.controls.name.markAsTouched();
        } else {
          this.error.set(message);
        }
      },
    });
  }
}
