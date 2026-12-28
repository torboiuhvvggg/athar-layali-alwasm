import { TRACK_EVIDENCE } from '../data/tracks.ts';
import type { ChapterId, EndingId, TimePeriodId, TrackId } from '../types/game';

export interface TimePeriodInfo {
  id: TimePeriodId;
  label: string;
  shortDesc: string;
  windStrength: number;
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
  recommendsLantern: boolean;
}

export const TIME_PERIODS: TimePeriodInfo[] = [
  {
    id: 'subh',
    label: 'الصبح',
    shortDesc: 'الهوى خفيف والرمل واضح',
    windStrength: 0.65,
    background: '#485B78',
    fog: '#7B828C',
    fogDensity: 0.0055,
    hemiSky: '#DAE6F5',
    hemiGround: '#A98454',
    hemiIntensity: 1.35,
    sunColor: '#FFF0CB',
    sunIntensity: 1.95,
    sunPos: [14, 24, 12],
    rimColor: '#98B4DA',
    rimIntensity: 0.45,
    exposure: 1.08,
    recommendsLantern: false,
  },
  {
    id: 'asr',
    label: 'العصر',
    shortDesc: 'الهوى بدا يشيل الغبار',
    windStrength: 1.05,
    background: '#382C2E',
    fog: '#6E5549',
    fogDensity: 0.0078,
    hemiSky: '#D9AE85',
    hemiGround: '#6B492C',
    hemiIntensity: 1.06,
    sunColor: '#F3AD68',
    sunIntensity: 1.72,
    sunPos: [-16, 13, 14],
    rimColor: '#7B6B8A',
    rimIntensity: 0.48,
    exposure: 1.0,
    recommendsLantern: false,
  },
  {
    id: 'maghrib',
    label: 'المغرب',
    shortDesc: 'الظل يطول.. ولّع الفانوس',
    windStrength: 1.35,
    background: '#222138',
    fog: '#3D3244',
    fogDensity: 0.0098,
    hemiSky: '#8D7B9B',
    hemiGround: '#523823',
    hemiIntensity: 0.8,
    sunColor: '#E8834E',
    sunIntensity: 1.05,
    sunPos: [-18, 7, 10],
    rimColor: '#5B6891',
    rimIntensity: 0.5,
    exposure: 0.94,
    recommendsLantern: true,
  },
  {
    id: 'layl',
    label: 'الليل',
    shortDesc: 'الفانوس المايل يبيّن حفر الرمل',
    windStrength: 1.65,
    background: '#121829',
    fog: '#172038',
    fogDensity: 0.012,
    hemiSky: '#4B618C',
    hemiGround: '#3E2B19',
    hemiIntensity: 0.58,
    sunColor: '#7F9AC9',
    sunIntensity: 0.48,
    sunPos: [-10, 22, -8],
    rimColor: '#40567D',
    rimIntensity: 0.42,
    exposure: 0.92,
    recommendsLantern: true,
  },
  {
    id: 'fajr',
    label: 'الفجر',
    shortDesc: 'برد الفجر عند القليب المهجور',
    windStrength: 1.25,
    background: '#1F2A44',
    fog: '#293550',
    fogDensity: 0.0092,
    hemiSky: '#98AFD4',
    hemiGround: '#7C5E39',
    hemiIntensity: 1.02,
    sunColor: '#F3D4A4',
    sunIntensity: 1.35,
    sunPos: [14, 15, 10],
    rimColor: '#6682B0',
    rimIntensity: 0.52,
    exposure: 1.0,
    recommendsLantern: true,
  },
];

export interface NoteRecord {
  id: string;
  chapterLabel: string;
  periodLabel: string;
  addedAt: number;
}

