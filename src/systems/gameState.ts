import type { ClueId } from '../types/game';

export type TimePeriodId = 'fajr' | 'duha' | 'asr' | 'layl';

export interface TimePeriodInfo {
  id: TimePeriodId;
  label: string;
  shortDesc: string;
  /** Scene lighting mood synced live to Three.js & Canvas 2D */
  background: string;
  fog: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  exposure: number;
}

export const TIME_PERIODS: TimePeriodInfo[] = [
  {
    id: 'fajr',
    label: 'الفجر',
    shortDesc: 'رمل بارد، وغيم واطي',
    background: '#1F2A44',
    fog: '#242E47',
    fogDensity: 0.0085,
    hemiSky: '#9AB0D4',
    hemiGround: '#8A673D',
    hemiIntensity: 1.15,
    sunColor: '#F7DFB3',
    sunIntensity: 1.55,
    sunPos: [14, 22, 10],
    rimColor: '#6A86B5',
    rimIntensity: 0.55,
    exposure: 1.04,
  },
  {
    id: 'duha',
    label: 'الضحى',
    shortDesc: 'شمس باردة بين السحاب',
    background: '#3A4B66',
    fog: '#6C7582',
    fogDensity: 0.006,
    hemiSky: '#DCE6F5',
    hemiGround: '#A98454',
    hemiIntensity: 1.38,
    sunColor: '#FFF1CF',
    sunIntensity: 2.05,
    sunPos: [10, 28, 12],
    rimColor: '#98B4DA',
    rimIntensity: 0.45,
    exposure: 1.12,
  },
  {
    id: 'asr',
    label: 'العصر',
    shortDesc: 'ضو نحاسي، والظلال تطول',
    background: '#2E2630',
    fog: '#5B463F',
    fogDensity: 0.008,
    hemiSky: '#D5A982',
    hemiGround: '#6B492C',
    hemiIntensity: 1.05,
    sunColor: '#F2AE6B',
    sunIntensity: 1.75,
    sunPos: [-16, 13, 14],
    rimColor: '#7B6B8A',
    rimIntensity: 0.5,
    exposure: 1.02,
  },
  {
    id: 'layl',
    label: 'الليل',
    shortDesc: 'ضو الوجار هو الأنيس الوحيد',
    background: '#131A2D',
    fog: '#172038',
    fogDensity: 0.0115,
    hemiSky: '#5C739E',
    hemiGround: '#4A331E',
    hemiIntensity: 0.72,
    sunColor: '#93AEDB',
    sunIntensity: 0.62,
    sunPos: [-10, 22, -8],
    rimColor: '#48608C',
    rimIntensity: 0.48,
    exposure: 0.94,
  },
];

export interface NotebookEntryRecord {
  id: string;
  day: number;
  periodLabel: string;
  addedAt: number;
}

export interface GameStateSnapshot {
  day: number;
  periodIndex: number;
  wajh: number;
  qirba: number;
  khatir: number;
  clues: ClueId[];
  notes: NotebookEntryRecord[];
  flags: string[];
}

export const WAJH_MIN = -5;
export const WAJH_MAX = 5;
export const QIRBA_MAX = 5;
export const KHATIR_MAX = 5;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * حالة التحقيق والحال للمرحلة 4:
 * الوقت (4 فترات)، الوجه (-5 إلى +5)، القِربة، الخاطر، الأدلة، وملاحظات دفتر هيا.
 */
export class InvestigationGameState {
  private day = 1;
  private periodIndex = 0;
  private wajh = 0;
  private qirba = 5;
  private khatir = 4;
  private clues = new Set<ClueId>();
  private notes: NotebookEntryRecord[] = [];
  private flags = new Set<string>();

  public getDay(): number {
    return this.day;
  }

  public getPeriodIndex(): number {
    return this.periodIndex;
  }

  public getPeriodInfo(): TimePeriodInfo {
    return TIME_PERIODS[this.periodIndex] ?? TIME_PERIODS[0];
  }

  public getTimeLabel(): string {
    return `اليوم ${this.day} · ${this.getPeriodInfo().label}`;
  }

