import * as THREE from 'three';
import { SHEIKH_TENT_SCENE } from '../data/scenes/sheikhTent';
import type { ResolvedCollider, SceneDef } from '../types/game';
import {
  buildMutlaqCharacter,
  buildPropAsset,
  createSharedMaterials,
  type AnimatedAssetHandle,
} from './assetRegistry';
import type { TimePeriodInfo } from '../systems/gameState';
import { buildWorldColliders } from './collision';
import { PlayerController, type PlayerStatus } from './playerController';
import { PALETTE, createSandTexture } from './textures';

export interface SceneCallbacks {
  onHoverProp?: (label: string | null) => void;
  onSelectProp?: (propId: string) => void;
  onFirstMove?: () => void;
  onPlayerStatus?: (status: PlayerStatus) => void;
  onAdjustedTarget?: (hitLabel: string | null) => void;
}

/**
 * مشهد «بيت الشيخ» بكاميرا أيزومترية ثابتة (OrthographicCamera) تتبع مِطلق بسلاسة.
 */
export class SheikhTentScene {
  private readonly sceneDef: SceneDef = SHEIKH_TENT_SCENE;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly fog: THREE.FogExp2;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly camera: THREE.OrthographicCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();

  private readonly groundPlane: THREE.Mesh;
  private readonly pickableMeshes: THREE.Object3D[] = [];
  private readonly colliders: ResolvedCollider[];
  private readonly debugGroup = new THREE.Group();
  private readonly animatedAssets: AnimatedAssetHandle[] = [];
  private readonly player: PlayerController;
  private readonly playerColliderRing: THREE.LineLoop;

  private readonly cameraOffset = new THREE.Vector3(28, 31, 28);
  private readonly cameraTarget = new THREE.Vector3();
  private readonly desiredTarget = new THREE.Vector3();
  private zoom = 1.0;
  private readonly baseFrustumSize = 16.4;

