import * as THREE from 'three';
import type { ResolvedCollider, SceneDef, Vec2 } from '../types/game';
import { resolveCirclePosition, resolveTargetPoint } from './collision';
import { PALETTE } from './textures';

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

/**
 * يتحكم في حركة مِطلق بالضغط على الأرض مع حل التصادم السلس وترك أثر أقدام يتلاشى في الرمل.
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
  private readonly footprintGeo = new THREE.PlaneGeometry(0.16, 0.3);

  constructor(
    private readonly sceneObj: THREE.Scene,
    private readonly model: {
      root: THREE.Group;
      body: THREE.Group;
      leftFoot: THREE.Mesh;
      rightFoot: THREE.Mesh;
    },
    private readonly sceneDef: SceneDef,
    private readonly colliders: ResolvedCollider[]
  ) {
    this.position = { x: sceneDef.playerSpawn.x, z: sceneDef.playerSpawn.z };
    this.facingY = sceneDef.playerSpawn.facingY;
    this.applyTransform();

    // Target click ripple marker on sand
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
    this.model.leftFoot.position.z = 0.02;
    this.model.rightFoot.position.z = -0.02;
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

        const desired = {
          x: this.position.x + dirX * step,
          z: this.position.z + dirZ * step,
        };

        const solved = resolveCirclePosition(
          desired,
          this.radius,
          this.colliders,
          this.sceneDef.playableBounds
        );

        const prevX = this.position.x;
        const prevZ = this.position.z;
        const movedDist = Math.hypot(solved.pos.x - prevX, solved.pos.z - prevZ);
        this.position = solved.pos;
        this.lastHitLabel = solved.collided ? solved.hitLabel : null;

        // Smoothly turn Mutlaq toward actual movement direction (or target direction)
        const desiredFacing =
          movedDist > 0.002
            ? Math.atan2(solved.pos.x - prevX, solved.pos.z - prevZ)
            : Math.atan2(dirX, dirZ);
        let diffAngle = desiredFacing - this.facingY;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;
        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        this.facingY += diffAngle * Math.min(1, dt * 11);

        // If blocked straight on against an obstacle for a moment, stop gracefully instead of jittering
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

          // Spawn tracker footprints on sand while moving
          if (this.stepAccum >= 0.62) {
            this.stepAccum = 0;
            this.spawnFootprint();
          }
        }

        // Stride bob and foot swing
        this.model.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.095;
        this.model.body.rotation.z = Math.sin(this.walkPhase) * 0.032;
        this.model.leftFoot.position.z = Math.sin(this.walkPhase) * 0.16;
        this.model.rightFoot.position.z = -Math.sin(this.walkPhase) * 0.16;
      }
    } else {
      // Gentle idle breathing
      this.model.body.position.y = THREE.MathUtils.lerp(
        this.model.body.position.y,
        Math.sin(elapsed * 2.0) * 0.015,
        Math.min(1, dt * 8)
      );
      this.model.body.rotation.z = THREE.MathUtils.lerp(this.model.body.rotation.z, 0, Math.min(1, dt * 8));
      this.model.leftFoot.position.z = THREE.MathUtils.lerp(this.model.leftFoot.position.z, 0.02, Math.min(1, dt * 8));
      this.model.rightFoot.position.z = THREE.MathUtils.lerp(this.model.rightFoot.position.z, -0.02, Math.min(1, dt * 8));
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
    const side = this.nextLeftStep ? -0.13 : 0.13;
    this.nextLeftStep = !this.nextLeftStep;

    const fx = this.position.x + Math.cos(this.facingY) * side;
    const fz = this.position.z - Math.sin(this.facingY) * side;

    const mat = new THREE.MeshBasicMaterial({
      color: PALETTE.sandShadow,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.footprintGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -this.facingY;
    mesh.position.set(fx, 0.016, fz);
    this.sceneObj.add(mesh);

    this.footprints.push({ mesh, age: 0, maxAge: 5.5 });
    if (this.footprints.length > 26) {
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
        (fp.mesh.material as THREE.MeshBasicMaterial).opacity = 0.42 * ratio;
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
    this.markerRing.scale.setScalar(this.target ? scaleBase + Math.sin(this.markerAge * 5) * 0.08 : ringScale);
    (this.markerRing.material as THREE.MeshBasicMaterial).opacity = pulse * (this.target ? 0.72 : 0.6);
    (this.markerInner.material as THREE.MeshBasicMaterial).opacity = pulse * 0.75;
  }

  public dispose(): void {
    this.footprintGeo.dispose();
    for (const fp of this.footprints) {
      this.sceneObj.remove(fp.mesh);
      (fp.mesh.material as THREE.MeshBasicMaterial).dispose();
    }
    this.footprints.length = 0;
  }
}
