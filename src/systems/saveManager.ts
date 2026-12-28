import type { GameStateSnapshot } from './gameState';
import type { CheckAttemptRecord } from './voicesAndChecks';
import type { Vec2, VoiceId } from '../types/game';

export const SAVE_STORAGE_KEY = 'athar_layali_alwasm_save_v1';

export interface SavePayload {
  version: 1;
  savedAt: number;
  game: GameStateSnapshot;
  voices: {
    levels: Record<VoiceId, number>;
    finjans: number;
    clueBonus: number;
    rewardedFlags: string[];
    records: CheckAttemptRecord[];
  };
  playerPos?: Vec2;
}

/**
 * مدير الحفظ في localStorage مع حماية ضد أخطاء التصفح الخاص أو البيانات التالفة.
 */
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
    if (!parsed || parsed.version !== 1 || !parsed.game || !parsed.voices) {
      return null;
    }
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

export function hasSavedGame(): boolean {
  return loadGameState() !== null;
}
