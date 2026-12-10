import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.token()) {
    return router.createUrlTree(['/cuenta/login'], {
      queryParams: { returnUrl: '/admin' },
    });
  }

  return auth.loadMe().pipe(
    map((user) => {
      if (!user) {
        return router.createUrlTree(['/cuenta/login'], {
          queryParams: { returnUrl: '/admin' },
        });
      }

      if (user.role !== 'admin') {
        return router.createUrlTree(['/'], {
          queryParams: { acceso: 'denegado' },
        });
      }

      return true;
    })
  );
};

export const customerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.token()) {
    return router.createUrlTree(['/cuenta/login'], {
      queryParams: { returnUrl: '/cuenta' },
    });
  }

  return auth.loadMe().pipe(
    map((user) => {
      if (!user) {
        return router.createUrlTree(['/cuenta/login'], {
          queryParams: { returnUrl: '/cuenta' },
        });
      }

      if (user.role === 'admin') {
        return router.createUrlTree(['/admin']);
      }

      return true;
    })
  );
};

export const authGuestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.token()) {
    return true;
  }

  return auth.loadMe().pipe(
    map((user) => {
      if (!user) {
        return true;
      }

      return router.createUrlTree([user.role === 'admin' ? '/admin' : '/cuenta']);
    })
  );
};
