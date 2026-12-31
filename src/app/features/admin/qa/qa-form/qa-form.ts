import { moveItemInArray } from '@angular/cdk/drag-drop';
import { StepperSelectionEvent } from '@angular/cdk/stepper';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router, RouterLink } from '@angular/router';
import { Observable, filter, forkJoin, map, of } from 'rxjs';
import {
  QaDetail,
  QaOptions,
  QaQuestion,
  QaVideo,
  QuizTypeName,
  SaveSpecialization,
} from '../../../../core/qa/qa.models';
import { QaService } from '../../../../core/qa/qa.service';
import { readApiError } from '../../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../../shared/confirm-dialog/confirm-dialog';
import { CanLeave } from '../../../../shared/leave-guard';
import { fileSize } from '../../../../shared/file-size';
import { ListPicker } from '../../../../shared/list-picker/list-picker';
import { shortRand } from '../../../../shared/rand';
import { SearchSelect } from '../../../../shared/search-select/search-select';
import { ruleMessage, textOrNull, textRule } from '../../../../shared/text-rule';
import { ItemList, ListItem } from '../item-list/item-list';
import { QuestionDialog, QuestionDialogData } from '../question-dialog/question-dialog';
import { VideoDialog, VideoDialogData } from '../video-dialog/video-dialog';

const QUIZ_TYPES: { value: QuizTypeName; label: string; description: string }[] = [
  {
    value: 'basic',
    label: 'Basic',
    description:
      'For learners who have never studied the field. Each question first explains an idea.',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    description: 'A taste of what comes later in the course, also explained first.',
  },
  {
    value: 'specific',
    label: 'Specific',
    description:
      'Questions on one language or tool. Each language or tool has its own quiz and score.',
  },
];

/**
 * Create or edit a specialization in three stages: Introduction, Quiz and Videos (FR-QA-02 to 15).
 * Nothing is saved until the admin submits; then all stages are saved together.
 */
