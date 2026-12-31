import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelect, MatSelectModule } from '@angular/material/select';

export interface SelectItem {
  id: number;
  name: string;
}

/** With very long lists, only this many are drawn; the search finds the others. */
const MAX_SHOWN = 100;

/**
 * A drop-down with tick boxes and a search box at the top (FR-QA-07 to 09). A form control whose value is
 * the ids that are ticked. Ticks stay when a search hides them.
 */
@Component({
  selector: 'app-search-select',
  imports: [MatFormFieldModule, MatIconModule, MatSelectModule],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>{{ label() }}</mat-label>
      <mat-select
        multiple
        [value]="value()"
        [disabled]="disabled()"
        [placeholder]="names()"
        (selectionChange)="choose($event.value)"
        (openedChange)="onOpened($event)"
      >
        <mat-select-trigger>{{ names() }}</mat-select-trigger>
        <div class="search">
          <mat-icon aria-hidden="true">search</mat-icon>
          <input
            #searchBox
            type="text"
            autocomplete="off"
            placeholder="Search"
            [attr.aria-label]="'Search: ' + label()"
            [value]="search()"
            (input)="onSearch(searchBox.value)"
            (keydown)="onKey($event)"
          />
        </div>
        @for (item of shown().items; track item.id) {
          <mat-option
            [value]="item.id"
            [disabled]="disabledIds().includes(item.id)"
            (mousedown)="$event.preventDefault()"
            >{{ item.name }}</mat-option
          >
        }
        @if (shown().items.length === 0) {
          <p class="note">{{ search().trim() ? 'No match.' : 'Nothing to choose from.' }}</p>
        } @else if (shown().more > 0) {
          <p class="note">{{ shown().more }} more. Search to find them.</p>
        }
      </mat-select>
      <mat-hint>{{ hint() }}</mat-hint>
    </mat-form-field>
  `,
  styleUrl: './search-select.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchSelect), multi: true },
  ],
})
export class SearchSelect implements ControlValueAccessor {
  readonly label = input.required<string>();
  /** In the order to show them. */
  readonly options = input.required<SelectItem[]>();
  /** Shown, but cannot be ticked. */
  readonly disabledIds = input<number[]>([]);
  readonly hint = input('');

  private readonly select = viewChild.required(MatSelect);
  private readonly searchBox = viewChild.required<ElementRef<HTMLInputElement>>('searchBox');

  private readonly injector = inject(Injector);

  protected readonly value = signal<number[]>([]);
  protected readonly search = signal('');
  protected readonly disabled = signal(false);

  protected readonly names = computed(() => {
    const ticked = new Set(this.value());
    return this.options()
      .filter((item) => ticked.has(item.id))
      .map((item) => item.name)
      .join(', ');
  });

  protected readonly shown = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = this.options().filter((item) => {
      const name = item.name.toLowerCase();
      return words.every((word) => name.includes(word));
    });
    // Without a search, everything that is ticked is there, also from the end of a long list.
    const ticked = words.length === 0 ? new Set(this.value()) : new Set<number>();
    const items = matches.filter((item, index) => index < MAX_SHOWN || ticked.has(item.id));
    return { items, more: matches.length - items.length };
  });

  private onChange: (value: number[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /** The drop-down only knows the options that are shown, so the other ticks are kept here. */
  protected choose(ticked: number[]): void {
    const shown = new Set(this.shown().items.map((item) => item.id));
    const kept = this.value().filter((id) => !shown.has(id) || ticked.includes(id));
    this.value.set([...kept, ...ticked.filter((id) => !kept.includes(id))]);
    this.onChange(this.value());
    this.focusSearch();
  }

  protected onOpened(open: boolean): void {
    if (open) {
      this.focusSearch();
    } else {
      this.search.set('');
      this.select().focus();
      this.onTouched();
    }
  }

  /** The first match is the active one, so Enter ticks it. */
  protected onSearch(text: string): void {
    this.search.set(text);
    // In a timeout, because the drop-down clears the active option just after its options change.
    afterNextRender(() => setTimeout(() => this.select()._keyManager.setFirstItemActive()), {
      injector: this.injector,
    });
  }

  /**
   * Arrows and Enter work on the options. They are passed on by hand: the panel is drawn inside the
   * drop-down, so a key that bubbles is handled twice, and a tick is undone at once. All other keys
   * belong to the search box, or the drop-down would tick on a space and jump to a letter.
   */
  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      return; // closes the drop-down
    }
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault(); // never submits the form
      this.select()._handleKeydown(event);
    } else if (event.key === 'Tab') {
      event.preventDefault(); // the focus goes back to the drop-down, not to the panel that disappears
      this.select().close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      this.select()._handleKeydown(event);
      // The drop-down scrolls to the option, but does not know that the search box covers the top.
      this.select()
        ._keyManager.activeItem?._getHostElement()
        .scrollIntoView?.({ block: 'nearest' });
    }
  }

  /** Later, because after it opens and after each tick the drop-down takes the focus and the highlight. */
  private focusSearch(): void {
    setTimeout(() => {
      if (this.select().panelOpen) {
        this.searchBox().nativeElement.focus({ preventScroll: true });
        this.select()._keyManager.activeItem?.setActiveStyles();
      }
    });
  }

  writeValue(value: number[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }
}
