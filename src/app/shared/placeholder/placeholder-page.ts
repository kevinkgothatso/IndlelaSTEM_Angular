import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Stand-in for screens that are not built yet. Title and icon come from the route data. */
@Component({
  selector: 'app-placeholder-page',
  imports: [MatIconModule],
  template: `
    <h1 class="section-title">{{ heading() }}</h1>
    <div class="card">
      <mat-icon>{{ icon() }}</mat-icon>
      <p>This page is coming soon.</p>
    </div>
  `,
  styles: `
    .card {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 24px;
      padding: 32px;
      background: var(--color-white);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      color: var(--color-text-muted);
    }
    mat-icon {
      color: var(--color-secondary);
      font-size: 36px;
      width: 36px;
      height: 36px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceholderPage {
  // Bound from route data by withComponentInputBinding().
  readonly heading = input('');
  readonly icon = input('construction');
}
