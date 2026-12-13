import { HttpErrorResponse } from '@angular/common/http';

/** Reads an ASP.NET Core ProblemDetails / ValidationProblemDetails response. */
export function readApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): {
  message: string;
  fieldErrors: Record<string, string[]>;
} {
  if (!(error instanceof HttpErrorResponse)) {
    return { message: fallback, fieldErrors: {} };
  }

  if (error.status === 0) {
    return { message: 'We could not reach the server. Check your connection and try again.', fieldErrors: {} };
  }

  const body = error.error ?? {};
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, value] of Object.entries((body.errors ?? {}) as Record<string, string[]>)) {
    // ASP.NET Core sends PascalCase keys; the forms use camelCase.
    const field = key ? key.charAt(0).toLowerCase() + key.slice(1) : '';
    fieldErrors[field] = value;
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const message = hasFieldErrors ? 'Please fix the highlighted fields.' : (body.title ?? fallback);
  return { message, fieldErrors };
}
