import { SHEIKH_TENT_SCENE } from '../data/scenes/sheikhTent';
import type { ResolvedCollider, SceneDef, ScenePropDef, Vec2 } from '../types/game';
import { buildWorldColliders, resolveCirclePosition, resolveTargetPoint } from './collision';
import type { PlayerStatus } from './playerController';
import type { SceneCallbacks } from './sheikhTentScene';
import { PALETTE } from './textures';

interface Footprint2D {
  x: number;
  z: number;
  angle: number;
  age: number;
  maxAge: number;
}

/**
 * عارض احتياطي ثنائي الأبعاد أيزومتري (Canvas 2D)
 * يعمل تلقائيًا إذا لم يكن WebGL متاحًا أو تعطّل داخل متصفح/عارض الهاتف.
 * يستخدم نفس بيانات المشهد ونفس محرك التصادم تمامًا.
 */
export class SheikhTentCanvas2DFallback {
  private readonly sceneDef: SceneDef = SHEIKH_TENT_SCENE;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly colliders: ResolvedCollider[];
  private readonly playerRadius = 0.44;
  private readonly moveSpeed = 3.85;

  private position: Vec2;
  private target: Vec2 | null = null;
  private facingY: number;
  private walkPhase = 0;
  private stepAccum = 0;
  private lastHitLabel: string | null = null;
  private hasMovedOnce = false;
  private showColliders = false;
  private zoom = 1.0;
  private markerAge = 99;
  private markerAdjusted = false;
  private markerPos: Vec2 = { x: 0, z: 0 };
  private footprints: Footprint2D[] = [];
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
    private readonly callbacks: SceneCallbacks = {}
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.touchAction = 'none';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }
    this.ctx = ctx;

    this.colliders = buildWorldColliders(this.sceneDef);
    this.position = { x: this.sceneDef.playerSpawn.x, z: this.sceneDef.playerSpawn.z };
    this.facingY = this.sceneDef.playerSpawn.facingY;

    this.resize();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.container.clientWidth || window.innerWidth || 390;
    this.height = this.container.clientHeight || window.innerHeight || 700;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Ensure full playable width fits comfortably on both portrait phones and desktop
    const minSide = Math.min(this.width, this.height * 0.9);
    this.baseScale = Math.max(14, Math.min(34, minSide / 24));
  };

  /** True isometric projection matching the Three.js OrthographicCamera angle */
  private worldToScreen(x: number, y: number, z: number): { sx: number; sy: number } {
    const scale = this.baseScale * this.zoom;
    const camX = this.position.x * 0.35;
    const camZ = this.position.z * 0.35 - 1.1;
    const dx = x - camX;
    const dz = z - camZ;

    // 45° rotated isometric axes matching (1, 1, 1) camera offset
    const isoX = (dx - dz) * 0.7071;
    const isoY = (dx + dz) * 0.42 - y * 0.88;
    return {
      sx: this.width * 0.5 + isoX * scale,
      sy: this.height * 0.52 + isoY * scale,
    };
  }

  private screenToWorld(sx: number, sy: number): Vec2 {
    const scale = this.baseScale * this.zoom;
    const camX = this.position.x * 0.35;
    const camZ = this.position.z * 0.35 - 1.1;
    const isoX = (sx - this.width * 0.5) / scale;
    const isoY = (sy - this.height * 0.52) / scale;
    const dx = isoX / (2 * 0.7071) + isoY / (2 * 0.42);
    const dz = isoY / (2 * 0.42) - isoX / (2 * 0.7071);
    return { x: dx + camX, z: dz + camZ };
  }

  private inputBlocked = false;
  private tintOverlay = 'rgba(31, 42, 68, 0.06)';

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
  }

  public getPlayerPosition(): Vec2 {
    return { ...this.position };
  }

  public setPlayerPosition(pos: Vec2): void {
    const safe = resolveCirclePosition(pos, this.playerRadius, this.colliders, this.sceneDef.playableBounds);
    this.position = safe.pos;
    this.target = null;
  }

  public applyTimePeriod(info: { id: string }): void {
    if (info.id === 'duha') this.tintOverlay = 'rgba(255, 241, 207, 0.08)';
    else if (info.id === 'asr') this.tintOverlay = 'rgba(220, 128, 60, 0.16)';
    else if (info.id === 'layl') this.tintOverlay = 'rgba(15, 24, 52, 0.36)';
    else this.tintOverlay = 'rgba(31, 42, 68, 0.08)';
  }

  private findPropAt(pt: Vec2): { id: string; label: string } | null {
    for (const col of this.colliders) {
      if (col.shape.kind === 'circle') {
        const d = Math.hypot(pt.x - col.worldX, pt.z - col.worldZ);
        if (d <= col.shape.radius + 0.35) {
          return { id: col.id.replace(/_c\d+$/, ''), label: col.label };
        }
      } else {
        const cos = Math.cos(col.rotationY);
        const sin = Math.sin(col.rotationY);
        const dx = pt.x - col.worldX;
        const dz = pt.z - col.worldZ;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        if (
          Math.abs(lx) <= col.shape.halfWidth + 0.35 &&
          Math.abs(lz) <= col.shape.halfDepth + 0.35
        ) {
          return { id: col.id.replace(/_c\d+$/, ''), label: col.label };
        }
      }
    }
    return null;
  }

  private static readonly INTERACTIVE_PROPS = new Set([
    'sheikh_awwad_npc',
    'overturned_saddle_clue',
    'cold_dallah_spot',
    'guest_tent_west',
    'water_jars_west',
    'awsaj_1',
  ]);

  private onPointerDown = (e: PointerEvent): void => {
    if (this.inputBlocked) return;
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = this.findPropAt(pt);
    if (hit && SheikhTentCanvas2DFallback.INTERACTIVE_PROPS.has(hit.id)) {
      this.callbacks.onSelectProp?.(hit.id);
      return;
    }

    const res = resolveTargetPoint(pt, this.playerRadius, this.colliders, this.sceneDef.playableBounds);
    this.target = res.pos;
    this.markerPos = res.pos;
    this.markerAge = 0;
    this.markerAdjusted = res.wasAdjusted;
    if (!this.hasMovedOnce) {
      this.hasMovedOnce = true;
      this.callbacks.onFirstMove?.();
    }
    if (res.wasAdjusted && res.hitLabel) {
      this.callbacks.onAdjustedTarget?.(res.hitLabel);
    }
    if (hit) this.callbacks.onHoverProp?.(hit.label);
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

  public resetViewAndPlayer(): void {
    this.position = { x: this.sceneDef.playerSpawn.x, z: this.sceneDef.playerSpawn.z };
    this.facingY = this.sceneDef.playerSpawn.facingY;
    this.target = null;
    this.zoom = 1.0;
    this.markerAge = 99;
    this.lastHitLabel = null;
  }

  public adjustZoom(delta: number): void {
    this.zoom = Math.max(0.72, Math.min(1.55, this.zoom + delta));
  }

  public getSceneInfo(): { name: string; subtitle: string } {
    return { name: this.sceneDef.name, subtitle: `${this.sceneDef.subtitle} · وضع خفيف` };
  }

  private getStatus(): PlayerStatus {
    return {
      x: this.position.x,
      z: this.position.z,
      isMoving: this.target !== null,
      lastHitLabel: this.lastHitLabel,
    };
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.update(dt);
    this.render();

    this.statusAccum += dt;
    if (this.statusAccum >= 0.1) {
      this.statusAccum = 0;
      this.callbacks.onPlayerStatus?.(this.getStatus());
    }
  };

  private update(dt: number): void {
    if (this.target) {
      const dx = this.target.x - this.position.x;
      const dz = this.target.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.1) {
        this.target = null;
        this.lastHitLabel = null;
      } else {
        const step = Math.min(dist, this.moveSpeed * dt);
        const prevX = this.position.x;
        const prevZ = this.position.z;
        const solved = resolveCirclePosition(
          { x: prevX + (dx / dist) * step, z: prevZ + (dz / dist) * step },
          this.playerRadius,
          this.colliders,
          this.sceneDef.playableBounds
        );
        const moved = Math.hypot(solved.pos.x - prevX, solved.pos.z - prevZ);
        this.position = solved.pos;
        this.lastHitLabel = solved.collided ? solved.hitLabel : null;
        if (moved > 0.002) {
          this.facingY = Math.atan2(solved.pos.x - prevX, solved.pos.z - prevZ);
          this.walkPhase += moved * 5.2;
          this.stepAccum += moved;
          if (this.stepAccum >= 0.65) {
            this.stepAccum = 0;
            this.footprints.push({ x: prevX, z: prevZ, angle: this.facingY, age: 0, maxAge: 5.0 });
            if (this.footprints.length > 20) this.footprints.shift();
          }
        } else {
          this.target = null;
        }
      }
    }

    this.markerAge += dt;
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      this.footprints[i].age += dt;
      if (this.footprints[i].age >= this.footprints[i].maxAge) this.footprints.splice(i, 1);
    }
  }

  private drawIsoQuad(pts: Array<[number, number, number]>, fill: string, stroke?: string): void {
    const ctx = this.ctx;
    ctx.beginPath();
    pts.forEach(([x, y, z], i) => {
      const p = this.worldToScreen(x, y, z);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#8E7857');
    grad.addColorStop(0.28, PALETTE.sandDark);
    grad.addColorStop(0.68, PALETTE.sand);
    grad.addColorStop(1, '#AE8D5A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle wind ripples across desert sand
    ctx.strokeStyle = 'rgba(130, 96, 52, 0.16)';
    ctx.lineWidth = 2;
    for (let y = 20; y < this.height; y += 34) {
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 28) {
        const wy = y + Math.sin(x * 0.015 + y * 0.02) * 8;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Carpet (always beneath characters)
    this.drawIsoQuad(
      [
        [-3.9, 0.02, -4.95],
        [3.9, 0.02, -4.95],
        [3.9, 0.02, -1.65],
        [-3.9, 0.02, -1.65],
      ],
      PALETTE.saduRed,
      PALETTE.baitBlack
    );
    this.drawIsoQuad(
      [
        [-3.2, 0.03, -4.55],
        [3.2, 0.03, -4.55],
        [3.2, 0.03, -2.05],
        [-3.2, 0.03, -2.05],
      ],
      '#241E1B',
      PALETTE.boneWhite
    );

    // Footprints
    for (const fp of this.footprints) {
      const p = this.worldToScreen(fp.x, 0.02, fp.z);
      ctx.fillStyle = `rgba(98, 70, 38, ${(1 - fp.age / fp.maxAge) * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, 4.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Destination ripple marker
    if (this.markerAge < 1.2 || this.target) {
      const p = this.worldToScreen(this.markerPos.x, 0.03, this.markerPos.z);
      const r = 10 + Math.sin(this.elapsed * 6) * 2.5;
      ctx.strokeStyle = this.markerAdjusted ? PALETTE.saduRed : PALETTE.boneWhite;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, r, r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Depth-sorted props + Mutlaq
    const items: Array<{ depth: number; draw: () => void }> = [];
    for (const prop of this.sceneDef.props) {
      if (prop.modelId === 'carpet_majlis') continue;
      items.push({
        depth: prop.x + prop.z,
        draw: () => this.drawProp(prop),
      });
    }
    items.push({
      depth: this.position.x + this.position.z,
      draw: () => this.drawMutlaq(),
    });
    items.sort((a, b) => a.depth - b.depth);
    for (const item of items) item.draw();

    // Subtle time-of-day mood tint matching Three.js lighting periods
    ctx.fillStyle = this.tintOverlay;
    ctx.fillRect(0, 0, this.width, this.height);

    // Optional debug collision outlines
    if (this.showColliders) this.drawColliders();
  }

  private drawProp(prop: ScenePropDef): void {
    const ctx = this.ctx;
    const x = prop.x;
    const z = prop.z;
    switch (prop.modelId) {
      case 'bait_al_shaar': {
        this.drawIsoQuad(
          [[x - 5.1, 0, z - 2], [x + 5.1, 0, z - 2], [x + 5.1, 2.3, z - 2], [x - 5.1, 2.3, z - 2]],
          '#1E1A17',
          '#120E0B'
        );
        this.drawIsoQuad(
          [[x - 5.4, 2.2, z - 2.2], [x + 5.4, 2.2, z - 2.2], [x + 5.4, 3.4, z + 0.1], [x - 5.4, 3.4, z + 0.1]],
          '#2A231E',
          '#120E0B'
        );
        this.drawIsoQuad(
          [[x - 5.4, 3.4, z + 0.1], [x + 5.4, 3.4, z + 0.1], [x + 5.4, 2.35, z + 2.7], [x - 5.4, 2.35, z + 2.7]],
          '#221C18',
          '#120E0B'
        );
        this.drawIsoQuad(
          [[x - 5.4, 2.35, z + 2.7], [x + 5.4, 2.35, z + 2.7], [x + 5.4, 2.02, z + 2.7], [x - 5.4, 2.02, z + 2.7]],
          PALETTE.saduRed,
          PALETTE.boneWhite
        );
        break;
      }
      case 'guest_tent': {
        this.drawIsoQuad(
          [[x - 1.9, 0, z + 1.4], [x + 1.9, 0, z + 1.4], [x + 1.9, 1.7, z + 1.4], [x - 1.9, 1.7, z + 1.4]],
          '#241E1A',
          '#120E0B'
        );
        this.drawIsoQuad(
          [[x - 2.1, 1.7, z - 1.6], [x + 2.1, 1.7, z - 1.6], [x + 2.1, 1.7, z + 1.6], [x - 2.1, 1.7, z + 1.6]],
          '#2E2620',
          PALETTE.saduRed
        );
        break;
      }
      case 'firepit': {
        const p = this.worldToScreen(x, 0, z);
        const flicker = Math.sin(this.elapsed * 9) * 3;
        const glow = ctx.createRadialGradient(p.sx, p.sy, 4, p.sx, p.sy, 48 * this.zoom);
        glow.addColorStop(0, 'rgba(246, 180, 78, 0.55)');
        glow.addColorStop(1, 'rgba(246, 180, 78, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 48 * this.zoom, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = PALETTE.stoneWarm;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, 19 * this.zoom, 11 * this.zoom, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.inkLine;
        ctx.stroke();

        ctx.fillStyle = PALETTE.emberOrange;
        ctx.beginPath();
        ctx.moveTo(p.sx - 8 * this.zoom, p.sy);
        ctx.lineTo(p.sx, p.sy - (20 + flicker) * this.zoom);
        ctx.lineTo(p.sx + 8 * this.zoom, p.sy);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'overturned_saddle': {
        const p = this.worldToScreen(x, 0.1, z);
        ctx.strokeStyle = 'rgba(156, 59, 46, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy + 4, 20 * this.zoom, 11 * this.zoom, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#6F261C';
        ctx.beginPath();
        ctx.ellipse(p.sx - 6, p.sy + 3, 7 * this.zoom, 4 * this.zoom, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.woodMid;
        ctx.fillRect(p.sx - 10 * this.zoom, p.sy - 8 * this.zoom, 20 * this.zoom, 10 * this.zoom);
        ctx.strokeStyle = PALETTE.inkLine;
        ctx.strokeRect(p.sx - 10 * this.zoom, p.sy - 8 * this.zoom, 20 * this.zoom, 10 * this.zoom);
        break;
      }
      case 'sheikh_awwad': {
        this.drawFigure(x, z, PALETTE.baitBlack, PALETTE.boneWhite, true);
        break;
      }
      default: {
        const p = this.worldToScreen(x, 0.15, z);
        ctx.fillStyle = prop.modelId === 'awsaj_shrub' ? PALETTE.shrubSage : prop.modelId === 'water_jars' ? '#A56A43' : PALETTE.stoneWarm;
        const r = prop.modelId === 'desert_rock' ? 14 * (prop.scale ?? 1) : 10 * (prop.scale ?? 1);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, r * this.zoom, r * 0.65 * this.zoom, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(26,20,16,0.5)';
        ctx.stroke();
      }
    }
  }

  private drawFigure(x: number, z: number, cloak: string, ghutra: string, hasStaff: boolean): void {
    const ctx = this.ctx;
    const p = this.worldToScreen(x, 0, z);
    const s = this.zoom;
    const bob = cloak === '#3B2F26' && this.target ? Math.abs(Math.sin(this.walkPhase)) * 3 * s : 0;

    // Shadow
    ctx.fillStyle = 'rgba(26, 20, 16, 0.35)';
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy + 2, 10 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thobe
    ctx.fillStyle = PALETTE.boneWhite;
    ctx.beginPath();
    ctx.roundRect(p.sx - 7 * s, p.sy - 26 * s - bob, 14 * s, 26 * s, 5 * s);
    ctx.fill();

    // Cloak
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.roundRect(p.sx - 8.5 * s, p.sy - 25 * s - bob, 17 * s, 21 * s, 5 * s);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkLine;
    ctx.stroke();

    // Head & ghutra
    ctx.fillStyle = ghutra;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy - 30 * s - bob, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.baitBlack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy - 32 * s - bob, 5.5 * s, 2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (hasStaff) {
      ctx.strokeStyle = PALETTE.woodMid;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p.sx + 10 * s, p.sy);
      ctx.lineTo(p.sx + 10 * s, p.sy - 28 * s);
      ctx.stroke();
    }
  }

  private drawMutlaq(): void {
    this.drawFigure(this.position.x, this.position.z, '#3B2F26', PALETTE.saduRed, false);
  }

  private drawColliders(): void {
    const ctx = this.ctx;
    ctx.strokeStyle = '#E85B48';
    ctx.lineWidth = 1.4;
    for (const col of this.colliders) {
      if (col.shape.kind === 'circle') {
        const p = this.worldToScreen(col.worldX, 0.04, col.worldZ);
        const r = col.shape.radius * this.baseScale * this.zoom * 0.7;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, r, r * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const hw = col.shape.halfWidth;
        const hd = col.shape.halfDepth;
        const cos = Math.cos(col.rotationY);
        const sin = Math.sin(col.rotationY);
        const corners: Array<[number, number]> = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
        ctx.beginPath();
        corners.forEach(([lx, lz], i) => {
          const p = this.worldToScreen(
            col.worldX + lx * cos + lz * sin,
            0.04,
            col.worldZ - lx * sin + lz * cos
          );
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        });
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('resize', this.resize);
    this.canvas.remove();
  }
}
