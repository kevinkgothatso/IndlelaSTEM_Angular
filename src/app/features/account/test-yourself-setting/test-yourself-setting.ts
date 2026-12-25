import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { AccountService } from '../../../core/account/account.service';
import { AuthService } from '../../../core/auth/auth.service';
import { readApiError } from '../../../shared/api-errors';

/** The switch that adds Test yourself to the user's menu. Saved as soon as it is changed. */
@Component({
  selector: 'app-test-yourself-setting',
  imports: [MatSlideToggleModule],
  template: `
    <h2 class="text-heading">Test yourself</h2>
    <p>
      Feel ready to check what you have learned? Turn this on to write tests on the specializations.
      Test yourself then appears in your menu, just above Logout. You can turn it off at any time,
      and your scores are kept.
    </p>
    @if (error()) {
      <p class="dialog-error" role="alert">{{ error() }}</p>
    }
    <mat-slide-toggle [checked]="enabled()" [disabled]="busy()" (change)="save($event)">
      Show Test yourself in my menu
    </mat-slide-toggle>
  `,
  styles: `
    p:not(.dialog-error) {
      margin: 0 0 16px;
      max-width: 720px;
      line-height: 1.6;
      color: var(--color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestYourselfSetting {
  private readonly account = inject(AccountService);
  private readonly auth = inject(AuthService);

  protected readonly enabled = computed(() => this.auth.user()?.testYourselfEnabled ?? false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected save(change: MatSlideToggleChange): void {
    this.busy.set(true);
    this.error.set('');
    this.account.setTestYourself(change.checked).subscribe({
      next: () => this.busy.set(false),
      error: (error: unknown) => {
        // Not saved, so put the switch back.
        change.source.checked = this.enabled();
        this.error.set(readApiError(error, 'We could not save this setting.').message);
        this.busy.set(false);
      },
    });
  }
}
