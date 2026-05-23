import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AuthUser, LoginRequest, LoginResponse, RegisterRequest, Role } from '../models/user.model';
import { TokenService } from './token.service';

/**
 * Source of truth for the authenticated user. Components subscribe to `user`
 * via the exposed signal/observable rather than reading storage directly.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokens = inject(TokenService);

  private readonly _user = signal<AuthUser | null>(null);
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly role = computed<Role | null>(() => this._user()?.role ?? null);

  login(payload: LoginRequest): Observable<AuthUser> {
    const { remember, ...body } = payload;
    return this.http
      .post<ApiResponse<LoginResponse>>(`${environment.apiBaseUrl}/auth/login`, body, {
        withCredentials: true,
      })
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Login failed');
          }
          return res.data;
        }),
        tap(({ accessToken, user }) => {
          this.tokens.setToken(accessToken, remember);
          this._user.set(user);
        }),
        map(({ user }) => user),
      );
  }

  /**
   * Self-service registration. The backend forces role=USER regardless of
   * payload — admin accounts must be provisioned via /users by an existing admin.
   * On success the new account is auto-signed-in (token persisted to localStorage).
   */
  register(payload: RegisterRequest): Observable<AuthUser> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${environment.apiBaseUrl}/auth/register`, payload, {
        withCredentials: true,
      })
      .pipe(
        map((res) => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Registration failed');
          }
          return res.data;
        }),
        tap(({ accessToken, user }) => {
          this.tokens.setToken(accessToken, true); // persistent — they just signed up
          this._user.set(user);
        }),
        map(({ user }) => user),
      );
  }

  /** Called on app bootstrap to rehydrate session if a token is still valid. */
  hydrate(): Observable<AuthUser | null> {
    if (!this.tokens.getToken() || this.tokens.isExpired()) {
      this.tokens.clear();
      return of(null);
    }
    return this.http.get<ApiResponse<AuthUser>>(`${environment.apiBaseUrl}/auth/me`).pipe(
      map((res) => res.data),
      tap((user) => this._user.set(user)),
      catchError(() => {
        this.tokens.clear();
        this._user.set(null);
        return of(null);
      }),
    );
  }

  logout(): Observable<void> {
    return this.http
      .post<ApiResponse<null>>(`${environment.apiBaseUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        map(() => void 0),
        catchError((err) => {
          this.cleanupLocal();
          return throwError(() => err);
        }),
        tap(() => this.cleanupLocal()),
      );
  }

  private cleanupLocal(): void {
    this.tokens.clear();
    this._user.set(null);
  }
}
