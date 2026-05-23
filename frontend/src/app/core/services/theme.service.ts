import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'vf.theme';
const LIGHT_CLASS = 'vf-theme-light';
const DARK_CLASS = 'vf-theme-dark';

const THEME_COLOR_DARK = '#0b1020';
const THEME_COLOR_LIGHT = '#f5f7ff';

/**
 * Owns the active theme. Persists the user's preference, listens to the OS
 * scheme when the preference is `'system'`, and writes a class to <html>
 * (plus the matching <meta name="theme-color">) so styles + mobile chrome
 * stay in sync.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);

  private readonly _mode = signal<ThemeMode>(this.readPersisted());
  readonly mode = this._mode.asReadonly();

  private readonly mql: MediaQueryList | null =
    typeof window !== 'undefined' && 'matchMedia' in window
      ? window.matchMedia('(prefers-color-scheme: light)')
      : null;

  private readonly systemLight = signal<boolean>(this.mql?.matches ?? false);

  readonly resolved = computed<ResolvedTheme>(() => {
    const m = this._mode();
    if (m === 'system') return this.systemLight() ? 'light' : 'dark';
    return m;
  });

  readonly isLight = computed(() => this.resolved() === 'light');

  constructor() {
    this.mql?.addEventListener?.('change', (e) => this.systemLight.set(e.matches));
    this.apply();
    // Re-apply whenever resolved changes — cheap because effect can't run
    // outside an injection context; use a microtask after each mode change.
    queueMicrotask(() => this.apply());
  }

  setMode(mode: ThemeMode): void {
    this._mode.set(mode);
    this.persist(mode);
    this.apply();
  }

  toggle(): void {
    this.setMode(this.resolved() === 'dark' ? 'light' : 'dark');
  }

  private apply(): void {
    const root = this.doc.documentElement;
    const target = this.resolved();
    root.classList.toggle(LIGHT_CLASS, target === 'light');
    root.classList.toggle(DARK_CLASS, target === 'dark');
    root.style.colorScheme = target;

    const meta = this.doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = target === 'light' ? THEME_COLOR_LIGHT : THEME_COLOR_DARK;
  }

  private readPersisted(): ThemeMode {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    } catch {
      /* SSR / private mode — fall through */
    }
    return 'dark';
  }

  private persist(mode: ThemeMode): void {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* no-op */
    }
  }
}
