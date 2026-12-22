import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable } from 'rxjs';
import {
  AdminField,
  FIELD_NAME_MAX,
  FIELD_NAME_MIN,
  FIELD_SHORT_DESCRIPTION_MAX,
  FIELD_TEXT_MAX,
  SaveFieldRequest,
} from '../../../core/fields/fields.models';
import { FieldsService } from '../../../core/fields/fields.service';
import { readApiError } from '../../../shared/api-errors';

/** Create or edit a STEM field (FR-FLD-08). Closes with the saved field. */
@Component({
  selector: 'app-field-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './field-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldDialog {
  private readonly fieldsService = inject(FieldsService);
  private readonly dialogRef = inject(MatDialogRef<FieldDialog, AdminField>);
  protected readonly existing = inject<AdminField | null>(MAT_DIALOG_DATA);

  protected readonly nameMax = FIELD_NAME_MAX;
  protected readonly textMax = FIELD_TEXT_MAX;
  protected readonly shortMax = FIELD_SHORT_DESCRIPTION_MAX;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [
      this.existing?.name ?? '',
      [Validators.required, Validators.minLength(FIELD_NAME_MIN), Validators.maxLength(FIELD_NAME_MAX)],
    ],
    shortDescription: [
      this.existing?.shortDescription ?? '',
      [Validators.required, Validators.maxLength(FIELD_SHORT_DESCRIPTION_MAX)],
    ],
    description: [
      this.existing?.description ?? '',
      [Validators.required, Validators.maxLength(FIELD_TEXT_MAX)],
    ],
    professionDescription: [
      this.existing?.professionDescription ?? '',
      [Validators.required, Validators.maxLength(FIELD_TEXT_MAX)],
    ],
    isVisible: [this.existing?.isVisible ?? true],
  });

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    const request: SaveFieldRequest = {
      name: value.name.trim(),
      shortDescription: value.shortDescription.trim(),
      description: value.description.trim(),
      professionDescription: value.professionDescription.trim(),
      isVisible: value.isVisible,
    };

    const save$: Observable<AdminField> = this.existing
      ? this.fieldsService.updateField(this.existing.id, { ...request, rowVersion: this.existing.rowVersion })
      : this.fieldsService.createField(request);

    save$.subscribe({
      next: (field) => this.dialogRef.close(field),
      error: (err) => {
        this.saving.set(false);
        const { message, fieldErrors } = readApiError(err);
        this.error.set(message);
        for (const [key, messages] of Object.entries(fieldErrors)) {
          const control = this.form.get(key);
          control?.setErrors({ server: messages.join(' ') });
          control?.markAsTouched();
        }
      },
    });
  }
}
