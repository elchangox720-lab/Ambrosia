import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const RETRIED_AFTER_REFRESH = new HttpContextToken<boolean>(() => false);

function isAdminRequest(url: string): boolean {
  return /\/api\/admin(?:\/|$)/.test(url) || url.includes('/auth/me');
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  if (!isAdminRequest(req.url)) {
    return next(req);
  }

  const token = auth.token();
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      const isAuthAttempt =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/refresh') ||
        req.url.includes('/auth/me');

      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        isAuthAttempt ||
        req.context.get(RETRIED_AFTER_REFRESH)
      ) {
        return throwError(() => error);
      }

      return auth.refreshSession().pipe(
        catchError(() => {
          auth.logout('/cuenta/login');
          return throwError(() => error);
        }),
        switchMap(() => {
          const renewedToken = auth.token();

          if (!renewedToken) {
            auth.logout('/cuenta/login');
            return throwError(() => error);
          }

          return next(
            req.clone({
              setHeaders: { Authorization: `Bearer ${renewedToken}` },
              context: req.context.set(RETRIED_AFTER_REFRESH, true),
            }),
          ).pipe(
            catchError((retryError: unknown) => {
              if (
                retryError instanceof HttpErrorResponse &&
                retryError.status === 401
              ) {
                auth.logout('/cuenta/login');
              }

              return throwError(() => retryError);
            }),
          );
        }),
      );
    }),
  );
};
