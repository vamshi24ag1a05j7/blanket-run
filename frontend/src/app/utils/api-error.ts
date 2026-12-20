
import { HttpErrorResponse } from '@angular/common/http';

export function getApiError(error: unknown): string {

  if (error instanceof HttpErrorResponse) {

    if (error.status === 0) {
      return 'Cannot connect to the backend. Please check if FastAPI is running.';
    }

    if (error.status === 409) {
      return 'Data has changed. Refresh and try again.';
    }

    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    if (Array.isArray(error.error?.detail)) {
      return error.error.detail
        .map((item: any) => item.msg)
        .join(', ');
    }

    if (error.status === 500) {
      return 'Server error. Please try again later.';
    }

    return `Request failed (${error.status}).`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}
