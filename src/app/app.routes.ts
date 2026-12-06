import { Routes } from '@angular/router';
import { adminGuard, adminGuestGuard, customerGuard, customerGuestGuard } from './core/auth.guard';
import { Home } from './pages/home/home';

export const routes: Routes = [
  {
    path: '',
    component: Home,
    pathMatch: 'full',
    title: 'Ambrosia Club Coffee | Hamburguesas y comida rápida en Bogotá',
  },
  {
    path: 'cuenta/login',
    loadComponent: () =>
      import('./pages/customer-login/customer-login').then((m) => m.CustomerLogin),
    canActivate: [customerGuestGuard],
  },
  {
    path: 'cuenta/registro',
    loadComponent: () =>
      import('./pages/customer-register/customer-register').then((m) => m.CustomerRegister),
    canActivate: [customerGuestGuard],
  },
  {
    path: 'cuenta',
    loadComponent: () => import('./pages/account/account').then((m) => m.Account),
    canActivate: [customerGuard],
    pathMatch: 'full',
  },
  {
    path: 'recibo/:token',
    loadComponent: () => import('./pages/receipt/receipt').then((m) => m.ReceiptPage),
  },
  {
    path: 'privacidad',
    loadComponent: () => import('./pages/legal/privacy').then((m) => m.PrivacyPage),
    title: 'Política de privacidad | Ambrosia Club Coffee',
  },
  {
    path: 'cookies',
    loadComponent: () => import('./pages/legal/cookies').then((m) => m.CookiesPage),
    title: 'Política de cookies | Ambrosia Club Coffee',
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    canActivate: [adminGuestGuard],
  },
  {
    path: 'admin/registro',
    loadComponent: () =>
      import('./pages/admin-register/admin-register').then((m) => m.AdminRegister),
    canActivate: [adminGuestGuard],
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
    canActivate: [adminGuard],
    pathMatch: 'full',
  },
  { path: '**', redirectTo: '' },
];
