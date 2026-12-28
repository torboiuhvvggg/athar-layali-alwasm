import { VOICES } from '../data/voices.ts';
import type { VoiceId } from '../types/game';

export type CheckType = 'sand' | 'rock';

export interface CheckSpec {
  id: string;
  voiceId: VoiceId;
  checkType: CheckType;
  difficulty: number;
  successKnot: string;
  failKnot: string;
  label: string;
}

export interface CheckAttemptRecord {
  checkId: string;
  checkType: CheckType;
  succeeded: boolean;
  /** Snapshot of voice level + bonus when last failed (used to unlock Sand retry) */
  lastVoiceLevel: number;
  lastBonus: number;
  attempts: number;
}

export interface DiceRollResult {
  check: CheckSpec;
  die1: number;
  die2: number;
  voiceLevel: number;
  clueBonus: number;
  total: number;
  difficulty: number;
  succeeded: boolean;
  isExcessRisk: boolean;
}

export interface CheckEligibility {
  canAttempt: boolean;
  reason?: string;
}

export const VOICE_ORDER: VoiceId[] = [
  'alqass',
  'alferasa',
  'alsalfa',
  'alqaseed',
  'almuruah',
  'aldahaa',
  'aljalad',
  'alhajis',
];

export const EXCESS_THRESHOLD = 4;
export const MAX_VOICE_LEVEL = 6;

/**
 * يدير الأصوات الثمانية لمجلس الراس، وصب الفنجال، ورمي الكعبين (2d6)،
 * وقواعد أثر الرمل (قابل للإعادة بعد دليل جديد أو تقوية الصوت) وأثر الصخر (مرة واحدة).
 */
export class VoicesAndChecksState {
  private levels: Record<VoiceId, number>;
  private finjans = 2;
  private clueBonus = 0;
  private rewardedFlags = new Set<string>();
  private records = new Map<string, CheckAttemptRecord>();

  constructor() {
    this.levels = {
      alqass: VOICES.alqass.baseLevel,
      alferasa: VOICES.alferasa.baseLevel,
      alsalfa: VOICES.alsalfa.baseLevel,
      alqaseed: VOICES.alqaseed.baseLevel,
      almuruah: VOICES.almuruah.baseLevel,
      aldahaa: VOICES.aldahaa.baseLevel,
      aljalad: VOICES.aljalad.baseLevel,
      alhajis: VOICES.alhajis.baseLevel,
    };
  }

  public getLevel(voiceId: VoiceId): number {
    return this.levels[voiceId];
  }

  public getAllLevels(): Record<VoiceId, number> {
    return { ...this.levels };
  }

  public getFinjans(): number {
    return this.finjans;
  }

  public getClueBonus(): number {
    return this.clueBonus;
  }

  public isVoiceExcessive(voiceId: VoiceId): boolean {
    return this.levels[voiceId] >= EXCESS_THRESHOLD;
  }

  /**
   * يمنح مِطلق فنجالًا واحدًا مرة واحدة فقط لكل حدث أو معاينة دليل.
   */
  public awardFinjanOnce(flag: string, amount = 1): boolean {
    if (this.rewardedFlags.has(flag)) return false;
    this.rewardedFlags.add(flag);
    this.finjans += amount;
    return true;
  }

  /**
   * يزيد مكافأة الدليل (تسمح بإعادة فحص أثر الرمل الفاشل).
   */
  public grantClueInsightOnce(flag: string, bonus = 1): boolean {
    if (this.rewardedFlags.has(flag)) return false;
    this.rewardedFlags.add(flag);
    this.clueBonus += bonus;
    return true;
  }

  /**
   * صب فنجال لصوت واحد فيقوى بمقدار +1 حتى الحد الأقصى (6).
   */
  public pourFinjan(voiceId: VoiceId): { ok: boolean; newLevel: number; becameExcessive: boolean } {
    if (this.finjans <= 0 || this.levels[voiceId] >= MAX_VOICE_LEVEL) {
      return { ok: false, newLevel: this.levels[voiceId], becameExcessive: false };
    }
    const prev = this.levels[voiceId];
    this.finjans -= 1;
    this.levels[voiceId] = prev + 1;
    return {
      ok: true,
      newLevel: this.levels[voiceId],
      becameExcessive: prev < EXCESS_THRESHOLD && this.levels[voiceId] >= EXCESS_THRESHOLD,
    };
  }

  public getCheckRecord(checkId: string): CheckAttemptRecord | undefined {
    return this.records.get(checkId);
  }

