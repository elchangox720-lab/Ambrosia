import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/admin/login']);
  }

  if (!auth.isAdmin()) {
    return router.createUrlTree(['/cuenta']);
  }

  return true;
};

export const adminGuestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAdmin()) {
    return router.createUrlTree(['/admin']);
  }

  return true;
};

export const customerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/cuenta/login']);
  }

  if (!auth.isCustomer()) {
    return router.createUrlTree(['/admin']);
  }

  return true;
};

export const customerGuestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isCustomer()) {
    return router.createUrlTree(['/cuenta']);
  }

  return true;
};