  public getWajh(): number {
    return this.wajh;
  }

  public getQirba(): number {
    return this.qirba;
  }

  public getKhatir(): number {
    return this.khatir;
  }

  public getClues(): ClueId[] {
    return Array.from(this.clues);
  }

  public hasClue(clueId: ClueId): boolean {
    return this.clues.has(clueId);
  }

  public getNotes(): NotebookEntryRecord[] {
    return [...this.notes];
  }

  public hasFlag(flag: string): boolean {
    return this.flags.has(flag);
  }

  public setFlagOnce(flag: string): boolean {
    if (this.flags.has(flag)) return false;
    this.flags.add(flag);
    return true;
  }

  /**
   * يقدّم الوقت فترة واحدة (الفجر ← الضحى ← العصر ← الليل ← اليوم التالي).
   */
  public advancePeriod(steps = 1): { changed: boolean; dayWrapped: boolean; info: TimePeriodInfo } {
    if (steps <= 0) return { changed: false, dayWrapped: false, info: this.getPeriodInfo() };
    const total = this.periodIndex + steps;
    const dayWrapped = total >= TIME_PERIODS.length;
    this.day += Math.floor(total / TIME_PERIODS.length);
    this.periodIndex = total % TIME_PERIODS.length;
    return { changed: true, dayWrapped, info: this.getPeriodInfo() };
  }

  public adjustWajh(delta: number): number {
    this.wajh = clamp(this.wajh + delta, WAJH_MIN, WAJH_MAX);
    return this.wajh;
  }

  public adjustQirba(delta: number): number {
    this.qirba = clamp(this.qirba + delta, 0, QIRBA_MAX);
    return this.qirba;
  }

  public refillQirba(): boolean {
    if (this.qirba >= QIRBA_MAX) return false;
    this.qirba = QIRBA_MAX;
    return true;
  }

  public adjustKhatir(delta: number): number {
    this.khatir = clamp(this.khatir + delta, 0, KHATIR_MAX);
    return this.khatir;
  }

  public discoverClue(clueId: ClueId): boolean {
    if (this.clues.has(clueId)) return false;
    this.clues.add(clueId);
    return true;
  }

  public addNoteOnce(noteId: string): boolean {
    if (this.notes.some((n) => n.id === noteId)) return false;
    this.notes.push({
      id: noteId,
      day: this.day,
      periodLabel: this.getPeriodInfo().label,
      addedAt: Date.now(),
    });
    return true;
  }

  public serialize(): GameStateSnapshot {
    return {
      day: this.day,
      periodIndex: this.periodIndex,
      wajh: this.wajh,
      qirba: this.qirba,
      khatir: this.khatir,
      clues: Array.from(this.clues),
      notes: this.notes.map((n) => ({ ...n })),
      flags: Array.from(this.flags),
    };
  }

  public hydrate(data: Partial<GameStateSnapshot>): void {
    this.day = typeof data.day === 'number' && data.day >= 1 ? Math.floor(data.day) : 1;
    this.periodIndex =
      typeof data.periodIndex === 'number'
        ? clamp(Math.floor(data.periodIndex), 0, TIME_PERIODS.length - 1)
        : 0;
    this.wajh = typeof data.wajh === 'number' ? clamp(Math.round(data.wajh), WAJH_MIN, WAJH_MAX) : 0;
    this.qirba = typeof data.qirba === 'number' ? clamp(Math.round(data.qirba), 0, QIRBA_MAX) : 5;
    this.khatir = typeof data.khatir === 'number' ? clamp(Math.round(data.khatir), 0, KHATIR_MAX) : 4;
    this.clues = new Set(Array.isArray(data.clues) ? data.clues : []);
    this.notes = Array.isArray(data.notes) ? data.notes.map((n) => ({ ...n })) : [];
    this.flags = new Set(Array.isArray(data.flags) ? data.flags : []);
  }

  public reset(): void {
    this.day = 1;
    this.periodIndex = 0;
    this.wajh = 0;
    this.qirba = 5;
    this.khatir = 4;
    this.clues.clear();
    this.notes = [];
    this.flags.clear();
  }
}
