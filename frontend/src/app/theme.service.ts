import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'prez-theme';

/** Pure: choose the initial mode from a stored value and the OS preference. */
export function resolveInitialMode(stored: string | null, prefersDark: boolean): ThemeMode {
  if (stored === 'light' || stored === 'dark') {
    return stored;
  }
  return prefersDark ? 'dark' : 'light';
}

/** Owns the dark/light choice for the app chrome and persists it per browser. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly mode = signal<ThemeMode>(this.initialMode());
  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() {
    effect(() => {
      const mode = this.mode();
      this.document.documentElement.style.colorScheme = mode;
      this.persist(mode);
    });
  }

  toggle(): void {
    this.mode.update((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  private initialMode(): ThemeMode {
    const stored = this.read();
    const prefersDark =
      this.document.defaultView?.matchMedia('(prefers-color-scheme: dark)').matches ?? false;
    return resolveInitialMode(stored, prefersDark);
  }

  /** Accessing localStorage itself can throw SecurityError under browser policy. */
  private read(): string | null {
    try {
      return this.document.defaultView?.localStorage.getItem(STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  /** Persistence is best-effort: a blocked or full store must not break the theme. */
  private persist(mode: ThemeMode): void {
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, mode);
    } catch (error: unknown) {
      console.warn(
        'Prez: theme preference could not be persisted; the in-memory theme stays active.',
        error,
      );
    }
  }
}
