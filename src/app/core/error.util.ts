import { HttpErrorResponse } from '@angular/common/http';

export function getApiError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;

    if (body && typeof body === 'object') {
      if (body.details && typeof body.details === 'object') {
        const firstDetail = Object.values(body.details)[0];

        if (typeof firstDetail === 'string' && firstDetail) {
          return firstDetail;
        }
      }

      if (typeof body.error === 'string' && body.error) {
        return body.error;
      }
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté activo.';
    }
  }

  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}
