import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { environment } from '../../../environments/environment';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

let api: Promise<TurnstileApi> | undefined;

/** Adds Cloudflare's script to the page once. It must come from their address, not a copy. */
function loadApi(): Promise<TurnstileApi> {
  api ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve((window as unknown as { turnstile: TurnstileApi }).turnstile);
    script.onerror = () => {
      script.remove();
      api = undefined; // so that "Try again" really tries again
      reject(new Error('Turnstile did not load'));
    };
    document.head.appendChild(script);
  });
  return api;
}

/**
 * Cloudflare Turnstile: checks that a person, not a script, fills in the form. Usually it needs no
 * action. Emits a token for the API to verify, or '' while there is none.
 */
@Component({
  selector: 'app-turnstile',
  template: `
    <div #widget></div>
    @if (failed()) {
      <p class="dialog-error" role="alert">
        The security check could not load. Your network may be blocking challenges.cloudflare.com.
        <button type="button" (click)="show()">Try again</button>
      </p>
    }
  `,
  styles: `
    button {
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      text-decoration: underline;
      color: inherit;
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Turnstile {
  readonly token = output<string>();

  protected readonly failed = signal(false);
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('widget');
  private turnstile?: TurnstileApi;
  private widgetId?: string;
  private destroyed = false;

  constructor() {
    afterNextRender(() => this.show());
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      if (this.widgetId) {
        this.turnstile?.remove(this.widgetId);
      }
    });
  }

  /** Asks for a new token. Needed after every submit, because a token works only once. */
  reset(): void {
    if (this.widgetId) {
      this.emit('');
      this.turnstile?.reset(this.widgetId);
    }
  }

  protected async show(): Promise<void> {
    this.failed.set(false);
    try {
      this.turnstile = await loadApi();
    } catch {
      this.failed.set(true);
      return;
    }
    if (this.destroyed) {
      return;
    }
    this.widgetId = this.turnstile.render(this.container().nativeElement, {
      sitekey: environment.turnstileSiteKey,
      theme: 'light',
      language: 'en',
      size: 'flexible',
      callback: (token: string) => this.emit(token),
      // The widget shows its own message and retries or renews by itself.
      'expired-callback': () => this.emit(''),
      'error-callback': () => this.emit(''),
    });
  }

  private emit(token: string): void {
    if (!this.destroyed) {
      this.token.emit(token);
    }
  }
}
