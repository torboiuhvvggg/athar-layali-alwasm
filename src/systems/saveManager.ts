import type { GameSnapshot } from './gameState';
import type { Vec2 } from '../types/game';

export const SAVE_STORAGE_KEY = 'wasm_alraml_save_v1';

export interface SavePayload {
  version: 1;
  savedAt: number;
  game: GameSnapshot;
  playerPos?: Vec2;
}

export function saveGameState(payload: SavePayload): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): SavePayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavePayload>;
    if (!parsed || parsed.version !== 1 || !parsed.game) return null;
    return parsed as SavePayload;
  } catch {
    return null;
  }
}

export function clearSavedGame(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