@Component({
  selector: 'app-qa-form',
  imports: [
    ItemList,
    ListPicker,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatStepperModule,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    SearchSelect,
  ],
  templateUrl: './qa-form.html',
  styleUrl: './qa-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:beforeunload)': 'warnBeforeUnload($event)',
    '(window:focus)': 'refreshOptions()',
  },
})
export class QaForm implements CanLeave {
  private readonly qaService = inject(QaService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(FormBuilder);

  /** From the :id route parameter. Missing for a new specialization. */
  readonly id = input<string>();

  private readonly stepper = viewChild(MatStepper);

  protected readonly options = signal<QaOptions | null>(null);
  /** The specialization as it was loaded; null for a new one. */
  protected readonly existing = signal<QaDetail | null>(null);
  protected readonly loadError = signal('');
  protected readonly saving = signal(false);
  /** Problems found by the API, or by the check of the Introduction. */
  protected readonly problems = signal<string[]>([]);
  /** The admin tried to continue, so the lists show their errors too. */
  protected readonly checked = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      fieldId: ['', chosen],
      name: ['', textRule('a name', { min: 2, max: 150 })],
      cardIntro: ['', textRule('a short introduction', { min: 20, max: 300 })],
      overview: ['', textRule('an overview', { min: 50, max: 8000 })],
      tertiaryStudy: ['', textRule('what is studied', { min: 50, max: 8000 })],
      dayToDayWork: ['', textRule('the day-to-day work', { min: 50, max: 8000 })],
      businessOpportunities: ['', textRule('the business opportunities', { min: 50, max: 8000 })],
      practitionerTitle: ['', textRule('a job title', { max: 100, required: false })],
      practitionerTitlePlural: ['', textRule('a job title', { max: 100, required: false })],
      requiredSubjects: [[] as number[]],
      recommendedSubjects: [[] as number[]],
      subjectsNote: ['', textRule('a note', { max: 500, required: false })],
      institutions: [[] as number[], listRule('at least one institution')],
      tools: [[] as number[], listRule('at least one tool')],
      toolsSummary: ['', textRule('a text', { max: 8000, required: false })],
      toolsDetail: ['', textRule('a text', { max: 8000, required: false })],
      companies: [[] as number[]],
      careers: [[] as number[], listRule('at least one career path')],
      salaryMinAnnual: [null as number | null, wholeNumber(0, 2_147_483_647)],
      salaryMaxAnnual: [null as number | null, wholeNumber(0, 2_147_483_647)],
      salaryUpdatedYear: [null as number | null, wholeNumber(2000, 2100)],
      salarySource: ['', textRule('a source', { max: 200, required: false })],
    },
    { validators: [subjectsRule, salaryRule] },
  );
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly questions = signal<QaQuestion[]>([]);
  protected readonly videos = signal<QaVideo[]>([]);
  private readonly listsChanged = signal(false);
  private saved = false;

  // ---------- Stage 1 ----------

  protected readonly requiredSubjects = computed(() => this.formValue().requiredSubjects ?? []);
  protected readonly recommendedSubjects = computed(
    () => this.formValue().recommendedSubjects ?? [],
  );
  /** FR-QA-06: only the careers of the chosen STEM field. */
  protected readonly careerChoices = computed(() => {
    const fieldId = this.formValue().fieldId;
    return (this.options()?.careers ?? []).filter((career) => career.fieldId === fieldId);
  });
  /** The STEM field that the chosen careers belong to, and the choice made for the other fields. */
  private careersField = '';
  private readonly careersOfOtherFields = new Map<string, number[]>();
  protected readonly salaryPreview = computed(() => {
    const { salaryMinAnnual: min, salaryMaxAnnual: max } = this.formValue();
    if (min == null || max == null || min > max) {
      return '';
    }
    return min === max ? shortRand(min) : `${shortRand(min)} to ${shortRand(max)}`;
  });

  // ---------- Stage 2 ----------

  protected readonly quizType = signal<QuizTypeName>('basic');
  /** FR-FLD-04: users can open the specialization only when it has a Basic question. */
  protected readonly hasBasic = computed(() =>
    this.questions().some((q) => q.quizType === 'basic'),
  );
  protected readonly quizTypes = computed(() =>
    QUIZ_TYPES.map((t) => ({
      ...t,
      count: this.questions().filter((q) => q.quizType === t.value).length,
    })),
  );
  protected readonly quizDescription = computed(
    () => QUIZ_TYPES.find((t) => t.value === this.quizType())!.description,
  );
  /** The questions of the chosen type: one group, or one per topic for Specific. */
  protected readonly groups = computed(() => {
    const groups = new Map<string, QaQuestion[]>();
    for (const question of this.questions().filter((q) => q.quizType === this.quizType())) {
      const topic = question.topic ?? '';
      groups.set(topic, [...(groups.get(topic) ?? []), question]);
    }
    return [...groups].map(([topic, questions]) => ({
      topic,
      questions,
      items: questions.map((q): ListItem => ({
        title: q.text,
        detail: `Answer: ${q.options.find((o) => o.isCorrect)?.text ?? ''}`,
      })),
    }));
  });

  // ---------- Stage 3 ----------

  protected readonly videoItems = computed(() =>
    this.videos().map((v): ListItem => ({
      title: v.title,
      detail: [
        v.speakerName,
        v.speakerJobTitle,
        v.url ?? `uploaded file (${fileSize(v.sizeBytes ?? 0)})`,
      ]
        .filter((text) => text)
        .join(', '),
    })),
  );

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
    this.form.controls.fieldId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((fieldId) => this.switchCareers(fieldId));
  }

  protected load(id = this.id()): void {
    this.loadError.set('');
    this.options.set(null);
    forkJoin({
      options: this.qaService.getOptions(),
      existing: id ? this.qaService.get(id) : of(null),
    }).subscribe({
      next: ({ options, existing }) => {
        if (existing) {
          this.fill(existing);
        }
        this.options.set(options);
      },
      error: (err: unknown) =>
        this.loadError.set(readApiError(err, 'We could not load the form.').message),
    });
  }

  /** The admin opened the page of one of the lists in a new tab, to add something that was missing. */
  protected readonly listOpened = signal(false);

  /** Back in this tab: what was added there can now be chosen. */
  protected refreshOptions(): void {
    if (this.listOpened()) {
      this.listOpened.set(false);
      this.qaService.getOptions().subscribe({
        next: (options) => this.options.set(options),
        error: () => this.listOpened.set(true), // try again the next time
      });
    }
  }

  /**
   * Careers of another STEM field cannot stay. They come back when the admin goes back to that field, so
   * that a wrong click does not lose them.
   */
  private switchCareers(fieldId: string): void {
    if (fieldId === this.careersField) {
      return;
    }
    const careers = this.form.controls.careers;
    this.careersOfOtherFields.set(this.careersField, careers.value);
    this.careersField = fieldId;
    careers.setValue(this.careersOfOtherFields.get(fieldId) ?? []);
  }

  private fill(spec: QaDetail): void {
    const subjects = (isRequired: boolean) =>
      spec.subjects.filter((s) => s.isRequired === isRequired).map((s) => s.subjectId);
    this.existing.set(spec);
    this.careersField = spec.fieldId;
    this.careersOfOtherFields.clear();
    this.form.reset({
      fieldId: spec.fieldId,
      name: spec.name,
      cardIntro: spec.cardIntro,
      overview: spec.overview ?? '',
      tertiaryStudy: spec.tertiaryStudy ?? '',
      dayToDayWork: spec.dayToDayWork ?? '',
      businessOpportunities: spec.businessOpportunities ?? '',
      practitionerTitle: spec.practitionerTitle ?? '',
      practitionerTitlePlural: spec.practitionerTitlePlural ?? '',
      requiredSubjects: subjects(true),
      recommendedSubjects: subjects(false),
      subjectsNote: spec.subjectsNote ?? '',
      institutions: spec.institutions,
      tools: spec.tools,
      toolsSummary: spec.toolsSummary ?? '',
      toolsDetail: spec.toolsDetail ?? '',
      companies: spec.companies,
      careers: spec.careers,
      salaryMinAnnual: spec.salaryMinAnnual,
      salaryMaxAnnual: spec.salaryMaxAnnual,
      salaryUpdatedYear: spec.salaryUpdatedYear,
      salarySource: spec.salarySource ?? '',
    });
    this.questions.set(spec.questions);
    this.videos.set(spec.videos);
    this.listsChanged.set(false);
  }

  hasUnsavedChanges(): boolean {
    return !this.saved && (this.form.dirty || this.listsChanged());
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges()) {
      return true;
    }
    const data: ConfirmDialogData = {
      title: 'Leave without saving?',
      message: 'Your changes have not been saved and will be lost.',
      confirmLabel: 'Leave',
      destructive: true,
    };
    return this.dialog
      .open(ConfirmDialog, { data, maxWidth: 420 })
      .afterClosed()
      .pipe(map((confirmed) => confirmed === true));
  }

  protected warnBeforeUnload(event: Event): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
    }
  }

  /** The message for one stage 1 field. */
  protected message(name: keyof typeof this.form.controls): string {
    return ruleMessage(this.form.controls[name]);
  }

  /** The lists show their message only after the admin tried to continue. */
  protected listMessage(name: 'institutions' | 'tools' | 'companies' | 'careers'): string {
    return this.checked() ? this.message(name) : '';
  }

  // ---------- Moving between stages ----------

  /** FR-QA-10: stage 2 opens only when stage 1 is valid. */
  protected finishIntroduction(): void {
    if (this.checkIntroduction()) {
      this.problems.set([]);
      this.stepper()?.next();
    }
  }

  protected onStep(event: StepperSelectionEvent): void {
    this.problems.set([]);
    if (event.previouslySelectedIndex !== event.selectedIndex) {
      // The next stage starts at its top, also after a long stage.
      setTimeout(() => this.host.nativeElement.scrollIntoView?.({ block: 'start' }));
    }
  }

  private checkIntroduction(): boolean {
    this.checked.set(true);
    if (this.form.valid) {
      return true;
    }
    this.form.markAllAsTouched();
    this.problems.set(['Some fields on the Introduction stage still need your attention.']);
    this.goToIntroduction();
    setTimeout(() =>
      this.host.nativeElement
        .querySelector('.introduction .ng-invalid:not(form), .introduction .subjects-error')
        ?.scrollIntoView?.({ block: 'center' }),
    );
    return false;
  }

  private goToIntroduction(): void {
    const stepper = this.stepper();
    if (stepper) {
      stepper.selectedIndex = 0;
    }
  }

  // ---------- Questions ----------

  protected openQuestion(question: QaQuestion | null): void {
    const data: QuestionDialogData = {
      quizType: this.quizType(),
      question,
      topics: [
        ...new Set(
          this.questions()
            .map((q) => q.topic)
            .filter((t) => t !== null),
        ),
      ],
    };
    this.dialog
      .open<QuestionDialog, QuestionDialogData, QaQuestion>(QuestionDialog, {
        data,
        width: '760px',
        maxWidth: '95vw',
        disableClose: true, // a click outside must not lose what was typed
      })
      .afterClosed()
      .pipe(filter((result) => result !== undefined))
      .subscribe((result) =>
        this.changeQuestions((all) =>
          question ? all.map((q) => (q === question ? result : q)) : [...all, result],
        ),
      );
  }

  protected removeQuestion(question: QaQuestion): void {
    this.confirmRemove('question', question.text, () =>
      this.changeQuestions((all) => all.filter((q) => q !== question)),
    );
  }

  /** Moves a question within its own quiz. The other questions keep their places. */
  protected moveQuestion(group: QaQuestion[], move: { from: number; to: number }): void {
    const reordered = [...group];
    moveItemInArray(reordered, move.from, move.to);
    const members = new Set(group);
    this.changeQuestions((all) => {
      let next = 0;
      return all.map((q) => (members.has(q) ? reordered[next++] : q));
    });
  }

  private changeQuestions(change: (all: QaQuestion[]) => QaQuestion[]): void {
    this.questions.update(change);
    this.listsChanged.set(true);
  }

  // ---------- Videos ----------

  protected openVideo(index: number | null): void {
    const data: VideoDialogData = {
      video: index === null ? null : this.videos()[index],
      maxVideoBytes: this.options()!.maxVideoBytes,
    };
    this.dialog
      .open<VideoDialog, VideoDialogData, QaVideo>(VideoDialog, {
        data,
        width: '600px',
        maxWidth: '95vw',
        disableClose: true,
      })
      .afterClosed()
      .pipe(filter((result) => result !== undefined))
      .subscribe((result) =>
        this.changeVideos((all) =>
          index === null ? [...all, result] : all.map((v, i) => (i === index ? result : v)),
        ),
      );
  }

  protected removeVideo(index: number): void {
    this.confirmRemove('video', this.videos()[index].title, () =>
      this.changeVideos((all) => all.filter((_, i) => i !== index)),
    );
  }

  protected moveVideo(move: { from: number; to: number }): void {
    this.changeVideos((all) => {
      const reordered = [...all];
      moveItemInArray(reordered, move.from, move.to);
      return reordered;
    });
  }

  private changeVideos(change: (all: QaVideo[]) => QaVideo[]): void {
    this.videos.update(change);
    this.listsChanged.set(true);
  }

  private confirmRemove(what: string, title: string, remove: () => void): void {
    const data: ConfirmDialogData = {
      title: `Remove this ${what}?`,
      message: title,
      confirmLabel: 'Remove',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialog, { data, maxWidth: 440 })
      .afterClosed()
      .pipe(filter((confirmed) => confirmed === true))
      .subscribe(remove);
  }

  // ---------- Submit (FR-QA-14) ----------

  protected submit(): void {
    if (this.saving() || !this.checkIntroduction()) {
      return;
    }

    this.saving.set(true);
    this.problems.set([]);
    const request = this.toRequest();
    const existing = this.existing();
    const save$ = existing
      ? this.qaService.update(existing.id, { ...request, rowVersion: existing.rowVersion })
      : this.qaService.create(request);

    save$.subscribe({
      next: (spec) => {
        this.saved = true;
        this.snackBar.open(this.savedMessage(spec.name, !existing), 'Close', { duration: 5000 });
        this.router.navigateByUrl('/admin/specializations');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.showApiProblems(err, request);
      },
    });
  }

  private savedMessage(name: string, isNew: boolean): string {
    if (!this.hasBasic()) {
      return `"${name}" is saved. Users see "Coming soon" until it has a Basic question.`;
    }
    return isNew ? `"${name}" is published.` : `"${name}" saved.`;
  }

  private toRequest(): SaveSpecialization {
    const value = this.form.getRawValue();
    return {
      fieldId: value.fieldId,
      name: value.name.trim(),
      cardIntro: value.cardIntro.trim(),
      overview: value.overview.trim(),
      tertiaryStudy: value.tertiaryStudy.trim(),
      dayToDayWork: value.dayToDayWork.trim(),
      businessOpportunities: value.businessOpportunities.trim(),
      practitionerTitle: textOrNull(value.practitionerTitle),
      practitionerTitlePlural: textOrNull(value.practitionerTitlePlural),
      subjects: [
        ...value.requiredSubjects.map((subjectId) => ({ subjectId, isRequired: true })),
        ...value.recommendedSubjects.map((subjectId) => ({ subjectId, isRequired: false })),
      ],
      subjectsNote: textOrNull(value.subjectsNote),
      institutions: value.institutions,
      tools: value.tools,
      toolsSummary: textOrNull(value.toolsSummary),
      toolsDetail: textOrNull(value.toolsDetail),
      companies: value.companies,
      careers: value.careers,
      salaryMinAnnual: value.salaryMinAnnual,
      salaryMaxAnnual: value.salaryMaxAnnual,
      salaryUpdatedYear: value.salaryUpdatedYear,
      salarySource: textOrNull(value.salarySource),
      questions: this.questions(),
      videos: this.videos(),
    };
  }

  /** Says which question or video a message is about; the API only gives its position. */
  private showApiProblems(err: unknown, request: SaveSpecialization): void {
    const { message, fieldErrors } = readApiError(err);
    const entries = Object.entries(fieldErrors);
    this.problems.set(
      entries.length === 0
        ? [message]
        : entries.flatMap(([key, messages]) => {
            const [, list, index] = /^(questions|videos)\[(\d+)\]/.exec(key) ?? [];
            const about =
              list === 'questions'
                ? `"${request.questions[+index]?.text}": `
                : list === 'videos'
                  ? `"${request.videos[+index]?.title}": `
                  : '';
            return messages.map((text) => about + text);
          }),
    );
    if (entries.some(([key]) => key in this.form.controls || key === 'subjects')) {
      this.goToIntroduction();
    }
    setTimeout(() => this.host.nativeElement.scrollIntoView?.({ block: 'start' }));
  }
}