export interface GameSnapshot {
  chapter: ChapterId;
  unlockedTrail: boolean;
  unlockedWell: boolean;
  periodIndex: number;
  traceVisibility: number;
  lanternOn: boolean;
  tracks: TrackId[];
  notes: NoteRecord[];
  flags: string[];
  ending: EndingId | null;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const CHAPTER_LABELS: Record<ChapterId, string> = {
  hijra: 'الفصل 1 · الهجرة',
  trail: 'الفصل 2 · المسار',
  well: 'الفصل 3 · القليب',
};

/**
 * حالة لعبة «وسم الرمل»:
 * الفصول الثلاثة، الوقت، ضغط الريح (وضوح الأثر)، الفانوس، الآثار المكتشفة، ودفتر مطر.
 */
export class WasmGameState {
  private chapter: ChapterId = 'hijra';
  private unlockedTrail = true;
  private unlockedWell = false;
  private periodIndex = 0; // الصبح
  private traceVisibility = 100;
  private lanternOn = false;
  private tracks = new Set<TrackId>();
  private notes: NoteRecord[] = [];
  private flags = new Set<string>();
  private ending: EndingId | null = null;

  public getChapter(): ChapterId {
    return this.chapter;
  }

  public setChapter(chapter: ChapterId): void {
    this.chapter = chapter;
    if (chapter === 'trail') {
      this.unlockedTrail = true;
      if (this.periodIndex < 1) {
        this.periodIndex = 1; // العصر
        this.erodeByWind(8);
      }
    } else if (chapter === 'well') {
      this.unlockedWell = true;
      this.periodIndex = 4; // الفجر
      this.lanternOn = true;
    }
  }

  public isTrailUnlocked(): boolean {
    return this.unlockedTrail;
  }

  public isWellUnlocked(): boolean {
    return this.unlockedWell;
  }

  public unlockWell(): void {
    this.unlockedWell = true;
  }

  public getPeriodIndex(): number {
    return this.periodIndex;
  }

  public getPeriodInfo(): TimePeriodInfo {
    return TIME_PERIODS[this.periodIndex] ?? TIME_PERIODS[0];
  }

  public getPeriodById(id: TimePeriodId): TimePeriodInfo {
    return TIME_PERIODS.find((p) => p.id === id) ?? TIME_PERIODS[0];
  }

  public setPeriodById(id: TimePeriodId): TimePeriodInfo {
    const idx = TIME_PERIODS.findIndex((p) => p.id === id);
    if (idx !== -1) this.periodIndex = idx;
    const info = this.getPeriodInfo();
    if (info.recommendsLantern) this.lanternOn = true;
    return info;
  }

  public advanceTimeIfFlagNew(flag: string, erosion: number, nextPeriodId?: TimePeriodId): boolean {
    if (!this.setFlagOnce(flag)) return false;
    this.erodeByWind(erosion);
    if (nextPeriodId) {
      this.setPeriodById(nextPeriodId);
    } else if (this.periodIndex < TIME_PERIODS.length - 1) {
      this.periodIndex += 1;
      if (this.getPeriodInfo().recommendsLantern) this.lanternOn = true;
    }
    if (this.traceVisibility <= 45) {
      this.addNoteOnce('wind_lost_warning');
    }
    return true;
  }

  public erodeByWind(amount: number): number {
    this.traceVisibility = clamp(Math.round(this.traceVisibility - amount), 0, 100);
    return this.traceVisibility;
  }

  public getTraceVisibility(): number {
    return this.traceVisibility;
  }

  /** Effective readability when lantern casts raking light over sand depressions at dusk/night/dawn */
  public getEffectiveVisibility(): number {
    const info = this.getPeriodInfo();
    const lanternBonus = this.lanternOn && info.recommendsLantern ? 18 : this.lanternOn ? 6 : 0;
    return clamp(this.traceVisibility + lanternBonus, 0, 100);
  }

  public isWindErased(): boolean {
    return this.traceVisibility <= 12;
  }

  public isLanternOn(): boolean {
    return this.lanternOn;
  }

  public setLanternOn(on: boolean): void {
    this.lanternOn = on;
  }

  public toggleLantern(): boolean {
    this.lanternOn = !this.lanternOn;
    return this.lanternOn;
  }

