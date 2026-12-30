import {AuthSession, ItsmDataset, ItsmPreferences} from '../types/itsm';
import {buildSeedDataset, DATASET_VERSION} from '../data/seedData';

const DATASET_KEY = 'itsm_desk_dataset_v1';
const SESSION_KEY = 'itsm_desk_session_v1';
const PREFS_KEY = 'itsm_desk_prefs_v1';

export const DEFAULT_PREFS: ItsmPreferences = {
  theme: 'light',
  sidebarCollapsed: false,
  tableDensity: 'comfortable',
};

export function loadDataset(): ItsmDataset {
  try {
    const raw = localStorage.getItem(DATASET_KEY);
    if (!raw) {
      const seed = buildSeedDataset();
      saveDataset(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as ItsmDataset;
    if (!parsed || parsed.version !== DATASET_VERSION || !Array.isArray(parsed.tickets)) {
      const seed = buildSeedDataset();
      saveDataset(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = buildSeedDataset();
    return seed;
  }
}

export function saveDataset(dataset: ItsmDataset): boolean {
  try {
    localStorage.setItem(DATASET_KEY, JSON.stringify(dataset));
    return true;
  } catch {
    return false;
  }
}

export function resetDataset(): ItsmDataset {
  const seed = buildSeedDataset();
  saveDataset(seed);
  return seed;
}

export function loadSession(): AuthSession | null {
  try {
    const localRaw = localStorage.getItem(SESSION_KEY);
    if (localRaw) return JSON.parse(localRaw) as AuthSession;
    const sessionRaw = sessionStorage.getItem(SESSION_KEY);
    if (sessionRaw) return JSON.parse(sessionRaw) as AuthSession;
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    const target = session.rememberMe ? localStorage : sessionStorage;
    target.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function loadPreferences(): ItsmPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {...DEFAULT_PREFS};
    return {...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<ItsmPreferences>)};
  } catch {
    return {...DEFAULT_PREFS};
  }
}

export function savePreferences(prefs: ItsmPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}
