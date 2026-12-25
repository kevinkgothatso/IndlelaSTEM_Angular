import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ListItem {
  title: string;
  detail: string;
}

/**
 * The questions of one quiz, or the videos, in the order users see them. Rows are moved by dragging, or
 * with the arrow keys on the handle.
 */
@Component({
  selector: 'app-item-list',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    CdkDropList,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div
      cdkDropList
      class="list"
      role="list"
      [attr.aria-label]="label()"
      (cdkDropListDropped)="drop($event)"
    >
      @for (item of items(); track $index) {
        <div class="row" cdkDrag cdkDragLockAxis="y" role="listitem">
          <button
            mat-icon-button
            type="button"
            class="handle"
            cdkDragHandle
            [attr.aria-label]="'Move ' + item.title + '. Drag, or use the up and down arrow keys.'"
            (keydown.arrowUp)="step($index, -1, $event)"
            (keydown.arrowDown)="step($index, 1, $event)"
          >
            <mat-icon>drag_indicator</mat-icon>
          </button>
          <span class="number">{{ $index + 1 }}</span>
          <div class="text">
            <span class="title">{{ item.title }}</span>
            <span class="detail">{{ item.detail }}</span>
          </div>
          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="'Edit ' + item.title"
            (click)="edit.emit($index)"
          >
            <mat-icon>edit</mat-icon>
          </button>
          <button
            mat-icon-button
            type="button"
            class="delete"
            [attr.aria-label]="'Remove ' + item.title"
            (click)="remove.emit($index)"
          >
            <mat-icon>delete</mat-icon>
          </button>
          <div class="placeholder" *cdkDragPlaceholder></div>
        </div>
      }
    </div>
  `,
  styleUrl: './item-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemList {
  readonly items = input.required<ListItem[]>();
  readonly label = input.required<string>();

  readonly edit = output<number>();
  readonly remove = output<number>();
  readonly move = output<{ from: number; to: number }>();

  protected drop(event: CdkDragDrop<unknown>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.move.emit({ from: event.previousIndex, to: event.currentIndex });
    }
  }

  protected step(index: number, by: number, event: Event): void {
    event.preventDefault();
    const to = index + by;
    if (to < 0 || to >= this.items().length) {
      return;
    }
    this.move.emit({ from: index, to });
    // Keep the keyboard on the row that moved.
    const list = (event.currentTarget as HTMLElement).closest('.list');
    list?.querySelectorAll<HTMLElement>('.handle')[to]?.focus();
  }
}
