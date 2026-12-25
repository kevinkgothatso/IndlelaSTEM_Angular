import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideHttpClient,
  withInterceptors,
  withXhr,
  withXsrfConfiguration,
} from '@angular/common/http';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { authErrorInterceptor } from './core/http/auth-error.interceptor';
import { DMY_DATE_FORMATS, DmyDateAdapter } from './shared/dmy-date-adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      // Not fetch: it cannot report the progress of an upload (FR-QA-20).
      withXhr(),
      // The API sets the XSRF-TOKEN cookie; HttpClient sends it back on POST/PUT/DELETE.
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
      withInterceptors([authErrorInterceptor]),
    ),
    // Dates are shown and typed as dd/MM/yyyy (South African format).
    { provide: DateAdapter, useClass: DmyDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: DMY_DATE_FORMATS },
    { provide: MAT_DATE_LOCALE, useValue: 'en-ZA' },
    // Find out who is logged in before the first route is resolved.
    provideAppInitializer(() => inject(AuthService).loadCurrentUser()),
  ],
};
