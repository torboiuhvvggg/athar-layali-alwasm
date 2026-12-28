import * as THREE from 'three';
import { HIJRA_SCENE } from '../data/scenes/hijraScene';
import type { TimePeriodInfo } from '../systems/gameState';
import type { ResolvedCollider, SceneDef } from '../types/game';
import {
  buildMatarCharacter,
  buildPropAsset,
  createSharedMaterials,
  type AnimatedAssetHandle,
  type SharedMaterials,
} from './assetRegistry';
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
 * مشهد «وسم الرمل» ثلاثي الأبعاد بكاميرا أيزومترية ثابتة (OrthographicCamera).
 * يدعم التنقل السلس بين الفصول الثلاثة: الهجرة ← المسار ← القليب المهجور،
 * مع فانوس يدوي مايل لمطر يضيء حفر الرمل ليلاً وحركة غبار حسب قوة الريح.
 */
export class SheikhTentScene {
  private sceneDef: SceneDef = HIJRA_SCENE;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly fog: THREE.FogExp2;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly camera: THREE.OrthographicCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly mats: SharedMaterials;

  private readonly worldPropsGroup = new THREE.Group();
  private readonly breadcrumbGroup = new THREE.Group();
  private readonly birdsGroup = new THREE.Group();
  private readonly birds: Array<{
    pivot: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    radiusX: number;
    radiusZ: number;
    height: number;
    speed: number;
    phase: number;
  }> = [];
  private readonly debugGroup = new THREE.Group();
  private readonly borderGroup = new THREE.Group();
  private readonly groundPlane: THREE.Mesh;
  private pickableMeshes: THREE.Object3D[] = [];
  private colliders: ResolvedCollider[] = [];
  private animatedAssets: AnimatedAssetHandle[] = [];

  private readonly matarModel: ReturnType<typeof buildMatarCharacter>;
  private player!: PlayerController;
  private readonly playerColliderRing: THREE.LineLoop;

  private readonly cameraOffset = new THREE.Vector3(28, 31, 28);
  private readonly cameraTarget = new THREE.Vector3();
  private readonly desiredTarget = new THREE.Vector3();
  private zoom = 1.0;
  private readonly baseFrustumSize = 16.4;

