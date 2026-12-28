import { HIJRA_SCENE } from '../data/scenes/hijraScene';
import type { TimePeriodInfo } from '../systems/gameState';
import type { ResolvedCollider, SceneDef, ScenePropDef, Vec2 } from '../types/game';
import { buildWorldColliders, resolveCirclePosition, resolveTargetPoint } from './collision';
import type { PlayerStatus } from './playerController';
import type { SceneCallbacks } from './sheikhTentScene';
import { PALETTE } from './textures';

/**
 * عارض احتياطي Canvas 2D أيزومتري لـ«وسم الرمل»
 * يعمل تلقائيًا إذا لم يتوفر WebGL، ويدعم الفصول الثلاثة والفانوس.
 */
export class SheikhTentCanvas2DFallback {
  private sceneDef: SceneDef = HIJRA_SCENE;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private colliders: ResolvedCollider[] = [];
  private readonly playerRadius = 0.44;
  private readonly moveSpeed = 3.85;

  private position: Vec2 = { x: 0, z: 0 };
  private target: Vec2 | null = null;
  private lastHitLabel: string | null = null;
  private hasMovedOnce = false;
  private showColliders = false;
  private inputBlocked = false;
  private lanternOn = false;
  private tintOverlay = 'rgba(72, 91, 120, 0.08)';
  private zoom = 1.0;
  private markerAge = 99;
  private markerPos: Vec2 = { x: 0, z: 0 };
  private hoveredLabel: string | null = null;

  private width = 390;
  private height = 700;
  private baseScale = 22;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private statusAccum = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly callbacks: SceneCallbacks = {},
    initialScene: SceneDef = HIJRA_SCENE
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.touchAction = 'none';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');
    this.ctx = ctx;

    this.loadChapter(initialScene);
    this.resize();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public loadChapter(nextScene: SceneDef): void {
    this.sceneDef = nextScene;
    this.colliders = buildWorldColliders(nextScene);
    this.position = { x: nextScene.playerSpawn.x, z: nextScene.playerSpawn.z };
    this.target = null;
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.container.clientWidth || window.innerWidth || 390;
    this.height = this.container.clientHeight || window.innerHeight || 700;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const minSide = Math.min(this.width, this.height * 0.9);
    this.baseScale = Math.max(14, Math.min(34, minSide / 24));
  };

  private worldToScreen(x: number, y: number, z: number): { sx: number; sy: number } {
    const scale = this.baseScale * this.zoom;
    const camX = this.position.x * 0.35;
    const camZ = this.position.z * 0.35 - 1.1;
    const dx = x - camX;
    const dz = z - camZ;
    return {
      sx: this.width * 0.5 + (dx - dz) * 0.7071 * scale,
      sy: this.height * 0.52 + ((dx + dz) * 0.42 - y * 0.88) * scale,
    };
  }

  private screenToWorld(sx: number, sy: number): Vec2 {
    const scale = this.baseScale * this.zoom;
    const camX = this.position.x * 0.35;
    const camZ = this.position.z * 0.35 - 1.1;
    const isoX = (sx - this.width * 0.5) / scale;
    const isoY = (sy - this.height * 0.52) / scale;
    return {
      x: isoX / (2 * 0.7071) + isoY / (2 * 0.42) + camX,
      z: isoY / (2 * 0.42) - isoX / (2 * 0.7071) + camZ,
    };
  }

