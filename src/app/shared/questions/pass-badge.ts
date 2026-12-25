import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Pass or Fail with a text label and an icon, not only a colour (FR-GRD-05). */
@Component({
  selector: 'app-pass-badge',
  imports: [MatIconModule],
  template: `
    <span class="badge" [class.failed]="!passed()">
      <mat-icon aria-hidden="true">{{ passed() ? 'check_circle' : 'cancel' }}</mat-icon>
      {{ passed() ? 'Pass' : 'Fail' }}
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-weight: 600;
      color: var(--color-primary);

      &.failed {
        color: var(--color-tertiary);
      }
    }

    mat-icon {
      width: 20px;
      height: 20px;
      font-size: 20px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PassBadge {
  readonly passed = input.required<boolean>();
}