  public discoverTrack(id: TrackId): boolean {
    const isNew = !this.tracks.has(id);
    this.tracks.add(id);
    const def = TRACK_EVIDENCE[id];
    this.addNoteOnce(def.noteId);
    if (this.getKeyCluesCount() >= 2) {
      this.unlockedWell = true;
    }
    return isNew;
  }

  public hasTrack(id: TrackId): boolean {
    return this.tracks.has(id);
  }

  public getTracks(): TrackId[] {
    return Array.from(this.tracks);
  }

  public getKeyCluesCount(): number {
    let count = 0;
    for (const id of this.tracks) {
      if (TRACK_EVIDENCE[id]?.isKeyEvidence) count += 1;
    }
    return count;
  }

  public addNoteOnce(noteId: string): boolean {
    if (this.notes.some((n) => n.id === noteId)) return false;
    this.notes.push({
      id: noteId,
      chapterLabel: CHAPTER_LABELS[this.chapter],
      periodLabel: this.getPeriodInfo().label,
      addedAt: Date.now(),
    });
    return true;
  }

  public getNotes(): NoteRecord[] {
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

  public setEnding(ending: EndingId): void {
    this.ending = ending;
  }

  public getEnding(): EndingId | null {
    return this.ending;
  }

  public getStoryVars() {
    return {
      has_camp_tracks: this.tracks.has('camp_tracks'),
      has_two_people: this.tracks.has('two_people_track'),
      has_heavy_step: this.tracks.has('heavy_step_track'),
      has_cloth: this.tracks.has('ramth_cloth'),
      has_ring: this.tracks.has('silver_ring'),
      has_well_sand: this.tracks.has('well_sand'),
      key_clues_count: this.getKeyCluesCount(),
      wind_erased: this.isWindErased(),
      talked_mahra: this.flags.has('talked_mahra'),
      talked_eid: this.flags.has('talked_eid'),
    };
  }

  public serialize(): GameSnapshot {
    return {
      chapter: this.chapter,
      unlockedTrail: this.unlockedTrail,
      unlockedWell: this.unlockedWell,
      periodIndex: this.periodIndex,
      traceVisibility: this.traceVisibility,
      lanternOn: this.lanternOn,
      tracks: Array.from(this.tracks),
      notes: this.notes.map((n) => ({ ...n })),
      flags: Array.from(this.flags),
      ending: this.ending,
    };
  }

  public hydrate(data: Partial<GameSnapshot>): void {
    this.chapter =
      data.chapter === 'trail' || data.chapter === 'well' || data.chapter === 'hijra'
        ? data.chapter
        : 'hijra';
    this.unlockedTrail = Boolean(data.unlockedTrail ?? true);
    this.unlockedWell = Boolean(data.unlockedWell ?? false);
    this.periodIndex =
      typeof data.periodIndex === 'number'
        ? clamp(Math.floor(data.periodIndex), 0, TIME_PERIODS.length - 1)
        : 0;
    this.traceVisibility =
      typeof data.traceVisibility === 'number' ? clamp(Math.round(data.traceVisibility), 0, 100) : 100;
    this.lanternOn = Boolean(data.lanternOn ?? false);
    this.tracks = new Set(Array.isArray(data.tracks) ? data.tracks : []);
    this.notes = Array.isArray(data.notes) ? data.notes.map((n) => ({ ...n })) : [];
    this.flags = new Set(Array.isArray(data.flags) ? data.flags : []);
    this.ending =
      data.ending === 'haq' || data.ending === 'sitr' || data.ending === 'lost' ? data.ending : null;
  }

  public reset(): void {
    this.chapter = 'hijra';
    this.unlockedTrail = true;
    this.unlockedWell = false;
    this.periodIndex = 0;
    this.traceVisibility = 100;
    this.lanternOn = false;
    this.tracks.clear();
    this.notes = [];
    this.flags.clear();
    this.ending = null;
  }
}