  private findPropAt(pt: Vec2): ScenePropDef | null {
    for (const prop of this.sceneDef.props) {
      if (!prop.interactable) continue;
      if (Math.hypot(pt.x - prop.x, pt.z - prop.z) <= 1.2) return prop;
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.inputBlocked) return;
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = this.findPropAt(pt);
    if (hit) {
      this.callbacks.onSelectProp?.(hit.id);
      return;
    }
    const res = resolveTargetPoint(pt, this.playerRadius, this.colliders, this.sceneDef.playableBounds);
    this.target = res.pos;
    this.markerPos = res.pos;
    this.markerAge = 0;
    if (!this.hasMovedOnce) {
      this.hasMovedOnce = true;
      this.callbacks.onFirstMove?.();
    }
    if (res.wasAdjusted && res.hitLabel) this.callbacks.onAdjustedTarget?.(res.hitLabel);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.inputBlocked) return;
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const label = this.findPropAt(pt)?.label ?? null;
    if (label !== this.hoveredLabel) {
      this.hoveredLabel = label;
      this.callbacks.onHoverProp?.(label);
    }
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('resize', this.resize);
  }

  public setShowColliders(show: boolean): void {
    this.showColliders = show;
  }
  public getShowColliders(): boolean {
    return this.showColliders;
  }
  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
  }
  public setLanternOn(on: boolean): void {
    this.lanternOn = on;
  }
  public getPlayerPosition(): Vec2 {
    return { ...this.position };
  }
  public setPlayerPosition(pos: Vec2): void {
    const safe = resolveCirclePosition(pos, this.playerRadius, this.colliders, this.sceneDef.playableBounds);
    this.position = safe.pos;
    this.target = null;
  }
  public resetViewAndPlayer(): void {
    this.position = { x: this.sceneDef.playerSpawn.x, z: this.sceneDef.playerSpawn.z };
    this.target = null;
    this.zoom = 1.0;
  }
  public adjustZoom(delta: number): void {
    this.zoom = Math.max(0.72, Math.min(1.55, this.zoom + delta));
  }
  public getSceneInfo(): { name: string; subtitle: string } {
    return { name: this.sceneDef.name, subtitle: `${this.sceneDef.subtitle} · وضع خفيف` };
  }
  public applyTimePeriod(info: TimePeriodInfo): void {
    if (info.id === 'subh') this.tintOverlay = 'rgba(220, 232, 245, 0.05)';
    else if (info.id === 'asr') this.tintOverlay = 'rgba(220, 128, 60, 0.16)';
    else if (info.id === 'maghrib') this.tintOverlay = 'rgba(85, 52, 72, 0.25)';
    else if (info.id === 'layl') this.tintOverlay = 'rgba(14, 22, 46, 0.48)';
    else this.tintOverlay = 'rgba(31, 42, 68, 0.22)';
  }

  private getStatus(): PlayerStatus {
    return { x: this.position.x, z: this.position.z, isMoving: this.target !== null, lastHitLabel: this.lastHitLabel };
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.target) {
      const dx = this.target.x - this.position.x;
      const dz = this.target.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.1) this.target = null;
      else {
        const step = Math.min(dist, this.moveSpeed * dt);
        const solved = resolveCirclePosition(
          { x: this.position.x + (dx / dist) * step, z: this.position.z + (dz / dist) * step },
          this.playerRadius,
          this.colliders,
          this.sceneDef.playableBounds
        );
        this.position = solved.pos;
        this.lastHitLabel = solved.collided ? solved.hitLabel : null;
      }
    }
    this.markerAge += dt;
    this.render();
    this.statusAccum += dt;
    if (this.statusAccum >= 0.1) {
      this.statusAccum = 0;
      this.callbacks.onPlayerStatus?.(this.getStatus());
    }
  };

  private render(): void {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle destination marker
    if (this.markerAge < 1.0 || this.target) {
      const mp = this.worldToScreen(this.markerPos.x, 0.03, this.markerPos.z);
      ctx.strokeStyle = PALETTE.boneWhite;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(mp.sx, mp.sy, 10, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const items: Array<{ depth: number; draw: () => void }> = [];
    for (const prop of this.sceneDef.props) {
      items.push({ depth: prop.x + prop.z, draw: () => this.drawProp(prop) });
    }
    items.push({ depth: this.position.x + this.position.z, draw: () => this.drawMatar() });
    items.sort((a, b) => a.depth - b.depth);
    for (const item of items) item.draw();

    ctx.fillStyle = this.tintOverlay;
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.lanternOn) {
      const mp = this.worldToScreen(this.position.x, 0.8, this.position.z);
      const glow = ctx.createRadialGradient(mp.sx, mp.sy, 8, mp.sx, mp.sy, 120 * this.zoom);
      glow.addColorStop(0, 'rgba(255, 198, 105, 0.45)');
      glow.addColorStop(1, 'rgba(255, 198, 105, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mp.sx, mp.sy, 120 * this.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawProp(prop: ScenePropDef): void {
    const ctx = this.ctx;
    const p = this.worldToScreen(prop.x, 0.1, prop.z);
    const s = this.zoom * (prop.scale ?? 1);

    if (prop.modelId === 'bait_al_shaar' || prop.modelId === 'side_tent') {
      ctx.fillStyle = '#241E1A';
      ctx.fillRect(p.sx - (prop.modelId === 'bait_al_shaar' ? 56 : 26) * s, p.sy - 30 * s, (prop.modelId === 'bait_al_shaar' ? 112 : 52) * s, 32 * s);
      ctx.fillStyle = PALETTE.saduRed;
      ctx.fillRect(p.sx - (prop.modelId === 'bait_al_shaar' ? 56 : 26) * s, p.sy - 30 * s, (prop.modelId === 'bait_al_shaar' ? 112 : 52) * s, 5 * s);
    } else if (prop.modelId.startsWith('npc_')) {
      const color = prop.modelId === 'npc_salem' ? '#5C3C24' : prop.modelId === 'npc_mahra' ? '#9C3B2E' : prop.modelId === 'npc_eid' ? '#5B6254' : '#1E1A17';
      this.drawHumanSilhouette(p.sx, p.sy, s, color, prop.modelId === 'npc_mahra' ? '#9C3B2E' : PALETTE.boneWhite);
    } else if (prop.modelId === 'camel_resting' || prop.modelId === 'camel_standing') {
      const legH = prop.modelId === 'camel_standing' ? 14 * s : 3 * s;
      ctx.fillStyle = '#A88255';
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy - legH - 7 * s, 18 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy - legH - 16 * s, 7 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // Neck & head
      ctx.strokeStyle = '#9E784D';
      ctx.lineWidth = 6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.sx + 13 * s, p.sy - legH - 9 * s);
      ctx.lineTo(p.sx + 21 * s, p.sy - legH - 22 * s);
      ctx.stroke();
      ctx.fillStyle = '#8C6842';
      ctx.beginPath();
      ctx.ellipse(p.sx + 24 * s, p.sy - legH - 23 * s, 6 * s, 3.5 * s, 0.2, 0, Math.PI * 2);
      ctx.fill();
      if (prop.modelId === 'camel_standing') {
        ctx.strokeStyle = '#7E5E3C';
        ctx.lineWidth = 3 * s;
        for (const lx of [-10, -4, 7, 12]) {
          ctx.beginPath();
          ctx.moveTo(p.sx + lx * s, p.sy - legH);
          ctx.lineTo(p.sx + lx * s, p.sy + 2 * s);
          ctx.stroke();
        }
      }
    } else if (prop.modelId === 'goat_flock') {
      const offs = [[-12, 2, '#E5DDD0'], [0, -6, '#3D352E'], [13, 3, '#D8CEBF'], [2, 8, '#7A634C']] as const;
      for (const [ox, oz, col] of offs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(p.sx + ox * s, p.sy + oz * s - 4 * s, 7 * s, 4.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.modelId === 'desert_palm') {
      ctx.strokeStyle = '#6A4C32';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.quadraticCurveTo(p.sx + 4 * s, p.sy - 26 * s, p.sx + 2 * s, p.sy - 48 * s);
      ctx.stroke();
      ctx.fillStyle = '#566E43';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(p.sx + 2 * s + Math.cos(a) * 14 * s, p.sy - 48 * s + Math.sin(a) * 8 * s, 14 * s, 4.5 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.modelId === 'stone_cairn') {
      ctx.fillStyle = PALETTE.stoneWarm;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy - i * 6 * s, (10 - i * 2.5) * s, (5 - i) * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.modelId === 'firewood_stack') {
      ctx.strokeStyle = '#5A3E28';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(p.sx - 9 * s, p.sy - 2 * s);
      ctx.lineTo(p.sx + 9 * s, p.sy - 2 * s);
      ctx.moveTo(p.sx - 7 * s, p.sy - 6 * s);
      ctx.lineTo(p.sx + 7 * s, p.sy - 4 * s);
      ctx.stroke();
    } else if (prop.modelId === 'water_trough') {
      ctx.fillStyle = PALETTE.stoneWarm;
      ctx.fillRect(p.sx - 15 * s, p.sy - 6 * s, 30 * s, 10 * s);
      ctx.fillStyle = '#395A6B';
      ctx.fillRect(p.sx - 12 * s, p.sy - 4 * s, 24 * s, 5 * s);
    } else if (prop.modelId === 'abandoned_well') {
      ctx.fillStyle = PALETTE.stoneWarm;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, 26 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0A0B10';
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy - 2 * s, 18 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.modelId === 'track_pair' || prop.modelId === 'track_heavy') {
      const dark = prop.modelId === 'track_heavy' ? 'rgba(92, 54, 30, 0.85)' : 'rgba(92, 66, 42, 0.72)';
      const drawPrint = (ox: number, oy: number) => {
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.ellipse(p.sx + ox * s, p.sy + oy * s + 4 * s, 4 * s, 3 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(p.sx + ox * s, p.sy + oy * s - 3 * s, 4.8 * s, 4.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      drawPrint(-7, -3);
      drawPrint(7, 3);
      if (prop.modelId === 'track_pair') {
        drawPrint(-2, 7);
        drawPrint(11, -5);
      }
    } else if (prop.interactable) {
      ctx.strokeStyle = prop.modelId === 'disturbed_sand' ? PALETTE.saduRed : PALETTE.sand;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, 14 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = prop.modelId === 'ramth_shrub' ? PALETTE.shrubSage : PALETTE.stoneWarm;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, 10 * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawHumanSilhouette(sx: number, sy: number, s: number, cloakColor: string, headColor: string): void {
    const ctx = this.ctx;
    // Ground shadow
    ctx.fillStyle = 'rgba(20, 14, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2 * s, 10 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tapered thobe/cloak
    ctx.fillStyle = cloakColor;
    ctx.beginPath();
    ctx.moveTo(sx - 9 * s, sy);
    ctx.lineTo(sx - 7 * s, sy - 20 * s);
    ctx.quadraticCurveTo(sx, sy - 25 * s, sx + 7 * s, sy - 20 * s);
    ctx.lineTo(sx + 9 * s, sy);
    ctx.closePath();
    ctx.fill();
    // Arms
    ctx.strokeStyle = cloakColor;
    ctx.lineWidth = 3.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 7 * s, sy - 19 * s);
    ctx.lineTo(sx - 10 * s, sy - 9 * s);
    ctx.moveTo(sx + 7 * s, sy - 19 * s);
    ctx.lineTo(sx + 10 * s, sy - 9 * s);
    ctx.stroke();
    // Head drape
    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.arc(sx, sy - 29 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    // Face
    ctx.fillStyle = '#B0825C';
    ctx.beginPath();
    ctx.arc(sx, sy - 28 * s, 3.6 * s, 0, Math.PI);
    ctx.fill();
  }

  private drawMatar(): void {
    const p = this.worldToScreen(this.position.x, 0, this.position.z);
    this.drawHumanSilhouette(p.sx, p.sy, this.zoom, '#3B2F26', PALETTE.saduRed);
  }

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('resize', this.resize);
    this.canvas.remove();
  }
}
