export type CharacterId = 'matar' | 'salem' | 'sheikh_awwad' | 'mahra' | 'eid';

export type ChapterId = 'hijra' | 'trail' | 'well';

export type TimePeriodId = 'subh' | 'asr' | 'maghrib' | 'layl' | 'fajr';

export type TrackId =
  | 'camp_tracks'
  | 'two_people_track'
  | 'heavy_step_track'
  | 'ramth_cloth'
  | 'silver_ring'
  | 'well_sand';

export type EndingId = 'haq' | 'sitr' | 'lost';

export type DialogueStyle = 'direct' | 'gentle' | 'confront';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  summary: string;
  accentColor: string;
  modelPath?: string;
}

export interface TrackEvidenceDef {
  id: TrackId;
  title: string;
  chapter: ChapterId;
  locationLabel: string;
  depth: string;
  direction: string;
  footInfo: string;
  distance: string;
  age: string;
  summary: string;
  /** Short line comparing what this proves against Salem's claim */
  contradiction?: string;
  /** How much trace detail survives if wind rises strongly */
  minVisibilityToConfirm: number;
  noteId: string;
  /** Optional key evidence required to confront Salem at the well */
  isKeyEvidence: boolean;
}

export interface NoteTemplate {
  id: string;
  title: string;
  category: 'statement' | 'track' | 'contradiction';
  text: string;
  linkedTrackId?: TrackId;
}

export interface Vec2 {
  x: number;
  z: number;
}

export type ColliderShape =
  | {
      kind: 'circle';
      radius: number;
      offsetX?: number;
      offsetZ?: number;
    }
  | {
      kind: 'box';
      halfWidth: number;
      halfDepth: number;
      offsetX?: number;
      offsetZ?: number;
      rotationY?: number;
    };

export type PropModelId =
  | 'bait_al_shaar'
  | 'side_tent'
  | 'firepit'
  | 'carpet_majlis'
  | 'water_jars'
  | 'supply_crates'
  | 'desert_rock'
  | 'ramth_shrub'
  | 'hitching_post'
  | 'lantern_post'
  | 'stone_wall_low'
  | 'npc_salem'
  | 'npc_sheikh_awwad'
  | 'npc_mahra'
  | 'npc_eid'
  | 'track_pair'
  | 'track_heavy'
  | 'clue_cloth'
  | 'clue_ring'
  | 'abandoned_well'
  | 'disturbed_sand'
  | 'trail_signpost'
  | 'camel_resting'
  | 'camel_standing'
  | 'goat_flock'
  | 'desert_palm'
  | 'stone_cairn'
  | 'firewood_stack'
  | 'water_trough';

export interface ScenePropDef {
  id: string;
  label: string;
  modelId: PropModelId;
  gltfPath?: string;
  x: number;
  z: number;
  y?: number;
  rotationY?: number;
  scale?: number;
  interactable?: boolean;
  /** Optional short Arabic hint shown above interactive spots when zoomed in */
  highlight?: boolean;
  colliders?: ColliderShape[];
}

export interface SceneDef {
  id: ChapterId;
  chapterNum: number;
  name: string;
  subtitle: string;
  defaultPeriod: TimePeriodId;
  playableBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  playerSpawn: Vec2 & { facingY: number };
  props: ScenePropDef[];
}

export interface ResolvedCollider {
  id: string;
  label: string;
  shape: ColliderShape;
  worldX: number;
  worldZ: number;
  rotationY: number;
}