  public getAllRecords(): CheckAttemptRecord[] {
    return Array.from(this.records.values());
  }

  public evaluateEligibility(spec: CheckSpec): CheckEligibility {
    const rec = this.records.get(spec.id);
    if (!rec) return { canAttempt: true };

    if (spec.checkType === 'rock') {
      return {
        canAttempt: false,
        reason: rec.succeeded
          ? 'أثر صخر: حُسِم بالنجاح (مرة واحدة)'
          : 'أثر صخر: حُسِم بالإخفاق (مرة واحدة)',
      };
    }

    // Sand check
    if (rec.succeeded) {
      return {
        canAttempt: false,
        reason: 'أثر رمل: نجح سابقًا',
      };
    }

    const currentLevel = this.levels[spec.voiceId];
    if (currentLevel > rec.lastVoiceLevel || this.clueBonus > rec.lastBonus) {
      return { canAttempt: true };
    }

    const voiceName = VOICES[spec.voiceId].name;
    return {
      canAttempt: false,
      reason: `أعد المحاولة بعد صب فنجال لـ«${voiceName}» أو معاينة دليل جديد`,
    };
  }

  public rollCheck(spec: CheckSpec, rng: () => number = Math.random): DiceRollResult {
    const die1 = Math.floor(rng() * 6) + 1;
    const die2 = Math.floor(rng() * 6) + 1;
    const voiceLevel = this.levels[spec.voiceId];
    const clueBonus = this.clueBonus;
    const total = die1 + die2 + voiceLevel + clueBonus;
    const succeeded = total >= spec.difficulty;

    const existing = this.records.get(spec.id);
    this.records.set(spec.id, {
      checkId: spec.id,
      checkType: spec.checkType,
      succeeded,
      lastVoiceLevel: voiceLevel,
      lastBonus: clueBonus,
      attempts: (existing?.attempts ?? 0) + 1,
    });

    return {
      check: spec,
      die1,
      die2,
      voiceLevel,
      clueBonus,
      total,
      difficulty: spec.difficulty,
      succeeded,
      isExcessRisk: this.isVoiceExcessive(spec.voiceId),
    };
  }

  public serialize(): {
    levels: Record<VoiceId, number>;
    finjans: number;
    clueBonus: number;
    rewardedFlags: string[];
    records: CheckAttemptRecord[];
  } {
    return {
      levels: { ...this.levels },
      finjans: this.finjans,
      clueBonus: this.clueBonus,
      rewardedFlags: Array.from(this.rewardedFlags),
      records: Array.from(this.records.values()).map((r) => ({ ...r })),
    };
  }

  public hydrate(data: {
    levels?: Partial<Record<VoiceId, number>>;
    finjans?: number;
    clueBonus?: number;
    rewardedFlags?: string[];
    records?: CheckAttemptRecord[];
  }): void {
    if (data.levels) {
      for (const id of VOICE_ORDER) {
        const val = data.levels[id];
        if (typeof val === 'number' && Number.isFinite(val)) {
          this.levels[id] = Math.max(1, Math.min(MAX_VOICE_LEVEL, Math.round(val)));
        }
      }
    }
    if (typeof data.finjans === 'number' && Number.isFinite(data.finjans)) {
      this.finjans = Math.max(0, Math.round(data.finjans));
    }
    if (typeof data.clueBonus === 'number' && Number.isFinite(data.clueBonus)) {
      this.clueBonus = Math.max(0, Math.round(data.clueBonus));
    }
    this.rewardedFlags = new Set(Array.isArray(data.rewardedFlags) ? data.rewardedFlags : []);
    this.records = new Map();
    if (Array.isArray(data.records)) {
      for (const r of data.records) {
        if (r && typeof r.checkId === 'string') {
          this.records.set(r.checkId, { ...r });
        }
      }
    }
  }

  public reset(): void {
    this.levels = {
      alqass: VOICES.alqass.baseLevel,
      alferasa: VOICES.alferasa.baseLevel,
      alsalfa: VOICES.alsalfa.baseLevel,
      alqaseed: VOICES.alqaseed.baseLevel,
      almuruah: VOICES.almuruah.baseLevel,
      aldahaa: VOICES.aldahaa.baseLevel,
      aljalad: VOICES.aljalad.baseLevel,
      alhajis: VOICES.alhajis.baseLevel,
    };
    this.finjans = 2;
    this.clueBonus = 0;
    this.rewardedFlags.clear();
    this.records.clear();
  }
}
