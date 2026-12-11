import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthUser } from './models';

export interface RegisterCustomerPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

interface AuthResponse {
  token: string;
  refreshToken: string;
  user: AuthUser;
}

interface MeResponse {
  user: AuthUser;
  refreshToken?: string;
}

export const AUTH_TOKEN_KEY = 'ambrosia_auth_token';
export const AUTH_REFRESH_TOKEN_KEY = 'ambrosia_auth_refresh_token';
export const AUTH_USER_KEY = 'ambrosia_auth_user';
const LEGACY_TOKEN_KEY = 'ambrosia_admin_token';
const LEGACY_USER_KEY = 'ambrosia_admin_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenSignal = signal<string | null>(this.readToken());
  private readonly refreshTokenSignal = signal<string | null>(
    this.readRefreshToken(),
  );
  private readonly userSignal = signal<AuthUser | null>(this.readUser());
  private readonly verifiedSignal = signal(false);
  private refreshInFlight$: Observable<AuthResponse> | null = null;
  private sessionRevision = 0;

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isVerified = this.verifiedSignal.asReadonly();
  readonly isAuthenticated = computed(() =>
    Boolean(this.tokenSignal() && this.userSignal()),
  );
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isCustomer = computed(() => this.userSignal()?.role === 'customer');
  readonly canAccessPanel = computed(
    () => this.verifiedSignal() && this.isAdmin(),
  );

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(tap((response) => this.setSession(response)));
  }

  registerCustomer(payload: RegisterCustomerPayload) {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  refreshSession(): Observable<AuthResponse> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const refreshToken = this.refreshTokenSignal();

    if (!refreshToken) {
      return throwError(() => new Error('No hay una sesión para renovar'));
    }

    const revision = this.sessionRevision;
    const request$ = this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/refresh`, {
        refreshToken,
      })
      .pipe(
        tap((response) => {
          if (revision === this.sessionRevision) {
            this.setSession(response);
          }
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    this.refreshInFlight$ = request$;
    return request$;
  }

  loadMe() {
    if (!this.tokenSignal() && !this.refreshTokenSignal()) {
      this.clearSession();
      return of(null);
    }

    if (!this.tokenSignal()) {
      return this.refreshSession().pipe(
        map((response) => response.user),
        catchError(() => {
          this.clearSession();
          return of(null);
        }),
      );
    }

    return this.http.get<MeResponse>(`${environment.apiUrl}/auth/me`).pipe(
      tap((response) => {
        if (response.refreshToken) {
          this.refreshTokenSignal.set(response.refreshToken);
          this.writeStorage(AUTH_REFRESH_TOKEN_KEY, response.refreshToken);
        }

        this.userSignal.set(response.user);
        this.verifiedSignal.set(true);
        this.writeStorage(AUTH_USER_KEY, JSON.stringify(response.user));
      }),
      map((response) => response.user),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          if (this.refreshTokenSignal()) {
            return this.refreshSession().pipe(
              map((response) => response.user),
              catchError(() => {
                this.clearSession();
                return of(null);
              }),
            );
          }

          this.clearSession();
          return of(null);
        }

        return of(this.userSignal());
      }),
    );
  }

  logout(redirectTo = '/') {
    this.clearSession();
    this.router.navigateByUrl(redirectTo);
  }

  private setSession(response: AuthResponse) {
    this.sessionRevision += 1;
    this.tokenSignal.set(response.token);
    this.refreshTokenSignal.set(response.refreshToken);
    this.userSignal.set(response.user);
    this.verifiedSignal.set(true);
    this.writeStorage(AUTH_TOKEN_KEY, response.token);
    this.writeStorage(AUTH_REFRESH_TOKEN_KEY, response.refreshToken);
    this.writeStorage(AUTH_USER_KEY, JSON.stringify(response.user));
    this.removeStorage(LEGACY_TOKEN_KEY);
    this.removeStorage(LEGACY_USER_KEY);
  }

  private clearSession() {
    this.sessionRevision += 1;
    this.refreshInFlight$ = null;
    this.tokenSignal.set(null);
    this.refreshTokenSignal.set(null);
    this.userSignal.set(null);
    this.verifiedSignal.set(false);
    this.removeStorage(AUTH_TOKEN_KEY);
    this.removeStorage(AUTH_REFRESH_TOKEN_KEY);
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

  private readRefreshToken() {
    try {
      return localStorage.getItem(AUTH_REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private readUser() {
    if (!this.readToken()) {
      return null;
    }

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
