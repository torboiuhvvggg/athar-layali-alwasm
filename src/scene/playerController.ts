import * as THREE from 'three';
import type { ResolvedCollider, SceneDef, Vec2 } from '../types/game';
import { resolveCirclePosition, resolveTargetPoint } from './collision';
import { PALETTE, createFootprintTexture } from './textures';

interface Footprint {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
}

export interface PlayerStatus {
  x: number;
  z: number;
  isMoving: boolean;
  lastHitLabel: string | null;
}

export interface MatarModelRefs {
  root: THREE.Group;
  body: THREE.Group;
  leftFoot: THREE.Object3D;
  rightFoot: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
}

/**
 * يتحكم في حركة مطر بالضغط على الأرض مع حل التصادم السلس،
 * وحركة ذراعين ورجلين طبيعية، وطبعات أقدام حقيقية (يمين/يسار) تتلاشى بالرمل.
 */
export class PlayerController {
  public readonly radius = 0.44;
  private readonly moveSpeed = 3.85;
  private readonly arrivalThreshold = 0.09;

  private position: Vec2;
  private target: Vec2 | null = null;
  private facingY: number;
  private walkPhase = 0;
  private stepAccum = 0;
  private nextLeftStep = true;
  private stuckTimer = 0;
  private lastHitLabel: string | null = null;

  private readonly markerGroup: THREE.Group;
  private readonly markerRing: THREE.Mesh;
  private readonly markerInner: THREE.Mesh;
  private markerAge = 99;
  private markerWasAdjusted = false;

  private readonly footprints: Footprint[] = [];
  private readonly footprintGeo = new THREE.PlaneGeometry(0.28, 0.52);
  private readonly leftFootTex: THREE.CanvasTexture;
  private readonly rightFootTex: THREE.CanvasTexture;

  constructor(
    private readonly sceneObj: THREE.Scene,
    private readonly model: MatarModelRefs,
    private readonly sceneDef: SceneDef,
    private readonly colliders: ResolvedCollider[]
  ) {
    this.position = { x: sceneDef.playerSpawn.x, z: sceneDef.playerSpawn.z };
    this.facingY = sceneDef.playerSpawn.facingY;
    this.leftFootTex = createFootprintTexture({ foot: 'left' });
    this.rightFootTex = createFootprintTexture({ foot: 'right' });
    this.applyTransform();

    this.markerGroup = new THREE.Group();
    this.markerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.38, 24),
      new THREE.MeshBasicMaterial({
        color: PALETTE.boneWhite,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.markerRing.rotation.x = -Math.PI / 2;

    this.markerInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.08, 12),
      new THREE.MeshBasicMaterial({
        color: PALETTE.saduRed,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.markerInner.rotation.x = -Math.PI / 2;

    this.markerGroup.add(this.markerRing, this.markerInner);
    this.markerGroup.position.y = 0.04;
    this.sceneObj.add(this.markerGroup);
  }

  public setDestination(rawPoint: Vec2): { adjusted: boolean; hitLabel: string | null } {
    const resolved = resolveTargetPoint(
      rawPoint,
      this.radius,
      this.colliders,
      this.sceneDef.playableBounds
    );
    this.target = resolved.pos;
    this.stuckTimer = 0;
    this.markerAge = 0;
    this.markerWasAdjusted = resolved.wasAdjusted;
    this.markerGroup.position.set(resolved.pos.x, 0.04, resolved.pos.z);

    const ringMat = this.markerRing.material as THREE.MeshBasicMaterial;
    ringMat.color.set(resolved.wasAdjusted ? PALETTE.saduRed : PALETTE.boneWhite);
    return { adjusted: resolved.wasAdjusted, hitLabel: resolved.hitLabel };
  }

  public resetPosition(): void {
    this.position = { x: this.sceneDef.playerSpawn.x, z: this.sceneDef.playerSpawn.z };
    this.facingY = this.sceneDef.playerSpawn.facingY;
    this.target = null;
    this.walkPhase = 0;
    this.lastHitLabel = null;
    this.markerAge = 99;
    (this.markerRing.material as THREE.MeshBasicMaterial).opacity = 0;
    (this.markerInner.material as THREE.MeshBasicMaterial).opacity = 0;
    this.model.body.position.y = 0;
    this.model.body.rotation.z = 0;
    this.model.leftFoot.rotation.x = 0;
    this.model.rightFoot.rotation.x = 0;
    if (this.model.leftArm) this.model.leftArm.rotation.x = 0;
    if (this.model.rightArm) this.model.rightArm.rotation.x = -0.35;
    this.applyTransform();
  }

  public setPosition(pos: Vec2): void {
    const safe = resolveCirclePosition(pos, this.radius, this.colliders, this.sceneDef.playableBounds);
    this.position = safe.pos;
    this.target = null;
    this.applyTransform();
  }

  public getPosition(): Vec2 {
    return { ...this.position };
  }

  public getStatus(): PlayerStatus {
    return {
      x: this.position.x,
      z: this.position.z,
      isMoving: this.target !== null,
      lastHitLabel: this.lastHitLabel,
    };
  }

  public update(dt: number, elapsed: number): void {
    if (this.target) {
      const dx = this.target.x - this.position.x;
      const dz = this.target.z - this.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= this.arrivalThreshold) {
        this.target = null;
        this.lastHitLabel = null;
      } else {
        const step = Math.min(dist, this.moveSpeed * dt);
        const dirX = dx / dist;
        const dirZ = dz / dist;

        const prevX = this.position.x;
        const prevZ = this.position.z;
        const solved = resolveCirclePosition(
          { x: prevX + dirX * step, z: prevZ + dirZ * step },
          this.radius,
          this.colliders,
          this.sceneDef.playableBounds
        );

        const movedDist = Math.hypot(solved.pos.x - prevX, solved.pos.z - prevZ);
        this.position = solved.pos;
        this.lastHitLabel = solved.collided ? solved.hitLabel : null;

        const desiredFacing =
          movedDist > 0.002
            ? Math.atan2(solved.pos.x - prevX, solved.pos.z - prevZ)
            : Math.atan2(dirX, dirZ);
        let diffAngle = desiredFacing - this.facingY;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;
        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        this.facingY += diffAngle * Math.min(1, dt * 11);

        if (movedDist < step * 0.14) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 0.28) {
            this.target = null;
            this.stuckTimer = 0;
          }
        } else {
          this.stuckTimer = 0;
          this.walkPhase += movedDist * 5.2;
          this.stepAccum += movedDist;

          if (this.stepAccum >= 0.58) {
            this.stepAccum = 0;
            this.spawnFootprint();
          }
        }

        const swing = Math.sin(this.walkPhase);
        this.model.body.position.y = Math.abs(swing) * 0.075;
        this.model.body.rotation.z = swing * 0.025;
        this.model.leftFoot.rotation.x = swing * 0.42;
        this.model.rightFoot.rotation.x = -swing * 0.42;
        if (this.model.leftArm) this.model.leftArm.rotation.x = -swing * 0.36;
        // Right arm holds the lantern steady with slight natural bob
        if (this.model.rightArm) this.model.rightArm.rotation.x = -0.36 + swing * 0.1;
      }
    } else {
      this.model.body.position.y = THREE.MathUtils.lerp(
        this.model.body.position.y,
        Math.sin(elapsed * 1.9) * 0.014,
        Math.min(1, dt * 8)
      );
      this.model.body.rotation.z = THREE.MathUtils.lerp(this.model.body.rotation.z, 0, Math.min(1, dt * 8));
      this.model.leftFoot.rotation.x = THREE.MathUtils.lerp(this.model.leftFoot.rotation.x, 0, Math.min(1, dt * 8));
      this.model.rightFoot.rotation.x = THREE.MathUtils.lerp(this.model.rightFoot.rotation.x, 0, Math.min(1, dt * 8));
      if (this.model.leftArm) {
        this.model.leftArm.rotation.x = THREE.MathUtils.lerp(this.model.leftArm.rotation.x, 0, Math.min(1, dt * 8));
      }
      if (this.model.rightArm) {
        this.model.rightArm.rotation.x = THREE.MathUtils.lerp(this.model.rightArm.rotation.x, -0.36, Math.min(1, dt * 8));
      }
    }

