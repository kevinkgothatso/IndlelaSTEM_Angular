import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

/**
 * Builds a list one text at a time: type a text, press Enter, and it appears in the list below, ready
 * for the next one (FR-QA-08, FR-QA-09). A form control whose value is string[]. It is invalid while
 * there is text in the box that has not been added, so that nothing typed is lost.
 */
@Component({
  selector: 'app-text-list-input',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <div class="entry">
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ label() }}</mat-label>
        <input
          #box
          matInput
          autocomplete="off"
          enterkeyhint="enter"
          [placeholder]="placeholder()"
          [attr.maxlength]="maxLength()"
          [value]="text()"
          [disabled]="disabled() || full()"
          (input)="onType($any($event.target).value)"
          (keydown.enter)="add(box); $event.preventDefault()"
          (blur)="onTouched()"
        />
        <mat-hint>{{ hint() }}</mat-hint>
      </mat-form-field>
      <button
        mat-stroked-button
        type="button"
        class="add"
        [disabled]="disabled() || full() || !text().trim()"
        (click)="add(box)"
      >
        Add
      </button>
    </div>
    <p class="message" role="alert">{{ problem() || error() }}</p>

    @if (items().length > 0) {
      <ol
        cdkDropList
        [cdkDropListDisabled]="!sortable() || disabled()"
        [attr.aria-label]="label()"
        (cdkDropListDropped)="drop($event)"
      >
        @for (item of items(); track item) {
          <li cdkDrag cdkDragLockAxis="y">
            @if (sortable()) {
              <button
                mat-icon-button
                type="button"
                class="handle"
                cdkDragHandle
                [disabled]="disabled()"
                [attr.aria-label]="'Move ' + item + '. Drag, or use the up and down arrow keys.'"
                (keydown.arrowUp)="step($index, -1, $event)"
                (keydown.arrowDown)="step($index, 1, $event)"
              >
                <mat-icon>drag_indicator</mat-icon>
              </button>
            }
            <span>{{ item }}</span>
            <button
              mat-icon-button
              type="button"
              [disabled]="disabled()"
              [attr.aria-label]="'Remove ' + item"
              (click)="remove(item)"
            >
              <mat-icon>close</mat-icon>
            </button>
          </li>
        }
      </ol>
    }
  `,
  styleUrl: './text-list-input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TextListInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => TextListInput), multi: true },
  ],
})
export class TextListInput implements ControlValueAccessor, Validator {
  readonly label = input.required<string>();
  readonly placeholder = input('');
  /** The most entries that can be added. A list that is already longer is kept. */
  readonly max = input.required<number>();
  /** The most characters in one entry. */
  readonly maxLength = input.required<number>();
  /** The order matters, so entries can be moved by dragging or with the arrow keys on their handle. */
  readonly sortable = input(false);
  /** An error to show below the box, for example when the list is still empty. */
  readonly error = input('');

  protected readonly items = signal<string[]>([]);
  protected readonly text = signal('');
  protected readonly problem = signal('');
  protected readonly disabled = signal(false);

  protected readonly full = computed(() => this.items().length >= this.max());
  protected readonly hint = computed(() => {
    const count = this.items().length;
    if (count > this.max()) {
      return `${count} entries. The limit is ${this.max()}, so you can remove entries but not add any.`;
    }
    return count === this.max()
      ? `${count} of ${count}. Remove one to add another.`
      : `Press Enter after each one. ${count} of ${this.max()}.`;
  });

  private onChange: (value: string[]) => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected onType(text: string): void {
    this.text.set(text);
    this.problem.set('');
    this.onValidatorChange();
  }

  protected add(box: HTMLInputElement): void {
    const entry = this.text().trim().replace(/\s+/g, ' ');
    if (!entry || this.full()) {
      return;
    }
    if (entry.length < 2) {
      this.problem.set('Use at least 2 characters.');
      return;
    }
    if (this.items().some((item) => item.toLowerCase() === entry.toLowerCase())) {
      this.problem.set(`"${entry}" is already in the list.`);
      return;
    }
    this.text.set('');
    box.value = ''; // also when Enter follows so fast that the page has not been updated in between
    this.problem.set('');
    this.change([...this.items(), entry]);
  }

  protected remove(entry: string): void {
    this.change(this.items().filter((item) => item !== entry));
  }

  protected drop({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    this.move(previousIndex, currentIndex);
  }

  protected step(index: number, by: number, event: Event): void {
    event.preventDefault();
    const handle = event.currentTarget as HTMLElement;
    this.move(index, index + by);
    // Moving the row in the page takes the focus away.
    setTimeout(() => handle.focus());
  }

  private move(from: number, to: number): void {
    if (from === to || to < 0 || to >= this.items().length) {
      return;
    }
    const items = [...this.items()];
    moveItemInArray(items, from, to);
    this.change(items);
  }

  private change(items: string[]): void {
    this.items.set(items);
    this.onChange(items);
  }

  validate(): ValidationErrors | null {
    return this.text().trim()
      ? { message: 'Press Enter to add what you typed, or clear the box.' }
      : null;
  }

  writeValue(value: string[] | null): void {
    this.items.set(value ?? []);
    this.text.set('');
    this.problem.set('');
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }
}
