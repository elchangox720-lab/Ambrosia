import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthUser, UserRole } from './models';

export interface RegisterCustomerPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface RegisterAdminPayload extends RegisterCustomerPayload {
  adminCode: string;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const AUTH_TOKEN_KEY = 'ambrosia_auth_token';
export const AUTH_USER_KEY = 'ambrosia_auth_user';
const LEGACY_TOKEN_KEY = 'ambrosia_admin_token';
const LEGACY_USER_KEY = 'ambrosia_admin_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenSignal = signal<string | null>(this.readToken());
  private readonly userSignal = signal<AuthUser | null>(this.readUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() =>
    Boolean(this.tokenSignal() && this.userSignal()),
  );
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isCustomer = computed(() => this.userSignal()?.role === 'customer');

  login(email: string, password: string, role?: UserRole) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
        email,
        password,
        ...(role ? { role } : {}),
      })
      .pipe(tap((response) => this.setSession(response)));
  }

  registerCustomer(payload: RegisterCustomerPayload) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  registerAdmin(payload: RegisterAdminPayload) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register-admin`, payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  loadMe() {
    if (!this.tokenSignal()) {
      return of(null);
    }

    return this.http.get<{ user: AuthUser }>(`${environment.apiUrl}/auth/me`).pipe(
      tap((response) => {
        this.userSignal.set(response.user);
        this.writeStorage(AUTH_USER_KEY, JSON.stringify(response.user));
      }),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  logout(redirectTo = '/') {
    this.clearSession();
    this.router.navigateByUrl(redirectTo);
  }

  private setSession(response: AuthResponse) {
    this.tokenSignal.set(response.token);
    this.userSignal.set(response.user);
    this.writeStorage(AUTH_TOKEN_KEY, response.token);
    this.writeStorage(AUTH_USER_KEY, JSON.stringify(response.user));
    this.removeStorage(LEGACY_TOKEN_KEY);
    this.removeStorage(LEGACY_USER_KEY);
  }

  private clearSession() {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.removeStorage(AUTH_TOKEN_KEY);
    this.removeStorage(AUTH_USER_KEY);
    this.removeStorage(LEGACY_TOKEN_KEY);
    this.removeStorage(LEGACY_USER_KEY);
  }

  private readToken() {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY) ?? localStorage.getItem(LEGACY_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private readUser() {
    try {
      const raw =
        localStorage.getItem(AUTH_USER_KEY) ?? localStorage.getItem(LEGACY_USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      return;
    }
  }

  private removeStorage(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {
      return;
    }
  }
}
