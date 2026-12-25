import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { QaQuestion, QuizTypeName } from '../../../../core/qa/qa.models';
import { ruleMessage, textOrNull, textRule } from '../../../../shared/text-rule';

export interface QuestionDialogData {
  quizType: QuizTypeName;
  /** null adds a new question. */
  question: QaQuestion | null;
  /** Languages and tools that already have questions. */
  topics: string[];
}

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

/** Add or edit one quiz question (FR-QA-11). Closes with the question; it is saved with the form. */
@Component({
  selector: 'app-question-dialog',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
  ],
  templateUrl: './question-dialog.html',
  styleUrl: './question-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionDialog {
  private readonly dialogRef = inject(MatDialogRef<QuestionDialog, QaQuestion>);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly data = inject<QuestionDialogData>(MAT_DIALOG_DATA);

  private readonly question = this.data.question;
  protected readonly isSpecific = this.data.quizType === 'specific';
  protected readonly title = `${this.question ? 'Edit' : 'Add'} ${
    { basic: 'Basic', advanced: 'Advanced', specific: 'Specific' }[this.data.quizType]
  } question`;
  protected readonly minOptions = MIN_OPTIONS;
  protected readonly maxOptions = MAX_OPTIONS;

  protected readonly form = this.fb.group({
    topic: [
      this.question?.topic ?? '',
      this.isSpecific ? textRule('the language or tool', { max: 50 }) : [],
    ],
    statement: [
      this.question?.statement ?? '',
      textRule('a statement that explains the idea', {
        min: 50,
        max: 2000,
        required: !this.isSpecific,
      }),
    ],
    codeSnippet: [
      this.question?.codeSnippet ?? '',
      textRule('the code', { max: 2000, required: false }),
    ],
    text: [this.question?.text ?? '', textRule('the question', { min: 10, max: 500 })],
    options: this.fb.array(
      (this.question?.options.map((o) => o.text) ?? ['', '', '', '']).map((text) =>
        this.optionControl(text),
      ),
      differentOptions,
    ),
    explanation: [
      this.question?.explanation ?? '',
      textRule('an explanation', { max: 1000, required: false }),
    ],
  });

  /** Position of the correct option. */
  protected readonly correct = signal<number | null>(
    this.question ? this.question.options.findIndex((o) => o.isCorrect) : null,
  );
  protected readonly submitted = signal(false);

  private readonly topicText = toSignal(this.form.controls.topic.valueChanges, {
    initialValue: this.form.controls.topic.value,
  });
  protected readonly topicChoices = computed(() => {
    const typed = this.topicText().trim().toLowerCase();
    return this.data.topics.filter((topic) => topic.toLowerCase().includes(typed));
  });

  protected readonly message = ruleMessage;

  protected get options(): FormArray<FormControl<string>> {
    return this.form.controls.options;
  }

  protected addOption(): void {
    this.options.push(this.optionControl(''));
  }

  protected removeOption(index: number): void {
    this.options.removeAt(index);
    this.correct.update((correct) => {
      if (correct === null || correct === index) {
        return null;
      }
      return correct > index ? correct - 1 : correct;
    });
  }

  protected save(): void {
    this.submitted.set(true);
    const correct = this.correct();
    if (this.form.invalid || correct === null) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.dialogRef.close({
      id: this.question?.id ?? null,
      quizType: this.data.quizType,
      topic: this.isSpecific ? this.knownTopic(value.topic.trim()) : null,
      statement: textOrNull(value.statement),
      // Spaces at the start of the first line belong to the code.
      codeSnippet: value.codeSnippet.trim() ? value.codeSnippet.trimEnd() : null,
      text: value.text.trim(),
      explanation: textOrNull(value.explanation),
      options: value.options.map((text, index) => ({
        text: text.trim(),
        isCorrect: index === correct,
      })),
    });
  }

  /** "css" joins the existing topic "CSS". */
  private knownTopic(name: string): string {
    return this.data.topics.find((topic) => topic.toLowerCase() === name.toLowerCase()) ?? name;
  }

  private optionControl(text: string): FormControl<string> {
    return this.fb.control(text, textRule('this option, or remove it', { max: 200 }));
  }
}

function differentOptions(array: AbstractControl): ValidationErrors | null {
  const texts = (array.value as string[]).map((text) => text.trim()).filter((text) => text);
  return new Set(texts).size === texts.length ? null : { message: 'Two options are the same.' };
}
