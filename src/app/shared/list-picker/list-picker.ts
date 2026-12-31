import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SearchSelect, SelectItem } from '../search-select/search-select';

/**
 * Builds a list from a drop-down: tick one or more items, press Add, and they appear in the list below
 * (FR-QA-08, FR-QA-09). A form control whose value is the ids in the list. It is invalid while items are
 * ticked but not added, so that no choice is lost.
 */
@Component({
  selector: 'app-list-picker',
  imports: [MatButtonModule, MatIconModule, ReactiveFormsModule, SearchSelect],
  template: `
    <div class="entry">
      <app-search-select
        [label]="label()"
        [options]="choices()"
        [formControl]="ticked"
        [hint]="hint()"
      />
      <button
        mat-stroked-button
        type="button"
        class="add"
        [disabled]="disabled() || tickedCount() === 0"
        (click)="add()"
      >
        Add
      </button>
    </div>
    <p class="message" role="alert">{{ problem() || error() }}</p>

    @if (items().length > 0) {
      <ol [attr.aria-label]="label()">
        @for (item of items(); track item.id) {
          <li>
            <span>{{ item.name }}</span>
            <button
              mat-icon-button
              type="button"
              [disabled]="disabled()"
              [attr.aria-label]="'Remove ' + item.name"
              (click)="remove(item.id)"
            >
              <mat-icon>close</mat-icon>
            </button>
          </li>
        }
      </ol>
    }
  `,
  styleUrl: '../text-list-input/text-list-input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ListPicker), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => ListPicker), multi: true },
  ],
})
export class ListPicker implements ControlValueAccessor, Validator {
  readonly label = input.required<string>();
  readonly options = input.required<SelectItem[]>();
  /** The most items that can be added. A list that is already longer is kept. */
  readonly max = input.required<number>();
  /** An error to show below the box, for example when the list is still empty. */
  readonly error = input('');

  protected readonly ticked = new FormControl<number[]>([], { nonNullable: true });
  protected readonly tickedCount = signal(0);
  protected readonly problem = signal('');
  protected readonly disabled = signal(false);
  private readonly ids = signal<number[]>([]);

  protected readonly items = computed(() => {
    const names = new Map(this.options().map((item) => [item.id, item.name]));
    return this.ids().map((id) => ({ id, name: names.get(id) ?? 'No longer in the list' }));
  });
  /** What is already in the list below cannot be chosen again. */
  protected readonly choices = computed(() => {
    const chosen = new Set(this.ids());
    return this.options().filter((item) => !chosen.has(item.id));
  });
  protected readonly hint = computed(() => {
    const count = this.ids().length;
    return count > this.max()
      ? `${count} added. The limit is ${this.max()}, so you can remove some but not add any.`
      : `${count} of ${this.max()} added.`;
  });

  private onChange: (value: number[]) => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  constructor() {
    this.ticked.valueChanges.pipe(takeUntilDestroyed()).subscribe((ids) => {
      this.tickedCount.set(ids.length);
      this.problem.set('');
      this.onValidatorChange();
    });
  }

  protected add(): void {
    const ids = this.ticked.value;
    const room = Math.max(0, this.max() - this.ids().length);
    if (ids.length > room) {
      this.problem.set(
        room === 0
          ? `The list is full. Remove one to add another.`
          : `You ticked ${ids.length}, but there is room for ${room} more.`,
      );
      return;
    }
    this.change([...this.ids(), ...ids]);
    this.ticked.setValue([]);
  }

  protected remove(id: number): void {
    this.problem.set('');
    this.change(this.ids().filter((other) => other !== id));
  }

  private change(ids: number[]): void {
    this.ids.set(ids);
    this.onChange(ids);
  }

  validate(): ValidationErrors | null {
    return this.ticked.value.length > 0
      ? { message: 'Press Add to add what you ticked, or untick it.' }
      : null;
  }

  writeValue(value: number[] | null): void {
    this.ids.set(value ?? []);
    this.ticked.setValue([], { emitEvent: false });
    this.tickedCount.set(0);
    this.problem.set('');
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  /** Nothing to do: the form shows this control's errors when the admin tries to continue. */
  registerOnTouched(): void {}

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    if (disabled) {
      this.ticked.disable({ emitEvent: false });
    } else {
      this.ticked.enable({ emitEvent: false });
    }
  }
}