  private readonly dustPoints: THREE.Points;
  private windStrength = 0.7;
  private lanternOn = false;
  private inputBlocked = false;
  private readonly clock = new THREE.Clock();
  private rafId: number | null = null;
  private hasMovedOnce = false;
  private lastHoveredLabel: string | null = null;
  private statusEmitAccum = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly callbacks: SceneCallbacks = {},
    initialScene: SceneDef = HIJRA_SCENE
  ) {
    const initialW = container.clientWidth || window.innerWidth || 390;
    const initialH = Math.max(1, container.clientHeight || window.innerHeight || 700);
    const isSmallScreen = initialW < 768;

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
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#485B78');
    this.fog = new THREE.FogExp2('#7B828C', 0.0055);
    this.scene.fog = this.fog;

    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 220);
    this.updateCameraFrustum();

    this.hemiLight = new THREE.HemisphereLight('#DAE6F5', '#A98454', 1.35);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFF0CB', 1.95);
    this.sunLight.position.set(14, 24, 12);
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

    this.rimLight = new THREE.DirectionalLight('#98B4DA', 0.45);
    this.rimLight.position.set(-14, 10, -12);
    this.scene.add(this.rimLight);

    this.mats = createSharedMaterials();

    // Sculpted seamless sand terrain covering tall portrait mobile viewports edge-to-edge
    const sandTex = createSandTexture();
    const groundMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundGeo = new THREE.PlaneGeometry(136, 136, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.getAttribute('position') as THREE.BufferAttribute;
    const b = initialScene.playableBounds;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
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
        const fgWeight = z > 10 ? 0.55 : 1.0;
        posAttr.setY(i, smooth * ridge * fgWeight);
      }
    }
    groundGeo.computeVertexNormals();
    this.groundPlane = new THREE.Mesh(groundGeo, groundMat);
    this.groundPlane.receiveShadow = true;
    this.groundPlane.name = 'ground_sand';
    this.scene.add(this.groundPlane);

    this.dustPoints = this.buildDustParticles();
    this.scene.add(this.dustPoints);
    this.scene.add(this.borderGroup);
    this.scene.add(this.breadcrumbGroup);
    this.scene.add(this.worldPropsGroup);
    this.buildDesertBirds();
    this.scene.add(this.birdsGroup);

    this.debugGroup.visible = false;
    this.scene.add(this.debugGroup);

    this.matarModel = buildMatarCharacter(this.mats);
    this.scene.add(this.matarModel.root);

    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * 0.44, 0.08, Math.sin(a) * 0.44));
    }
    this.playerColliderRing = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: PALETTE.boneWhite })
    );
    this.debugGroup.add(this.playerColliderRing);

    this.loadChapter(initialScene);
    this.bindEvents();
    this.animate();
  }

  public loadChapter(nextScene: SceneDef): void {
    this.sceneDef = nextScene;
    this.worldPropsGroup.clear();
    this.breadcrumbGroup.clear();
    this.borderGroup.clear();
    this.pickableMeshes = [];
    this.animatedAssets = [];

    this.rebuildBreadcrumbTrail(nextScene.id);

    // Rebuild chapter props
    for (const prop of nextScene.props) {
      const handle = buildPropAsset(prop.modelId, this.mats);
      handle.group.position.set(prop.x, prop.y ?? 0, prop.z);
      handle.group.rotation.y = prop.rotationY ?? 0;
      if (prop.scale && prop.scale !== 1) handle.group.scale.setScalar(prop.scale);
      handle.group.name = prop.id;
      handle.group.userData = { label: prop.label, propId: prop.id, interactable: Boolean(prop.interactable) };

      handle.group.traverse((child) => {
        if (child instanceof THREE.Mesh && prop.modelId !== 'carpet_majlis') {
          child.userData.label = prop.label;
          child.userData.propId = prop.id;
          child.userData.interactable = Boolean(prop.interactable);
          this.pickableMeshes.push(child);
        }
      });

      this.worldPropsGroup.add(handle.group);
      this.animatedAssets.push(handle);
    }

    // Playable perimeter line
    const b = nextScene.playableBounds;
    const pts = [
      new THREE.Vector3(b.minX, 0.025, b.minZ),
      new THREE.Vector3(b.maxX, 0.025, b.minZ),
      new THREE.Vector3(b.maxX, 0.025, b.maxZ),
      new THREE.Vector3(b.minX, 0.025, b.maxZ),
      new THREE.Vector3(b.minX, 0.025, b.minZ),
    ];
    this.borderGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: PALETTE.sandShadow, transparent: true, opacity: 0.08 })
      )
    );

    // Colliders & debug overlay
    this.colliders = buildWorldColliders(nextScene);
    this.rebuildDebugColliders();

    if (this.player) this.player.dispose();
    this.player = new PlayerController(this.scene, this.matarModel, nextScene, this.colliders);

    const spawn = nextScene.playerSpawn;
    this.cameraTarget.set(spawn.x * 0.65, 0.5, spawn.z * 0.65 - 1.1);
    this.camera.position.copy(this.cameraTarget).add(this.cameraOffset);
    this.camera.lookAt(this.cameraTarget);
    this.lastHoveredLabel = null;
    this.callbacks.onHoverProp?.(null);
  }

  private buildDesertBirds(): void {
    const birdMat = new THREE.MeshBasicMaterial({
      color: '#2B221B',
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0, 0.08,
      0.46, 0.05, -0.05,
      0.16, 0.02, -0.16,
    ]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    wingGeo.computeVertexNormals();

    const configs = [
      { radiusX: 7.5, radiusZ: 5.8, height: 6.8, speed: 0.24, phase: 0.0 },
      { radiusX: 9.2, radiusZ: 6.6, height: 7.6, speed: 0.19, phase: 2.1 },
      { radiusX: 6.0, radiusZ: 4.8, height: 6.2, speed: 0.28, phase: 4.2 },
    ];

    for (const cfg of configs) {
      const pivot = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.28, 5),
        birdMat
      );
      body.rotation.x = Math.PI / 2;
      pivot.add(body);

      const leftWing = new THREE.Mesh(wingGeo, birdMat);
      leftWing.scale.x = -1;
      const rightWing = new THREE.Mesh(wingGeo, birdMat);
      pivot.add(leftWing, rightWing);

      this.birdsGroup.add(pivot);
      this.birds.push({ pivot, leftWing, rightWing, ...cfg });
    }
  }

  private rebuildBreadcrumbTrail(sceneId: SceneDef['id']): void {
    const addSegment = (
      from: [number, number],
      to: [number, number],
      opts: { stride?: number; heavy?: boolean; twin?: boolean; opacity?: number } = {}
    ) => {
      const stride = opts.stride ?? 0.72;
      const opacity = opts.opacity ?? 0.72;
      const dx = to[0] - from[0];
      const dz = to[1] - from[1];
      const dist = Math.hypot(dx, dz);
      if (dist < 0.2) return;
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const perpX = -dirZ;
      const perpZ = dirX;
      const heading = Math.atan2(dirX, dirZ);
      const count = Math.max(2, Math.floor(dist / stride));

      const makePrint = (px: number, pz: number, isLeft: boolean, isHeavy: boolean, op: number) => {
        const tex = isHeavy
          ? isLeft ? this.mats.heavyLeftFootTex : this.mats.heavyRightFootTex
          : isLeft ? this.mats.leftFootTex : this.mats.rightFootTex;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: op,
          depthWrite: false,
        });
        const w = isHeavy ? 0.4 : 0.35;
        const h = isHeavy ? 0.7 : 0.62;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        mesh.rotation.x = -Math.PI / 2;
        // Align toes (+Y on plane before X rotation) with heading direction
        mesh.rotation.z = heading + Math.PI;
        mesh.position.set(px, 0.022, pz);
        this.breadcrumbGroup.add(mesh);
      };

      for (let i = 1; i < count; i++) {
        const t = i / count;
        const cx = from[0] + dx * t;
        const cz = from[1] + dz * t;
        const isLeft = i % 2 === 0;
        const off = (isLeft ? -0.15 : 0.15);
        makePrint(cx + perpX * off, cz + perpZ * off, isLeft, Boolean(opts.heavy), opacity);

        if (opts.twin) {
          const twinOff = off + 0.52;
          const lag = -0.22;
          makePrint(
            cx + perpX * twinOff + dirX * lag,
            cz + perpZ * twinOff + dirZ * lag,
            !isLeft,
            false,
            opacity * 0.85
          );
        }
      }
    };

    if (sceneId === 'hijra') {
      // Trail leading from camp center toward track_camp_start and trail signpost
      addSegment([0.2, 2.2], [2.0, 4.4], { stride: 0.78, opacity: 0.68 });
      addSegment([2.5, 4.6], [7.0, 4.8], { stride: 0.76, twin: true, opacity: 0.74 });
    } else if (sceneId === 'trail') {
      // Unmistakable anatomical footprint story trail across Chapter 2
      addSegment([-7.5, 5.2], [-4.4, 2.6], { stride: 0.72, twin: true, opacity: 0.8 });
      addSegment([-3.9, 2.1], [-0.8, 0.0], { stride: 0.72, twin: true, opacity: 0.78 });
      addSegment([-0.3, 0.1], [1.7, 1.8], { stride: 0.74, twin: true, opacity: 0.78 });
      addSegment([2.1, 1.7], [4.2, -1.2], { stride: 0.68, heavy: true, opacity: 0.86 });
      addSegment([4.7, -1.7], [7.5, -4.1], { stride: 0.68, heavy: true, opacity: 0.84 });
    } else if (sceneId === 'well') {
      // Heavy footprints arriving from trail signpost straight to the disturbed sand at the well
      addSegment([-6.0, 4.4], [-2.5, 2.4], { stride: 0.7, heavy: true, opacity: 0.82 });
      addSegment([-2.2, 2.1], [-0.1, 0.9], { stride: 0.66, heavy: true, opacity: 0.86 });
    }
  }

  private buildDustParticles(): THREE.Points {
    const count = 135;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = 0.25 + Math.random() * 4.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#E5CFA2',
      size: 0.1,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private rebuildDebugColliders(): void {
    // Preserve Matar ring
    const keepRing = this.playerColliderRing;
    this.debugGroup.clear();
    this.debugGroup.add(keepRing);

    const colliderMat = new THREE.LineBasicMaterial({ color: '#E85B48' });
    const boundsMat = new THREE.LineBasicMaterial({ color: PALETTE.boneWhite });

    const b = this.sceneDef.playableBounds;
    this.debugGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(b.minX, 0.12, b.minZ),
          new THREE.Vector3(b.maxX, 0.12, b.minZ),
          new THREE.Vector3(b.maxX, 0.12, b.maxZ),
          new THREE.Vector3(b.minX, 0.12, b.maxZ),
          new THREE.Vector3(b.minX, 0.12, b.minZ),
        ]),
        boundsMat
      )
    );

    for (const col of this.colliders) {
      if (col.shape.kind === 'circle') {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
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
        const cos = Math.cos(col.rotationY);
        const sin = Math.sin(col.rotationY);
        const corners: Array<[number, number]> = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]];
        const pts = corners.map(([lx, lz]) => new THREE.Vector3(col.worldX + lx * cos + lz * sin, 0.1, col.worldZ - lx * sin + lz * cos));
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

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
  }

  public setLanternOn(on: boolean): void {
    this.lanternOn = on;
    this.matarModel.lanternBulb.visible = on;
    this.matarModel.lanternLight.intensity = on ? 16 : 0;
  }

  public getPlayerPosition(): { x: number; z: number } {
    return this.player.getPosition();
  }

  public setPlayerPosition(pos: { x: number; z: number }): void {
    this.player.setPosition(pos);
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

  public applyTimePeriod(info: TimePeriodInfo): void {
    this.windStrength = info.windStrength;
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

    const dustMat = this.dustPoints.material as THREE.PointsMaterial;
    dustMat.opacity = Math.min(0.68, 0.24 + info.windStrength * 0.22);
  }

  private updateCameraFrustum(): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth || 390);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight || 700);
    const aspect = w / h;
    const baseHalfH = this.baseFrustumSize / this.zoom / 2;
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
    this.renderer.domElement.style.cursor =
      hits.length > 0 && hits[0].object.userData.interactable ? 'pointer' : 'crosshair';
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.inputBlocked) return;
    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const propHits = this.raycaster.intersectObjects(this.pickableMeshes, false);
    if (propHits.length > 0 && propHits[0].object.userData.interactable) {
      const propId = propHits[0].object.userData.propId as string | undefined;
      if (propId) {
        this.callbacks.onSelectProp?.(propId);
        return;
      }
    }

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
    this.adjustZoom(e.deltaY > 0 ? -0.08 : 0.08);
  };

  private readonly onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth || 390;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight || 700);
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
    for (const handle of this.animatedAssets) handle.update?.(elapsed, dt);

    // Subtle handheld lantern flicker
    if (this.lanternOn) {
      this.matarModel.lanternLight.intensity =
        16 + Math.sin(elapsed * 9.5) * 1.4 + Math.cos(elapsed * 14.2) * 0.9;
    }

    // Circling desert falcons overhead
    for (const bird of this.birds) {
      const a = elapsed * bird.speed + bird.phase;
      const bx = Math.cos(a) * bird.radiusX;
      const bz = Math.sin(a) * bird.radiusZ - 0.6;
      const by = bird.height + Math.sin(a * 2.0 + bird.phase) * 0.32;
      bird.pivot.position.set(bx, by, bz);

      const vx = -Math.sin(a) * bird.radiusX;
      const vz = Math.cos(a) * bird.radiusZ;
      bird.pivot.rotation.y = Math.atan2(vx, vz);
      bird.pivot.rotation.z = -0.18;

      const flap = Math.sin(elapsed * 3.8 + bird.phase * 2.2) * 0.28 + 0.08;
      bird.leftWing.rotation.z = -flap;
      bird.rightWing.rotation.z = flap;
    }

    // Wind-driven desert dust speed scales with current wind strength
    const posAttr = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const windSpeed = 0.85 * this.windStrength;
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i) + dt * windSpeed;
      const y = posAttr.getY(i) + Math.sin(elapsed * 0.9 + i) * dt * 0.1;
      if (x > 16) x = -16;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;

    const pPos = this.player.getPosition();
    this.playerColliderRing.position.set(pPos.x, 0, pPos.z);

    this.desiredTarget.set(pPos.x * 0.72, 0.5, pPos.z * 0.72 - 1.2);
    this.cameraTarget.lerp(this.desiredTarget, Math.min(1, dt * 4.5));
    this.camera.position.copy(this.cameraTarget).add(this.cameraOffset);
    this.camera.lookAt(this.cameraTarget);

    this.renderer.render(this.scene, this.camera);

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
    this.player?.dispose();
    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }
}
