import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: 'admin';
}

interface LoginResponse {
  token: string;
  user: AdminUser;
}

export const AUTH_TOKEN_KEY = 'ambrosia_admin_token';
export const AUTH_USER_KEY = 'ambrosia_admin_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenSignal = signal<string | null>(this.readToken());
  private readonly userSignal = signal<AdminUser | null>(this.readUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));

  login(email: string, password: string) {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        tap((response) => {
          this.setSession(response.token, response.user);
        })
      );
  }

  loadMe() {
    if (!this.tokenSignal()) {
      return of(null);
    }

    return this.http.get<{ user: AdminUser }>(`${environment.apiUrl}/auth/me`).pipe(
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

  logout() {
    this.clearSession();
    this.router.navigateByUrl('/admin/login');
  }

  private setSession(token: string, user: AdminUser) {
    this.tokenSignal.set(token);
    this.userSignal.set(user);
    this.writeStorage(AUTH_TOKEN_KEY, token);
    this.writeStorage(AUTH_USER_KEY, JSON.stringify(user));
  }

  private clearSession() {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.removeStorage(AUTH_TOKEN_KEY);
    this.removeStorage(AUTH_USER_KEY);
  }

  private readToken() {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private readUser() {
    try {
      const raw = localStorage.getItem(AUTH_USER_KEY);
      return raw ? (JSON.parse(raw) as AdminUser) : null;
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