function chosen({ value }: AbstractControl<string>): ValidationErrors | null {
  return value ? null : { message: 'Choose a STEM field.' };
}

function listRule(what: string): ValidatorFn {
  return (control) => (control.value.length > 0 ? null : { message: `Choose ${what}.` });
}

function wholeNumber(min: number, max: number): ValidatorFn {
  return ({ value }) =>
    value === null || (Number.isInteger(value) && value >= min && value <= max)
      ? null
      : {
          message:
            min === 0
              ? 'Enter a whole amount in rand.'
              : `Enter a year, for example ${new Date().getFullYear()}.`,
        };
}

/** FR-QA-07: at least one subject, required or recommended. */
function subjectsRule(form: AbstractControl): ValidationErrors | null {
  const { requiredSubjects, recommendedSubjects } = form.value;
  return requiredSubjects?.length || recommendedSubjects?.length ? null : { subjects: true };
}

/** BR-14, and a range needs both ends. */
function salaryRule(form: AbstractControl): ValidationErrors | null {
  const {
    salaryMinAnnual: min,
    salaryMaxAnnual: max,
    salaryUpdatedYear: year,
    salarySource: source,
  } = form.value;
  if (min === null && max === null) {
    return year === null && !source?.trim()
      ? null
      : { salary: 'Enter the salaries too, or clear the year and the source.' };
  }
  if (min === null || max === null) {
    return { salary: 'Enter both the lowest and the highest salary.' };
  }
  return min > max ? { salary: 'The lowest salary cannot be more than the highest.' } : null;
}
