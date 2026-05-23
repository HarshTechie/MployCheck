import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Owns access-token persistence. Chooses storage based on the remember-me flag
 * so the rest of the app never touches localStorage / sessionStorage directly.
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  private readonly key = environment.tokenStorageKey;
  private readonly rememberKey = environment.rememberFlagKey;

  setToken(token: string, remember: boolean): void {
    this.clear();
    const store = remember ? localStorage : sessionStorage;
    store.setItem(this.key, token);
    localStorage.setItem(this.rememberKey, remember ? '1' : '0');
  }

  getToken(): string | null {
    return localStorage.getItem(this.key) ?? sessionStorage.getItem(this.key);
  }

  isRemembered(): boolean {
    return localStorage.getItem(this.rememberKey) === '1';
  }

  clear(): void {
    localStorage.removeItem(this.key);
    sessionStorage.removeItem(this.key);
  }

  decode<T = Record<string, unknown>>(): T | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as T;
    } catch {
      return null;
    }
  }

  isExpired(): boolean {
    const claims = this.decode<{ exp?: number }>();
    if (!claims?.exp) return true;
    return claims.exp * 1000 <= Date.now();
  }
}
