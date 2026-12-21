import type { ParishClass, Person } from '../types/parish';

const STORAGE_PEOPLE_KEY = 'tntt_tp_people_v1';
const STORAGE_CLASSES_KEY = 'tntt_tp_classes_v1';
const STORAGE_THEME_KEY = 'tntt_tp_theme_v1';

/**
 * Clean Empty Start: returns [] when no local data exists.
 */
export function loadStoredClasses(): ParishClass[] {
  try {
    const raw = localStorage.getItem(STORAGE_CLASSES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ParishClass[];
    }
  } catch {
    // ignore corrupted storage
  }
  return [];
}

export function saveStoredClasses(classes: ParishClass[]): void {
  try {
    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(classes));
  } catch {
    // ignore quota error
  }
}

export function loadStoredPeople(): Person[] {
  try {
    const raw = localStorage.getItem(STORAGE_PEOPLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Person[];
    }
  } catch {
    // ignore corrupted storage
  }
  return [];
}

export function saveStoredPeople(people: Person[]): void {
  try {
    localStorage.setItem(STORAGE_PEOPLE_KEY, JSON.stringify(people));
  } catch {
    // ignore quota error
  }
}

export function loadStoredDarkTheme(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore
  }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function saveStoredDarkTheme(dark: boolean): void {
  try {
    localStorage.setItem(STORAGE_THEME_KEY, dark ? 'dark' : 'light');
  } catch {
    // ignore
  }
}