  private readonly dustPoints: THREE.Points;
  private readonly clock = new THREE.Clock();
  private rafId: number | null = null;
  private hasMovedOnce = false;
  private lastHoveredLabel: string | null = null;
  private statusEmitAccum = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly callbacks: SceneCallbacks = {}
  ) {
    const initialW = container.clientWidth || window.innerWidth || 390;
    const initialH = Math.max(1, container.clientHeight || window.innerHeight || 700);
    const isSmallScreen = initialW < 768;

    // Renderer setup (mobile WebView friendly)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(initialW, initialH);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);

    // Scene atmosphere: winter overcast indigo night/dawn mist fading into horizon
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.indigoNight);
    this.fog = new THREE.FogExp2('#242E47', 0.0085);
    this.scene.fog = this.fog;

    // Orthographic isometric camera (auto-adapts width on portrait phones)
    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 220);
    this.updateCameraFrustum();

    const spawn = this.sceneDef.playerSpawn;
    this.cameraTarget.set(spawn.x, 0.5, spawn.z - 2.1);
    this.camera.position.copy(this.cameraTarget).add(this.cameraOffset);
    this.camera.lookAt(this.cameraTarget);

    // Lighting: cool overcast sky ambient + soft warm dawn key + gentle rim
    this.hemiLight = new THREE.HemisphereLight('#9AB0D4', '#8A673D', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#F7DFB3', 1.55);
    this.sunLight.position.set(14, 22, 10);
    this.sunLight.castShadow = true;
    const shadowSize = isSmallScreen ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 55;
    const sc = 16;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#6A86B5', 0.55);
    this.rimLight.position.set(-14, 10, -12);
    this.scene.add(this.rimLight);

    // Shared materials
    const mats = createSharedMaterials();

    // Continuous sculpted sand ground with rolling dunes framing the flat playable courtyard
    const sandTex = createSandTexture();
    const groundMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundGeo = new THREE.PlaneGeometry(136, 136, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);

    const posAttr = groundGeo.getAttribute('position') as THREE.BufferAttribute;
    const b = this.sceneDef.playableBounds;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      // Distance outside the flat playable clearing rectangle
      const dx = Math.max(0, Math.max(b.minX - 0.8 - x, x - (b.maxX + 0.8)));
      const dz = Math.max(0, Math.max(b.minZ - 0.8 - z, z - (b.maxZ + 0.8)));
      const outDist = Math.hypot(dx, dz);

      if (outDist > 0) {
        const ramp = Math.min(1, outDist / 8.5);
        const smooth = ramp * ramp * (3 - 2 * ramp);
        const ridge =
          Math.sin(x * 0.21 + z * 0.14) * 1.15 +
          Math.cos(z * 0.24 - x * 0.11) * 0.85 +
          1.45;
        // Keep foreground slightly lower so dunes frame instead of blocking Mutlaq
        const fgWeight = z > 10 ? 0.55 : 1.0;
        posAttr.setY(i, smooth * ridge * fgWeight);
      }
    }
    groundGeo.computeVertexNormals();

    this.groundPlane = new THREE.Mesh(groundGeo, groundMat);
    this.groundPlane.receiveShadow = true;
    this.groundPlane.name = 'ground_sand';
    this.scene.add(this.groundPlane);

    this.buildPlayableBorderLine();
    this.buildStoryTrailHints();

    // Subtle wind-swept dust motes
    this.dustPoints = this.buildDustParticles();
    this.scene.add(this.dustPoints);

    // Build all scene props from separated data definition
    for (const prop of this.sceneDef.props) {
      const handle = buildPropAsset(prop.modelId, mats);
      handle.group.position.set(prop.x, prop.y ?? 0, prop.z);
      handle.group.rotation.y = prop.rotationY ?? 0;
      if (prop.scale && prop.scale !== 1) {
        handle.group.scale.setScalar(prop.scale);
      }
      handle.group.name = prop.id;
      handle.group.userData = { label: prop.label, propId: prop.id };

      handle.group.traverse((child) => {
        if (child instanceof THREE.Mesh && prop.modelId !== 'carpet_majlis') {
          child.userData.label = prop.label;
          child.userData.propId = prop.id;
          this.pickableMeshes.push(child);
        }
      });

      this.scene.add(handle.group);
      this.animatedAssets.push(handle);
    }

    // Colliders & debug wireframe overlay
    this.colliders = buildWorldColliders(this.sceneDef);
    this.buildColliderDebugMeshes();
    this.debugGroup.visible = false;
    this.scene.add(this.debugGroup);

    // Player character (مِطلق)
    const mutlaqModel = buildMutlaqCharacter(mats);
    this.scene.add(mutlaqModel.root);
    this.player = new PlayerController(this.scene, mutlaqModel, this.sceneDef, this.colliders);

    // Debug ring around Mutlaq
    const ringPts: THREE.Vector3[] = [];
    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * this.player.radius, 0.08, Math.sin(a) * this.player.radius));
    }
    this.playerColliderRing = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: PALETTE.boneWhite })
    );
    this.debugGroup.add(this.playerColliderRing);

    // Events
    this.bindEvents();
    this.animate();
  }

  private buildPlayableBorderLine(): void {
    // Subtle inlaid compass stone border marking playable clearing gently
    const b = this.sceneDef.playableBounds;
    const pts = [
      new THREE.Vector3(b.minX, 0.025, b.minZ),
      new THREE.Vector3(b.maxX, 0.025, b.minZ),
      new THREE.Vector3(b.maxX, 0.025, b.maxZ),
      new THREE.Vector3(b.minX, 0.025, b.maxZ),
      new THREE.Vector3(b.minX, 0.025, b.minZ),
    ];
    const borderLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: PALETTE.sandShadow, transparent: true, opacity: 0.25 })
    );
    this.scene.add(borderLine);
  }

  /** Faint track prints leading east from the overturned saddle toward the red dune */
  private buildStoryTrailHints(): void {
    const geo = new THREE.PlaneGeometry(0.2, 0.34);
    const mat = new THREE.MeshBasicMaterial({
      color: PALETTE.sandShadow,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const track = new THREE.Mesh(geo, mat);
      track.rotation.x = -Math.PI / 2;
      track.rotation.z = -1.2;
      const offset = i % 2 === 0 ? -0.14 : 0.14;
      track.position.set(2.2 + i * 0.72, 0.014, 2.35 + i * 0.22 + offset);
      this.scene.add(track);
    }
  }

  private buildDustParticles(): THREE.Points {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = 0.4 + Math.random() * 4.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: PALETTE.boneWhite,
      size: 0.085,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private buildColliderDebugMeshes(): void {
    const colliderMat = new THREE.LineBasicMaterial({ color: '#E85B48' });
    const boundsMat = new THREE.LineBasicMaterial({ color: PALETTE.boneWhite });

    // Playable bounds outline
    const b = this.sceneDef.playableBounds;
    const boundPts = [
      new THREE.Vector3(b.minX, 0.12, b.minZ),
      new THREE.Vector3(b.maxX, 0.12, b.minZ),
      new THREE.Vector3(b.maxX, 0.12, b.maxZ),
      new THREE.Vector3(b.minX, 0.12, b.maxZ),
      new THREE.Vector3(b.minX, 0.12, b.minZ),
    ];
    this.debugGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(boundPts), boundsMat));

    // Obstacle shapes
    for (const col of this.colliders) {
      if (col.shape.kind === 'circle') {
        const pts: THREE.Vector3[] = [];
        const segs = 28;
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pts.push(
            new THREE.Vector3(
              col.worldX + Math.cos(a) * col.shape.radius,
              0.1,
              col.worldZ + Math.sin(a) * col.shape.radius
            )
          );
        }
        this.debugGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), colliderMat));
      } else {
        const hw = col.shape.halfWidth;
        const hd = col.shape.halfDepth;
        const localCorners: Array<[number, number]> = [
          [-hw, -hd],
          [hw, -hd],
          [hw, hd],
          [-hw, hd],
          [-hw, -hd],
        ];
        const cos = Math.cos(col.rotationY);
        const sin = Math.sin(col.rotationY);
        const pts = localCorners.map(([lx, lz]) => {
          const wx = col.worldX + lx * cos + lz * sin;
          const wz = col.worldZ - lx * sin + lz * cos;
          return new THREE.Vector3(wx, 0.1, wz);
        });
        this.debugGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), colliderMat));
      }
    }
  }

  public setShowColliders(show: boolean): void {
    this.debugGroup.visible = show;
  }

  public getShowColliders(): boolean {
    return this.debugGroup.visible;
  }

  public resetViewAndPlayer(): void {
    this.player.resetPosition();
    this.zoom = 1.0;
    this.updateCameraFrustum();
  }

  public adjustZoom(delta: number): void {
    this.zoom = THREE.MathUtils.clamp(this.zoom + delta, 0.72, 1.55);
    this.updateCameraFrustum();
  }

  public getSceneInfo(): { name: string; subtitle: string } {
    return { name: this.sceneDef.name, subtitle: this.sceneDef.subtitle };
  }

  private updateCameraFrustum(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    const baseHalfH = (this.baseFrustumSize / this.zoom) / 2;
    // On narrow/portrait viewports (e.g. iPhone), widen frustum so the tent & courtyard stay in frame
    const minWorldWidth = 21.8 / this.zoom;
    const portraitHalfH = minWorldWidth / (2 * aspect);
    const halfH = Math.max(baseHalfH, portraitHalfH);
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
  }

  private updatePointer(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private inputBlocked = false;

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
  }

  public getPlayerPosition(): { x: number; z: number } {
    return this.player.getPosition();
  }

  public setPlayerPosition(pos: { x: number; z: number }): void {
    this.player.setPosition(pos);
  }

  public applyTimePeriod(info: TimePeriodInfo): void {
    this.scene.background = new THREE.Color(info.background);
    this.fog.color.set(info.fog);
    this.fog.density = info.fogDensity;
    this.hemiLight.color.set(info.hemiSky);
    this.hemiLight.groundColor.set(info.hemiGround);
    this.hemiLight.intensity = info.hemiIntensity;
    this.sunLight.color.set(info.sunColor);
    this.sunLight.intensity = info.sunIntensity;
    this.sunLight.position.set(info.sunPos[0], info.sunPos[1], info.sunPos[2]);
    this.rimLight.color.set(info.rimColor);
    this.rimLight.intensity = info.rimIntensity;
    this.renderer.toneMappingExposure = info.exposure;
  }

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (this.inputBlocked) return;
    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObjects(this.pickableMeshes, false);
    const label = hits.length > 0 ? (hits[0].object.userData.label as string | undefined) ?? null : null;

    if (label !== this.lastHoveredLabel) {
      this.lastHoveredLabel = label;
      this.callbacks.onHoverProp?.(label);
    }
    this.renderer.domElement.style.cursor = label ? 'pointer' : 'crosshair';
  };

  private static readonly INTERACTIVE_PROPS = new Set([
    'sheikh_awwad_npc',
    'overturned_saddle_clue',
    'cold_dallah_spot',
    'guest_tent_west',
    'water_jars_west',
    'awsaj_1',
  ]);

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.inputBlocked) return;
    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // Check if the player tapped an interactive story prop directly
    const propHits = this.raycaster.intersectObjects(this.pickableMeshes, false);
    if (propHits.length > 0) {
      const propId = propHits[0].object.userData.propId as string | undefined;
      if (propId && SheikhTentScene.INTERACTIVE_PROPS.has(propId)) {
        this.callbacks.onSelectProp?.(propId);
        return;
      }
    }

    // Always resolve ground intersection so clicking near/on an obstacle walks right up to its edge
    const groundHits = this.raycaster.intersectObject(this.groundPlane, false);
    if (groundHits.length > 0) {
      const pt = groundHits[0].point;
      const result = this.player.setDestination({ x: pt.x, z: pt.z });

      if (!this.hasMovedOnce) {
        this.hasMovedOnce = true;
        this.callbacks.onFirstMove?.();
      }
      if (result.adjusted && result.hitLabel) {
        this.callbacks.onAdjustedTarget?.(result.hitLabel);
      }
    }
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const step = e.deltaY > 0 ? -0.08 : 0.08;
    this.adjustZoom(step);
  };

  private readonly onResize = (): void => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.updateCameraFrustum();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
  }

  private readonly animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.player.update(dt, elapsed);

    for (const handle of this.animatedAssets) {
      handle.update?.(elapsed, dt);
    }

    // Drift winter dust motes across courtyard
    const posAttr = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i) + dt * 0.55;
      const y = posAttr.getY(i) + Math.sin(elapsed * 0.8 + i) * dt * 0.08;
      if (x > 14) x = -14;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;

    // Update player debug ring
    const pPos = this.player.getPosition();
    this.playerColliderRing.position.set(pPos.x, 0, pPos.z);

    // Smooth isometric camera follow keeping a pleasant view of the tent behind Mutlaq
    this.desiredTarget.set(pPos.x * 0.72, 0.5, pPos.z * 0.72 - 1.35);
    this.cameraTarget.lerp(this.desiredTarget, Math.min(1, dt * 4.5));
    this.camera.position.copy(this.cameraTarget).add(this.cameraOffset);
    this.camera.lookAt(this.cameraTarget);

    this.renderer.render(this.scene, this.camera);

    // Throttle HUD status callback updates
    this.statusEmitAccum += dt;
    if (this.statusEmitAccum >= 0.1) {
      this.statusEmitAccum = 0;
      this.callbacks.onPlayerStatus?.(this.player.getStatus());
    }
  };

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    this.player.dispose();
    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }
}
