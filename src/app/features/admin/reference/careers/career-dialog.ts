import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CAREER_DESCRIPTION_MAX,
  CAREER_POSITIONS_MAX,
  CareerDetail,
  SaveCareer,
} from '../../../../core/reference/reference.models';
import { ReferenceService } from '../../../../core/reference/reference.service';
import { readApiError } from '../../../../shared/api-errors';
import { TextListInput } from '../../../../shared/text-list-input/text-list-input';
import { ruleMessage, textRule } from '../../../../shared/text-rule';

export interface CareerDialogData {
  /** null to add one. */
  existing: CareerDetail | null;
  fields: { id: string; name: string }[];
  /** The STEM field to start a new career path in, from the filter of the list. */
  fieldId: string | null;
}

/** Create or edit a career path with its positions (FR-REF-01). Closes with the saved career path. */
@Component({
  selector: 'app-career-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    TextListInput,
  ],
  templateUrl: './career-dialog.html',
  styles: `
    h3 {
      margin: 0 0 4px;
      font: 600 1rem var(--font-body);
      color: var(--color-primary);
    }

    .hint {
      margin: 0 0 12px;
      color: var(--color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerDialog {
  private readonly reference = inject(ReferenceService);
  private readonly dialogRef = inject(MatDialogRef<CareerDialog, CareerDetail>);
  protected readonly data = inject<CareerDialogData>(MAT_DIALOG_DATA);
  protected readonly ruleMessage = ruleMessage;
  protected readonly descriptionMax = CAREER_DESCRIPTION_MAX;
  protected readonly positionsMax = CAREER_POSITIONS_MAX;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    fieldId: [this.data.existing?.fieldId ?? this.data.fieldId ?? '', chosen],
    title: [this.data.existing?.title ?? '', textRule('a title', { min: 2, max: 150 })],
    description: [
      this.data.existing?.description ?? '',
      textRule('what a person in this career does', { max: CAREER_DESCRIPTION_MAX }),
    ],
    positions: new FormControl(this.data.existing?.positions ?? [], {
      nonNullable: true,
      validators: notEmpty,
    }),
  });
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  /** The admin tried to save, so the positions show their error too. */
  protected readonly checked = signal(false);

  protected save(): void {
    this.checked.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    const request: SaveCareer = {
      ...value,
      title: value.title.trim(),
      description: value.description.trim(),
    };
    const { existing } = this.data;
    const save$ = existing
      ? this.reference.updateCareer(existing.id, { ...request, rowVersion: existing.rowVersion })
      : this.reference.createCareer(request);

    save$.subscribe({
      next: (saved) => this.dialogRef.close(saved),
      error: (err: unknown) => {
        this.saving.set(false);
        const { message, fieldErrors } = readApiError(err);
        this.error.set(message);
        for (const [key, messages] of Object.entries(fieldErrors)) {
          const control = this.form.get(key);
          control?.setErrors({ message: messages.join(' ') });
          control?.markAsTouched();
        }
      },
    });
  }
}

function chosen({ value }: AbstractControl<string>): ValidationErrors | null {
  return value ? null : { message: 'Choose a STEM field.' };
}

function notEmpty({ value }: AbstractControl<string[]>): ValidationErrors | null {
  return value.length > 0 ? null : { message: 'Enter at least one position.' };
}