    this.applyTransform();
    this.updateMarker(dt);
    this.updateFootprints(dt);
  }

  private applyTransform(): void {
    this.model.root.position.set(this.position.x, 0, this.position.z);
    this.model.root.rotation.y = this.facingY;
  }

  private spawnFootprint(): void {
    const isLeft = this.nextLeftStep;
    const side = isLeft ? -0.14 : 0.14;
    this.nextLeftStep = !this.nextLeftStep;

    const fx = this.position.x + Math.cos(this.facingY) * side;
    const fz = this.position.z - Math.sin(this.facingY) * side;

    const mat = new THREE.MeshBasicMaterial({
      map: isLeft ? this.leftFootTex : this.rightFootTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.footprintGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    // Rotate flat plane so toes (+Y on UV) point in Matar's facing direction
    mesh.rotation.z = this.facingY + Math.PI;
    mesh.position.set(fx, 0.02, fz);
    this.sceneObj.add(mesh);

    this.footprints.push({ mesh, age: 0, maxAge: 7.5 });
    if (this.footprints.length > 30) {
      const oldest = this.footprints.shift();
      if (oldest) {
        this.sceneObj.remove(oldest.mesh);
        (oldest.mesh.material as THREE.MeshBasicMaterial).dispose();
      }
    }
  }

  private updateFootprints(dt: number): void {
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const fp = this.footprints[i];
      fp.age += dt;
      if (fp.age >= fp.maxAge) {
        this.sceneObj.remove(fp.mesh);
        (fp.mesh.material as THREE.MeshBasicMaterial).dispose();
        this.footprints.splice(i, 1);
      } else {
        const ratio = 1 - fp.age / fp.maxAge;
        (fp.mesh.material as THREE.MeshBasicMaterial).opacity = 0.78 * ratio;
      }
    }
  }

  private updateMarker(dt: number): void {
    if (this.markerAge > 1.2 && !this.target) return;

    this.markerAge += dt;
    const pulse = this.target
      ? 0.5 + 0.3 * Math.sin(this.markerAge * 6)
      : Math.max(0, 1 - this.markerAge * 1.6);

    const scaleBase = this.markerWasAdjusted ? 0.92 : 1.0;
    const ringScale = scaleBase + Math.min(0.45, this.markerAge * 0.65) * 0.32;
    this.markerRing.scale.setScalar(
      this.target ? scaleBase + Math.sin(this.markerAge * 5) * 0.08 : ringScale
    );
    (this.markerRing.material as THREE.MeshBasicMaterial).opacity = pulse * (this.target ? 0.72 : 0.6);
    (this.markerInner.material as THREE.MeshBasicMaterial).opacity = pulse * 0.75;
  }

  public dispose(): void {
    this.footprintGeo.dispose();
    this.leftFootTex.dispose();
    this.rightFootTex.dispose();
    for (const fp of this.footprints) {
      this.sceneObj.remove(fp.mesh);
      (fp.mesh.material as THREE.MeshBasicMaterial).dispose();
    }
    this.footprints.length = 0;
  }
}
