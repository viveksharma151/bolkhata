import { AppSettings, KhataState } from '../types/khata';
import { createSampleState, DEFAULT_SETTINGS } from '../data/seed';

const STATE_KEY = 'bolkhata_state_v1';
const SETTINGS_KEY = 'bolkhata_settings_v1';

export function loadKhataState(): KhataState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return createSampleState();
    const parsed = JSON.parse(raw) as KhataState;
    if (!Array.isArray(parsed.customers) || !Array.isArray(parsed.transactions)) {
      return createSampleState();
    }
    return parsed;
  } catch {
    return createSampleState();
  }
}

export function saveKhataState(state: KhataState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}
