export type CharacterId =
  | 'mutlaq'
  | 'haya'
  | 'sheikh_awwad'
  | 'fuhaid'
  | 'wadha'
  | 'jaber'
  | 'saif';

export type VoiceId =
  | 'alqass'
  | 'alferasa'
  | 'alsalfa'
  | 'alqaseed'
  | 'almuruah'
  | 'aldahaa'
  | 'aljalad'
  | 'alhajis';

export type ClueId =
  | 'bloody_saddle'
  | 'limping_camel_track'
  | 'cold_dallah_ash'
  | 'red_sadu_thread'
  | 'brass_compass'
  | 'rashed_map';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  desire: string;
  secret: string;
  /** Optional glTF model path to replace primitive placeholder later */
  modelPath?: string;
}

export interface ClueDef {
  id: ClueId;
  title: string;
  location: string;
  indicates: string;
  modelPath?: string;
}

export interface VoiceDef {
  id: VoiceId;
  name: string;
  helpsWith: string;
  excessFlaw: string;
  baseLevel: number;
  accentColor: string;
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
      /** Rotation around Y in radians */
      rotationY?: number;
    };

export type PropModelId =
  | 'bait_al_shaar'
  | 'guest_tent'
  | 'firepit'
  | 'overturned_saddle'
  | 'sheikh_awwad'
  | 'carpet_majlis'
  | 'water_jars'
  | 'supply_crates'
  | 'desert_rock'
  | 'awsaj_shrub'
  | 'hitching_post'
  | 'lantern_post'
  | 'stone_wall_low'
  | 'cold_dallah';

export interface ScenePropDef {
  id: string;
  label: string;
  modelId: PropModelId;
  /** Optional glTF override path for future art swap */
  gltfPath?: string;
  x: number;
  z: number;
  y?: number;
  rotationY?: number;
  scale?: number;
  interactable?: boolean;
  /** Non-blocking decorative ground items omit colliders */
  colliders?: ColliderShape[];
}

export interface SceneDef {
  id: string;
  name: string;
  subtitle: string;
  playableBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    cornerRadius?: number;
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
