import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      const isAuthAttempt =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/register') ||
        req.url.includes('/auth/register-admin');

      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthAttempt) {
        const adminArea =
          typeof window !== 'undefined' &&
          window.location.pathname.startsWith('/admin');

        auth.logout(adminArea ? '/admin/login' : '/cuenta/login');
      }

      return throwError(() => error);
    })
  );
};
