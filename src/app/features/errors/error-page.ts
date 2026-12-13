import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** Friendly 403 and 404 pages with a link home (SRS 5.4). */
@Component({
  selector: 'app-error-page',
  imports: [MatButtonModule, RouterLink],
  template: `
    <section class="error">
      <p class="code">{{ code() }}</p>
      <h1 class="section-title">{{ heading() }}</h1>
      <p class="message">{{ message() }}</p>
      <a mat-flat-button [routerLink]="auth.isAuthenticated() ? '/home' : '/'">Go to the home page</a>
    </section>
  `,
  styles: `
    .error {
      max-width: 560px;
      margin: 48px auto;
      padding: 40px;
      background: var(--color-white);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
    }
    .code {
      margin: 0;
      font: 400 4rem var(--font-title);
      color: var(--color-secondary-alt);
    }
    .message {
      margin: 12px 0 28px;
      color: var(--color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorPage {
  protected readonly auth = inject(AuthService);
  // Set from route data (see app.routes.ts).
  readonly code = input('');
  readonly heading = input('');
  readonly message = input('');
}
