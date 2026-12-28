import * as THREE from 'three';
import type { PropModelId } from '../types/game';
import {
  PALETTE,
  createBaitHairTexture,
  createCarpetTexture,
  createFootprintTexture,
  createHandprintSandTexture,
  createSaduPatternTexture,
  createSmokePuffTexture,
  createSoftShadowTexture,
} from './textures';

export interface AnimatedAssetHandle {
  group: THREE.Group;
  update?: (elapsed: number, dt: number) => void;
}

export interface SharedMaterials {
  inkLine: THREE.LineBasicMaterial;
  sandMat: THREE.MeshStandardMaterial;
  baitHair: THREE.MeshStandardMaterial;
  saduTrim: THREE.MeshStandardMaterial;
  carpet: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodMid: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  charcoal: THREE.MeshStandardMaterial;
  saduSolid: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  shrub: THREE.MeshStandardMaterial;
  shadowPlane: THREE.MeshBasicMaterial;
  leftFootTex: THREE.CanvasTexture;
  rightFootTex: THREE.CanvasTexture;
  heavyLeftFootTex: THREE.CanvasTexture;
  heavyRightFootTex: THREE.CanvasTexture;
  handprintSandTex: THREE.CanvasTexture;
  smokeTex: THREE.CanvasTexture;
}

/**
 * مخزن خامات مشتركة لضمان أداء خفيف وسهولة تعديل الهوية البصرية من مكان واحد.
 */
export function createSharedMaterials(): SharedMaterials {
  const baitTex = createBaitHairTexture();
  const saduTex = createSaduPatternTexture(5, 1);
  const carpetTex = createCarpetTexture();
  const shadowTex = createSoftShadowTexture();
  const leftFootTex = createFootprintTexture({ foot: 'left', heavy: false });
  const rightFootTex = createFootprintTexture({ foot: 'right', heavy: false });
  const heavyLeftFootTex = createFootprintTexture({ foot: 'left', heavy: true });
  const heavyRightFootTex = createFootprintTexture({ foot: 'right', heavy: true });
  const handprintSandTex = createHandprintSandTexture();
  const smokeTex = createSmokePuffTexture();

  return {
    leftFootTex,
    rightFootTex,
    heavyLeftFootTex,
    heavyRightFootTex,
    handprintSandTex,
    smokeTex,
    inkLine: new THREE.LineBasicMaterial({
      color: PALETTE.inkLine,
      transparent: true,
      opacity: 0.42,
    }),
    sandMat: new THREE.MeshStandardMaterial({
      color: PALETTE.sandDark,
      roughness: 0.96,
      metalness: 0.0,
    }),
    baitHair: new THREE.MeshStandardMaterial({
      map: baitTex,
      roughness: 0.95,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    saduTrim: new THREE.MeshStandardMaterial({
      map: saduTex,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    carpet: new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.92,
      metalness: 0.0,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: PALETTE.woodDark,
      roughness: 0.9,
      metalness: 0.02,
    }),
    woodMid: new THREE.MeshStandardMaterial({
      color: PALETTE.woodMid,
      roughness: 0.88,
      metalness: 0.02,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: PALETTE.stoneWarm,
      roughness: 0.95,
      metalness: 0.02,
      flatShading: true,
    }),
    bone: new THREE.MeshStandardMaterial({
      color: PALETTE.boneWhite,
      roughness: 0.84,
      metalness: 0.0,
    }),
    charcoal: new THREE.MeshStandardMaterial({
      color: PALETTE.baitBlack,
      roughness: 0.88,
      metalness: 0.04,
    }),
    saduSolid: new THREE.MeshStandardMaterial({
      color: PALETTE.saduRed,
      roughness: 0.86,
      metalness: 0.0,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: '#C79B4B',
      roughness: 0.36,
      metalness: 0.78,
    }),
    shrub: new THREE.MeshStandardMaterial({
      color: PALETTE.shrubSage,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    }),
    shadowPlane: new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  };
}

/** Add subtle hand-inked outline edges to a mesh so primitives fit the illustrated identity */
function addInkEdges(mesh: THREE.Mesh, inkMat: THREE.LineBasicMaterial, threshold = 24): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const lines = new THREE.LineSegments(edges, inkMat);
  lines.renderOrder = 1;
  mesh.add(lines);
}

function addContactShadow(
  parent: THREE.Group,
  mats: SharedMaterials,
  radiusX: number,
  radiusZ = radiusX,
  y = 0.015
): THREE.Mesh {
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mats.shadowPlane);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = y;
  disc.renderOrder = 0;
  parent.add(disc);
  return disc;
}

function enableShadows(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
}

function buildBaitAlShaar(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();

  // Back wall slightly slanted like real black hair Bedouin tent
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.2, 2.35, 0.16), mats.baitHair);
  backWall.position.set(0, 1.18, -2.0);
  addInkEdges(backWall, mats.inkLine);
  g.add(backWall);

  // Side walls (open front courtyard)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 4.4), mats.baitHair);
  leftWall.position.set(-5.0, 1.12, 0.12);
  addInkEdges(leftWall, mats.inkLine);
  g.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 4.4), mats.baitHair);
  rightWall.position.set(5.0, 1.12, 0.12);
  addInkEdges(rightWall, mats.inkLine);
  g.add(rightWall);

  // Pitched canopy roof (center ridge raised higher than front & back eaves)
  const roofShape = new THREE.BufferGeometry();
  const rw = 5.55;
  const frontZ = 2.75;
  const backZ = -2.35;
  const midZ = 0.05;
  const sideH = 2.18;
  const peakH = 3.55;
  const eaveH = 2.42;

  const verts = new Float32Array([
    // Back slope
    -rw, sideH + 0.1, backZ, rw, sideH + 0.1, backZ, rw, peakH, midZ,
    -rw, sideH + 0.1, backZ, rw, peakH, midZ, -rw, peakH, midZ,
    // Front slope overhanging courtyard
    -rw, peakH, midZ, rw, peakH, midZ, rw, eaveH, frontZ,
    -rw, peakH, midZ, rw, eaveH, frontZ, -rw, eaveH, frontZ,
    // Subtle left & right side wing sag gables
    -rw, sideH + 0.1, backZ, -rw, peakH, midZ, -rw, eaveH, frontZ,
    rw, sideH + 0.1, backZ, rw, eaveH, frontZ, rw, peakH, midZ,
  ]);
  roofShape.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  roofShape.computeVertexNormals();
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0,
    0, 0, 0.5, 1, 1, 0,
    0, 0, 1, 0, 0.5, 1,
  ]);
  roofShape.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const roof = new THREE.Mesh(roofShape, mats.baitHair);
  addInkEdges(roof, mats.inkLine, 12);
  g.add(roof);

  // Decorative woven Sadu valance along the front roof lip
  const saduFront = new THREE.Mesh(new THREE.BoxGeometry(11.12, 0.34, 0.14), mats.saduTrim);
  saduFront.position.set(0, eaveH - 0.12, frontZ - 0.02);
  addInkEdges(saduFront, mats.inkLine);
  g.add(saduFront);

  // Inner Sadu divider band along the back wall
  const saduBack = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.36, 0.12), mats.saduTrim);
  saduBack.position.set(0, 1.5, -1.86);
  g.add(saduBack);

  // Wooden tent poles
  const polePositions: Array<[number, number, number]> = [
    [-4.6, 2.25, 2.15],
    [-1.9, 2.45, 2.15],
    [1.9, 2.45, 2.15],
    [4.6, 2.25, 2.15],
    [0, 3.55, 0.05],
    [-3.1, 3.35, 0.05],
    [3.1, 3.35, 0.05],
  ];
  for (const [px, h, pz] of polePositions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, h, 8), mats.woodDark);
    pole.position.set(px, h / 2, pz);
    addInkEdges(pole, mats.inkLine, 35);
    g.add(pole);
  }

  // Floor cushions (مساند) along back wall
  const cushionOffsets = [-3.0, -1.5, 0, 1.5, 3.0];
  for (let i = 0; i < cushionOffsets.length; i++) {
    const cx = cushionOffsets[i];
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.22, 0.72),
      i % 2 === 0 ? mats.saduSolid : mats.charcoal
    );
    seat.position.set(cx, 0.14, -1.25);
    addInkEdges(seat, mats.inkLine);
    g.add(seat);

    const bolster = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.56, 0.28),
      i % 2 === 0 ? mats.saduTrim : mats.saduSolid
    );
    bolster.position.set(cx, 0.42, -1.62);
    bolster.rotation.x = -0.18;
    addInkEdges(bolster, mats.inkLine);
    g.add(bolster);
  }

  // Corner wooden guy-ropes stretched to stakes in sand
  const ropeMat = new THREE.LineBasicMaterial({ color: PALETTE.boneWhite, transparent: true, opacity: 0.45 });
  const ropes: Array<[[number, number, number], [number, number, number]]> = [
    [[-5.5, 2.38, 2.7], [-6.6, 0.08, 3.9]],
    [[5.5, 2.38, 2.7], [6.6, 0.08, 3.9]],
    [[-5.5, 2.24, -2.3], [-6.7, 0.08, -3.4]],
    [[5.5, 2.24, -2.3], [6.7, 0.08, -3.4]],
  ];
  for (const [start, end] of ropes) {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...start),
      new THREE.Vector3(...end),
    ]);
    g.add(new THREE.Line(lineGeo, ropeMat));

    const peg = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), mats.woodMid);
    peg.position.set(end[0], 0.1, end[2]);
    peg.rotation.z = end[0] < 0 ? 0.45 : -0.45;
    g.add(peg);
  }

  // Small swaying Sadu tassel pennant near the top-right front pole
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.72), mats.saduSolid);
  banner.position.set(4.92, 1.95, 2.66);
  g.add(banner);

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      banner.rotation.z = Math.sin(elapsed * 2.1) * 0.08;
      banner.rotation.y = Math.cos(elapsed * 1.4) * 0.12;
    },
  };
}

function buildGuestTent(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();

  // Slightly pitched smaller Bedouin guest tent
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.72, 2.9), mats.baitHair);
  body.position.set(0, 0.86, 0);
  addInkEdges(body, mats.inkLine);
  g.add(body);

  // Red Sadu strip band sitting cleanly around the tent upper walls under the roof eaves
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.24, 2.98), mats.saduTrim);
  trim.position.set(0, 1.62, 0);
  addInkEdges(trim, mats.inkLine);
  g.add(trim);

  // Pitched roof overhanging cleanly above the trim with zero intersection
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.26, 0.14, 3.36), mats.baitHair);
  roof.position.set(0, 1.81, 0);
  addInkEdges(roof, mats.inkLine);
  g.add(roof);

  const ridge = new THREE.Mesh(new THREE.ConeGeometry(2.96, 1.12, 4), mats.baitHair);
  ridge.rotation.y = Math.PI / 4;
  ridge.scale.set(1.03, 1, 0.8);
  ridge.position.set(0, 2.42, 0);
  addInkEdges(ridge, mats.inkLine);
  g.add(ridge);

  // Recessed darker opening facing the Sheikh's courtyard (+X side)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.32, 1.25), mats.charcoal);
  door.position.set(1.88, 0.66, 0);
  g.add(door);

  // Warm dim carpet strip at threshold
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 1.3), mats.saduSolid);
  mat.position.set(2.25, 0.02, 0);
  g.add(mat);

  enableShadows(g);
  return { group: g };
}

function buildMajlisCarpet(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const rug = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.06, 3.35), mats.carpet);
  rug.position.y = 0.03;
  addInkEdges(rug, mats.inkLine);
  g.add(rug);

  enableShadows(g, false, true);
  return { group: g };
}

function buildFirepit(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();

  // Ash base
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 0.14, 12), mats.charcoal);
  ash.position.y = 0.07;
  g.add(ash);

  // Ring of hand-placed stones
  const stoneCount = 10;
  for (let i = 0; i < stoneCount; i++) {
    const angle = (i / stoneCount) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.19 + (i % 3) * 0.03, 0),
      mats.stone
    );
    stone.scale.set(1.15, 0.78, 0.95);
    stone.position.set(Math.cos(angle) * 0.78, 0.14, Math.sin(angle) * 0.78);
    stone.rotation.set(i * 0.4, angle, 0.2);
    addInkEdges(stone, mats.inkLine, 28);
    g.add(stone);
  }

  // Crossed wood logs
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.82, 6), mats.woodDark);
    log.rotation.z = Math.PI / 2 - 0.15;
    log.rotation.y = (i * Math.PI) / 3;
    log.position.y = 0.2;
    g.add(log);
  }

  // Glowing ember core
  const emberMat = new THREE.MeshBasicMaterial({ color: PALETTE.emberOrange });
  const innerMat = new THREE.MeshBasicMaterial({ color: PALETTE.emberCore });

  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 6), emberMat);
  flameOuter.position.y = 0.48;
  g.add(flameOuter);

  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 5), innerMat);
  flameInner.position.set(0.04, 0.42, -0.02);
  g.add(flameInner);

  // Warm flickering local point light
  const fireLight = new THREE.PointLight('#F2A44D', 11, 13, 1.5);
  fireLight.position.set(0, 0.95, 0);
  g.add(fireLight);

  // Brass Dallah (coffee pot) perched neatly beside the embers
  const dallahGroup = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.26, 8), mats.brass);
  base.position.y = 0.13;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.2, 8), mats.brass);
  neck.position.y = 0.34;
  const lid = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 8), mats.brass);
  lid.position.y = 0.5;
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.24, 6), mats.brass);
  spout.position.set(0.14, 0.32, 0);
  spout.rotation.z = -0.85;
  dallahGroup.add(base, neck, lid, spout);
  dallahGroup.position.set(0.56, 0.08, 0.46);
  dallahGroup.rotation.y = 0.45;
  g.add(dallahGroup);

  // Two small bone-white finjan cups
  for (const [fx, fz] of [
    [0.34, 0.62],
    [0.48, 0.72],
  ]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.07, 8), mats.bone);
    cup.position.set(fx, 0.09, fz);
    g.add(cup);
  }

  // Soft rising smoke puffs carried gently by the wind
  const smokePuffs: Array<{ sprite: THREE.Sprite; offset: number }> = [];
  for (let i = 0; i < 5; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: mats.smokeTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.35,
    });
    const sprite = new THREE.Sprite(sMat);
    sprite.position.set(0, 0.8 + i * 0.45, 0);
    sprite.scale.setScalar(0.55 + i * 0.14);
    g.add(sprite);
    smokePuffs.push({ sprite, offset: i * 0.2 });
  }

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      const flicker = Math.sin(elapsed * 8.4) * 0.08 + Math.cos(elapsed * 13.7) * 0.05;
      flameOuter.scale.set(1 + flicker * 0.45, 1 + flicker * 1.1, 1 - flicker * 0.35);
      flameOuter.rotation.y = elapsed * 1.6;
      flameInner.scale.set(1 - flicker * 0.3, 1 + flicker * 1.2, 1 + flicker * 0.4);
      flameInner.rotation.y = -elapsed * 2.1;
      fireLight.intensity = 10.5 + flicker * 9.5;

      for (const puff of smokePuffs) {
        const t = (elapsed * 0.28 + puff.offset) % 1;
        puff.sprite.position.set(t * 1.25 + Math.sin(elapsed * 1.4 + puff.offset * 6) * 0.16, 0.72 + t * 2.75, t * 0.15);
        puff.sprite.scale.setScalar(0.65 + t * 1.45);
        (puff.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.58;
      }
    },
  };
}

function buildWaterJars(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({
    color: '#A56A43',
    roughness: 0.88,
    flatShading: true,
  });

  const positions: Array<[number, number, number]> = [
    [-0.32, 0.36, 0.15],
    [0.24, 0.32, -0.18],
    [0.14, 0.24, 0.34],
  ];
  for (let i = 0; i < positions.length; i++) {
    const [x, r, z] = positions[i];
    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 7), clayMat);
    body.scale.set(1, 1.25, 1);
    body.position.set(x, r * 1.15, z);
    addInkEdges(body, mats.inkLine, 26);
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.45, 0.22, 8), clayMat);
    neck.position.set(x, r * 2.25, z);
    g.add(neck);
  }

  enableShadows(g);
  return { group: g };
}

function buildSupplyCrates(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();

  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.78), mats.woodMid);
  crate1.position.set(-0.22, 0.34, 0.05);
  addInkEdges(crate1, mats.inkLine);
  g.add(crate1);

  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.62), mats.woodDark);
  crate2.position.set(0.45, 0.26, -0.12);
  crate2.rotation.y = 0.28;
  addInkEdges(crate2, mats.inkLine);
  g.add(crate2);

  // Rolled Sadu saddlebag resting atop
  const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.92, 8), mats.saduTrim);
  bag.rotation.z = Math.PI / 2;
  bag.position.set(-0.18, 0.84, 0.05);
  addInkEdges(bag, mats.inkLine, 35);
  g.add(bag);

  enableShadows(g);
  return { group: g };
}

function buildLanternPost(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.25, 6), mats.woodDark);
  post.position.y = 1.12;
  addInkEdges(post, mats.inkLine);
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.06), mats.woodDark);
  arm.position.set(0.18, 2.18, 0);
  g.add(arm);

  const lanternMat = new THREE.MeshBasicMaterial({ color: PALETTE.emberCore });
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), lanternMat);
  lantern.position.set(0.36, 1.98, 0);
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.11, 6), mats.charcoal);
  cap.position.set(0.36, 2.12, 0);
  g.add(cap);

  const light = new THREE.PointLight('#F1B966', 4.5, 7.5, 1.6);
  light.position.set(0.36, 1.96, 0);
  g.add(light);

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      const sway = Math.sin(elapsed * 2.4) * 0.04;
      lantern.position.x = 0.36 + sway;
      light.intensity = 4.2 + Math.sin(elapsed * 6.3) * 0.6;
    },
  };
}

function buildHitchingPost(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();

  for (const x of [-0.88, 0.88]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.25, 6), mats.woodDark);
    p.position.set(x, 0.62, 0);
    addInkEdges(p, mats.inkLine);
    g.add(p);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.08, 6), mats.woodMid);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 1.05;
  addInkEdges(bar, mats.inkLine);
  g.add(bar);

  enableShadows(g);
  return { group: g };
}

function buildLowStoneWall(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const blocks: Array<[number, number, number, number, number]> = [
    [-1.1, 0.32, 0.04, 1.05, 0.64],
    [0.0, 0.38, -0.04, 1.15, 0.72],
    [1.1, 0.28, 0.06, 0.98, 0.56],
  ];
  for (const [x, h, z, w, d] of blocks) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.stone);
    b.position.set(x, h / 2, z);
    b.rotation.y = (x * 0.09) % 0.2;
    addInkEdges(b, mats.inkLine, 20);
    g.add(b);
  }
  enableShadows(g);
  return { group: g };
}

function buildDesertRock(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), mats.stone);
  main.scale.set(1.2, 0.65, 0.95);
  main.position.y = 0.36;
  main.rotation.set(0.18, 0.5, 0.12);
  addInkEdges(main, mats.inkLine, 22);
  g.add(main);

  const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), mats.stone);
  side.scale.set(1.1, 0.58, 0.85);
  side.position.set(0.58, 0.18, 0.34);
  addInkEdges(side, mats.inkLine, 22);
  g.add(side);

  enableShadows(g);
  return { group: g };
}

function buildAwsajShrub(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const tufts: Array<[number, number, number, number]> = [
    [0, 0.28, 0, 0.38],
    [0.24, 0.22, 0.16, 0.26],
    [-0.22, 0.2, -0.14, 0.24],
    [0.06, 0.18, -0.24, 0.2],
  ];
  for (const [x, y, z, r] of tufts) {
    const clump = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mats.shrub);
    clump.scale.set(1.1, 0.82, 1.0);
    clump.position.set(x, y, z);
    addInkEdges(clump, mats.inkLine, 26);
    g.add(clump);
  }
  enableShadows(g);
  return { group: g };
}

/**
 * ينشئ جذع وثوب بشري انسيابي بـ LatheGeometry (أكتاف عريضة وخصر طبيعي وذيل واسع) بدل الأشكال المكعبة/الأسطوانية.
 */
function createDrapedThobeGeometry(isFemale = false): THREE.LatheGeometry {
  const pts = isFemale
    ? [
        new THREE.Vector2(0.36, 0.02),
        new THREE.Vector2(0.31, 0.34),
        new THREE.Vector2(0.24, 0.72),
        new THREE.Vector2(0.21, 0.98),
        new THREE.Vector2(0.25, 1.24),
        new THREE.Vector2(0.16, 1.36),
        new THREE.Vector2(0.08, 1.38),
      ]
    : [
        new THREE.Vector2(0.31, 0.06),
        new THREE.Vector2(0.28, 0.42),
        new THREE.Vector2(0.22, 0.8),
        new THREE.Vector2(0.25, 1.08),
        new THREE.Vector2(0.29, 1.28),
        new THREE.Vector2(0.16, 1.38),
        new THREE.Vector2(0.08, 1.4),
      ];
  return new THREE.LatheGeometry(pts, 14);
}

/**
 * ينشئ مجسم إنسان عربي بملامح وأبعاد طبيعية:
 * رقبة، وجه بملامح ولحية، أكتاف، ذراعين وساعدين وكفين، رجلين، غترة/شيلة منسدلة، وعقال.
 */
function createArticulatedHuman(
  mats: SharedMaterials,
  opts: {
    thobeColor?: string;
    cloakColor: string;
    ghutraColor: string;
    trimColor?: string;
    skinColor?: string;
    beardColor?: string;
    hasStaff?: boolean;
    hasLantern?: boolean;
    hasSatchel?: boolean;
    isFemale?: boolean;
  }
): {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  lanternLight?: THREE.PointLight;
  lanternBulb?: THREE.Mesh;
} {
  const root = new THREE.Group();
  addContactShadow(root, mats, 0.48, 0.48, 0.015);

  const body = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor ?? '#B0825C',
    roughness: 0.82,
  });
  const thobeMat = opts.thobeColor
    ? new THREE.MeshStandardMaterial({ color: opts.thobeColor, roughness: 0.88 })
    : mats.bone;
  const cloakMat = new THREE.MeshStandardMaterial({
    color: opts.cloakColor,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const ghutraMat = new THREE.MeshStandardMaterial({
    color: opts.ghutraColor,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });

  // Legs & leather sandals pivoted at hips
  const makeLeg = (x: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.54, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.36, 4, 8), thobeMat);
    leg.position.y = -0.24;
    pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.22), mats.woodDark);
    foot.position.set(0, -0.5, 0.05);
    pivot.add(foot);
    return pivot;
  };
  const leftFoot = makeLeg(-0.12);
  const rightFoot = makeLeg(0.12);
  body.add(leftFoot, rightFoot);

  // Flowing sculpted thobe / abaya
  const thobe = new THREE.Mesh(createDrapedThobeGeometry(opts.isFemale), thobeMat);
  thobe.position.y = 0.05;
  addInkEdges(thobe, mats.inkLine, 42);
  body.add(thobe);

  // Softly draped open bisht / cloak over shoulders & back
  const cloakGeo = new THREE.CylinderGeometry(
    opts.isFemale ? 0.29 : 0.31,
    opts.isFemale ? 0.42 : 0.39,
    opts.isFemale ? 1.24 : 1.16,
    12,
    1,
    true,
    0.42,
    Math.PI * 1.73
  );
  const cloak = new THREE.Mesh(cloakGeo, cloakMat);
  cloak.position.set(0, 0.78, -0.02);
  cloak.rotation.y = Math.PI * 0.14;
  body.add(cloak);

  // Rounded sculpted shoulders cap so upper torso reads unmistakably human
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.38, 6, 10), cloakMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 1.28, -0.01);
  body.add(shoulders);

  // Optional gold/brown zari collar strips on bisht front
  if (opts.trimColor) {
    const trimMat = new THREE.MeshStandardMaterial({
      color: opts.trimColor,
      roughness: 0.48,
      metalness: 0.45,
    });
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.03), trimMat);
    trimL.position.set(-0.13, 0.88, 0.24);
    const trimR = trimL.clone();
    trimR.position.x = 0.13;
    body.add(trimL, trimR);
  }

  // Articulated arms (upper sleeve + forearm + hand)
  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.3, 1.26, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.28, 4, 8), cloakMat);
    upper.position.set(side * 0.02, -0.18, 0.02);
    upper.rotation.z = side * 0.12;
    arm.add(upper);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.24, 4, 8), thobeMat);
    forearm.position.set(side * 0.04, -0.44, 0.07);
    forearm.rotation.x = -0.25;
    arm.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), skinMat);
    hand.position.set(side * 0.04, -0.6, 0.11);
    arm.add(hand);

    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Optional shepherd satchel across chest (for Eid / Matar)
  if (opts.hasSatchel) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.09), mats.woodMid);
    bag.position.set(-0.27, 0.8, 0.15);
    addInkEdges(bag, mats.inkLine);
    body.add(bag);
  }

  // Neck + sculpted head group with eyes, nose hint, and beard
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.14, 8), skinMat);
  neck.position.y = -0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 0.15;
  headGroup.add(head);

  // Crisp subtle eyes & brows
  const inkMat = new THREE.MeshBasicMaterial({ color: '#1E1A17' });
  for (const ex of [-0.055, 0.055]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), inkMat);
    eye.position.set(ex, 0.17, 0.152);
    headGroup.add(eye);
  }

  // Beard / mustache for men
  if (opts.beardColor) {
    const beardMat = new THREE.MeshStandardMaterial({ color: opts.beardColor, roughness: 0.95 });
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), beardMat);
    beard.scale.set(1.05, 0.72, 0.72);
    beard.position.set(0, 0.06, 0.085);
    headGroup.add(beard);
  }

  // Softly draped ghutra / shemagh / shayla over head and flowing down back & shoulders
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    ghutraMat
  );
  crown.position.set(0, 0.17, -0.01);
  headGroup.add(crown);

  const backDrape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, opts.isFemale ? 0.62 : 0.44, 12, 1, true, Math.PI * 0.52, Math.PI * 0.96),
    ghutraMat
  );
  backDrape.position.set(0, opts.isFemale ? -0.1 : -0.02, -0.02);
  headGroup.add(backDrape);

  if (opts.isFemale) {
    const veil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.24, 0.26, 10, 1, true, -0.8, 1.6),
      ghutraMat
    );
    veil.position.set(0, 0.04, 0.03);
    headGroup.add(veil);
  } else {
    const agal = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 6, 18), mats.charcoal);
    agal.rotation.x = Math.PI / 2;
    agal.position.set(0, 0.275, -0.01);
    headGroup.add(agal);
    const agal2 = agal.clone();
    agal2.position.y = 0.24;
    headGroup.add(agal2);
  }

  body.add(headGroup);

  // Staff held neatly in right hand
  if (opts.hasStaff) {
    rightArm.rotation.x = -0.35;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.56, 7), mats.woodMid);
    staff.position.set(0.05, -0.32, 0.22);
    staff.rotation.x = 0.32;
    rightArm.add(staff);
  }

  // Handheld angled brass lantern for Matar
  let lanternBulb: THREE.Mesh | undefined;
  let lanternLight: THREE.PointLight | undefined;
  if (opts.hasLantern) {
    rightArm.rotation.x = -0.36;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 10), mats.brass);
    handle.position.set(0.04, -0.62, 0.14);
    rightArm.add(handle);

    const frameTop = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 6), mats.charcoal);
    frameTop.position.set(0.04, -0.69, 0.14);
    rightArm.add(frameTop);

    lanternBulb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: '#FFD27D' })
    );
    lanternBulb.position.set(0.04, -0.78, 0.14);
    lanternBulb.visible = false;
    rightArm.add(lanternBulb);

    lanternLight = new THREE.PointLight('#FFC36B', 0, 14, 1.4);
    lanternLight.position.set(0.28, 0.92, 0.65);
    body.add(lanternLight);
  }

  root.add(body);
  enableShadows(root);

  return {
    root,
    body,
    headGroup,
    leftFoot,
    rightFoot,
    leftArm,
    rightArm,
    lanternLight,
    lanternBulb,
  };
}

function buildCharacterFigure(
  mats: SharedMaterials,
  opts: Parameters<typeof createArticulatedHuman>[1]
): AnimatedAssetHandle {
  const h = createArticulatedHuman(mats, opts);
  const phase = Math.random() * Math.PI * 2;
  return {
    group: h.root,
    update: (elapsed: number) => {
      h.body.position.y = Math.sin(elapsed * 1.55 + phase) * 0.014;
      h.headGroup.rotation.y = Math.sin(elapsed * 0.65 + phase) * 0.16;
      if (!opts.hasStaff) {
        h.rightArm.rotation.x = Math.sin(elapsed * 1.1 + phase) * 0.05;
      }
      h.leftArm.rotation.x = Math.cos(elapsed * 1.0 + phase) * 0.04;
    },
  };
}

/**
 * أثر رجلين مع بعض — طبعات أقدام بشرية حقيقية (يمين ويسار) واضحة وليست خطوطًا.
 */
function buildTrackPair(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const printGeo = new THREE.PlaneGeometry(0.32, 0.62);

  const lMat1 = new THREE.MeshBasicMaterial({ map: mats.leftFootTex, transparent: true, opacity: 0.92, depthWrite: false });
  const rMat1 = new THREE.MeshBasicMaterial({ map: mats.rightFootTex, transparent: true, opacity: 0.92, depthWrite: false });
  const lMat2 = new THREE.MeshBasicMaterial({ map: mats.leftFootTex, transparent: true, opacity: 0.85, depthWrite: false });
  const rMat2 = new THREE.MeshBasicMaterial({ map: mats.rightFootTex, transparent: true, opacity: 0.85, depthWrite: false });

  // Person A (Fahad — leaner stride on left lane)
  const stepsA: Array<[number, number, boolean]> = [
    [-0.44, 0.92, true],
    [-0.24, 0.3, false],
    [-0.44, -0.32, true],
    [-0.24, -0.94, false],
  ];
  for (const [x, z, isLeft] of stepsA) {
    const m = new THREE.Mesh(printGeo, isLeft ? lMat1 : rMat1);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.025, z);
    g.add(m);
  }

  // Person B (Salem — slightly wider heavier stride on right lane)
  const stepsB: Array<[number, number, boolean]> = [
    [0.24, 0.72, true],
    [0.46, 0.06, false],
    [0.24, -0.58, true],
  ];
  for (const [x, z, isLeft] of stepsB) {
    const m = new THREE.Mesh(printGeo, isLeft ? lMat2 : rMat2);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(1.16, 1.12, 1);
    m.position.set(x, 0.026, z);
    g.add(m);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.03, 28),
    new THREE.MeshBasicMaterial({
      color: PALETTE.sand,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.028;
  g.add(ring);

  return {
    group: g,
    update: (elapsed: number) => {
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(elapsed * 2.4) * 0.16;
    },
  };
}

/**
 * ثقل بالخطوة — طبعات أقدام عميقة وعريضة مغروسة بالرمل مع جرّة جانبية.
 */
function buildTrackHeavy(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const printGeo = new THREE.PlaneGeometry(0.38, 0.72);
  const hl = new THREE.MeshBasicMaterial({ map: mats.heavyLeftFootTex, transparent: true, opacity: 0.96, depthWrite: false });
  const hr = new THREE.MeshBasicMaterial({ map: mats.heavyRightFootTex, transparent: true, opacity: 0.96, depthWrite: false });

  const steps: Array<[number, number, boolean]> = [
    [-0.28, 0.85, true],
    [0.14, 0.28, false],
    [-0.26, -0.32, true],
    [0.16, -0.88, false],
  ];
  for (const [x, z, isLeft] of steps) {
    const m = new THREE.Mesh(printGeo, isLeft ? hl : hr);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = isLeft ? 0.1 : -0.1;
    m.position.set(x, 0.028, z);
    g.add(m);
  }

  // Soft curved drag groove in sand beside the deep prints
  const groove = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 1.85),
    new THREE.MeshBasicMaterial({ color: '#614122', transparent: true, opacity: 0.34, depthWrite: false })
  );
  groove.rotation.x = -Math.PI / 2;
  groove.position.set(0.54, 0.022, 0);
  g.add(groove);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.04, 28),
    new THREE.MeshBasicMaterial({
      color: PALETTE.saduRed,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);

  return {
    group: g,
    update: (elapsed: number) => {
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(elapsed * 2.6) * 0.16;
    },
  };
}

function buildClueCloth(mats: SharedMaterials): AnimatedAssetHandle {
  const shrub = buildAwsajShrub(mats);
  const g = shrub.group;
  const clothMat = new THREE.MeshStandardMaterial({
    color: '#5C3C24',
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.48), clothMat);
  cloth.position.set(0.28, 0.5, 0.22);
  cloth.rotation.y = 0.4;
  addInkEdges(cloth, mats.inkLine, 20);
  g.add(cloth);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.76, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.sand,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  g.add(ring);

  return {
    group: g,
    update: (elapsed: number) => {
      cloth.rotation.z = Math.sin(elapsed * 3.2) * 0.16;
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.24 + Math.sin(elapsed * 2.4) * 0.16;
    },
  };
}

function buildClueRing(_mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#EBF2F8',
    roughness: 0.18,
    metalness: 0.94,
    emissive: '#BDD0E4',
    emissiveIntensity: 0.42,
  });
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 18), silverMat);
  ringMesh.rotation.x = Math.PI * 0.42;
  ringMesh.position.set(0, 0.1, 0);
  g.add(ringMesh);

  const patch = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 12),
    new THREE.MeshStandardMaterial({ color: '#9D7B4A', roughness: 0.95 })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.y = 0.015;
  g.add(patch);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.64, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.boneWhite,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.028;
  g.add(halo);

  return {
    group: g,
    update: (elapsed: number) => {
      silverMat.emissiveIntensity = 0.25 + Math.sin(elapsed * 3.8) * 0.28;
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(elapsed * 2.8) * 0.2;
    },
  };
}

function buildAbandonedWell(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 2.0, 2.0, 0.012);

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.56, 1.05, 14, 1, true), mats.stone);
  wall.position.y = 0.52;
  addInkEdges(wall, mats.inkLine, 26);
  g.add(wall);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.2, 7, 14), mats.stone);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.04;
  addInkEdges(rim, mats.inkLine, 26);
  g.add(rim);

  const pit = new THREE.Mesh(
    new THREE.CircleGeometry(1.24, 14),
    new THREE.MeshBasicMaterial({ color: '#0A0B10' })
  );
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.85;
  g.add(pit);

  for (const x of [-1.25, 1.25]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 6), mats.woodDark);
    post.position.set(x, 1.48, 0);
    addInkEdges(post, mats.inkLine, 35);
    g.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.12, 0.14), mats.woodMid);
  beam.position.set(0, 2.6, 0);
  addInkEdges(beam, mats.inkLine);
  g.add(beam);

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 5), mats.bone);
  rope.position.set(0, 1.98, 0);
  g.add(rope);

  // Old hanging wooden bucket
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.34, 8), mats.woodMid);
  bucket.position.set(0, 1.28, 0);
  addInkEdges(bucket, mats.inkLine, 30);
  g.add(bucket);

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      bucket.rotation.z = Math.sin(elapsed * 1.4) * 0.05;
    },
  };
}

function buildDisturbedSand(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const handDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: mats.handprintSandTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.94,
    })
  );
  handDecal.rotation.x = -Math.PI / 2;
  handDecal.position.y = 0.03;
  g.add(handDecal);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.saduRed,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.032;
  g.add(ring);

  return {
    group: g,
    update: (elapsed: number) => {
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.24 + Math.sin(elapsed * 2.5) * 0.18;
    },
  };
}

function buildTrailSignpost(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.7, 6), mats.woodDark);
  post.position.y = 0.85;
  addInkEdges(post, mats.inkLine);
  g.add(post);

  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.28, 0.08), mats.saduSolid);
  plank.position.set(0.32, 1.48, 0);
  addInkEdges(plank, mats.inkLine);
  g.add(plank);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 4), mats.saduSolid);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.92, 1.48, 0);
  g.add(tip);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.63, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.sand,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.028;
  g.add(ring);

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(elapsed * 2.8) * 0.16;
    },
  };
}

/**
 * جمل عربي (بارك أو واقف) لإضفاء حياة صحراوية أصيلة على الهجرة.
 */
function buildCamel(mats: SharedMaterials, resting: boolean): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.25, 0.72, 0.015);

  const furMat = new THREE.MeshStandardMaterial({
    color: resting ? '#B89262' : '#C39C6B',
    roughness: 0.94,
  });
  const bellyY = resting ? 0.48 : 1.22;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.92, 6, 12), furMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.set(0, bellyY, 0);
  addInkEdges(torso, mats.inkLine, 35);
  g.add(torso);

  // Hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), furMat);
  hump.scale.set(1.15, 0.95, 0.85);
  hump.position.set(-0.08, bellyY + 0.42, 0);
  g.add(hump);

  // Red Sadu saddle rug draped over hump
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.88), mats.saduTrim);
  blanket.position.set(-0.08, bellyY + 0.34, 0);
  g.add(blanket);

  // Legs
  if (resting) {
    for (const [lx, lz] of [
      [-0.48, 0.36],
      [-0.48, -0.36],
      [0.45, 0.36],
      [0.45, -0.36],
    ]) {
      const tucked = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), furMat);
      tucked.rotation.z = Math.PI / 2;
      tucked.position.set(lx, 0.18, lz);
      g.add(tucked);
    }
  } else {
    for (const [lx, lz] of [
      [-0.46, 0.25],
      [-0.46, -0.25],
      [0.46, 0.25],
      [0.46, -0.25],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.08, 7), furMat);
      leg.position.set(lx, 0.56, lz);
      g.add(leg);
    }
  }

  // Long graceful curved neck & head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0.68, bellyY + 0.08, 0);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.72, 5, 8), furMat);
  neck.position.set(0.24, 0.42, 0);
  neck.rotation.z = -0.38;
  neckPivot.add(neck);

  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.3, 5, 8), furMat);
  head.rotation.z = Math.PI / 2 - 0.18;
  head.position.set(0.56, 0.78, 0);
  neckPivot.add(head);

  // Ears
  for (const ez of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), furMat);
    ear.position.set(0.45, 0.92, ez);
    neckPivot.add(ear);
  }
  g.add(neckPivot);

  enableShadows(g);
  const phase = Math.random() * Math.PI * 2;
  return {
    group: g,
    update: (elapsed: number) => {
      neckPivot.rotation.z = Math.sin(elapsed * 0.9 + phase) * 0.06;
      hump.scale.y = 0.95 + Math.sin(elapsed * 1.4 + phase) * 0.04;
    },
  };
}

/**
 * قطيع أغنام وماعز صغير بجانب الراعي عيد.
 */
function buildGoatFlock(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const woolColors = ['#EDE4D2', '#3B342D', '#CFC1A8', '#F4EEE2'];
  const spots: Array<[number, number, number]> = [
    [-0.65, -0.35, 0.5],
    [0.15, -0.62, -0.8],
    [0.72, 0.18, 2.2],
    [-0.18, 0.52, 1.3],
  ];

  const heads: THREE.Group[] = [];
  spots.forEach(([x, z, rot], i) => {
    const sheep = new THREE.Group();
    const wMat = new THREE.MeshStandardMaterial({ color: woolColors[i % woolColors.length], roughness: 0.96 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#3B2F26', roughness: 0.92 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 5, 8), wMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.44;
    sheep.add(body);

    for (const [lx, lz] of [
      [-0.18, 0.12],
      [-0.18, -0.12],
      [0.18, 0.12],
      [0.18, -0.12],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.34, 6), darkMat);
      leg.position.set(lx, 0.17, lz);
      sheep.add(leg);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0.32, 0.52, 0);
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 4, 7), darkMat);
    head.rotation.z = Math.PI / 2 + 0.35;
    head.position.set(0.08, -0.02, 0);
    headPivot.add(head);
    sheep.add(headPivot);
    heads.push(headPivot);

    sheep.position.set(x, 0, z);
    sheep.rotation.y = rot;
    g.add(sheep);
  });

  enableShadows(g);
  void mats;
  return {
    group: g,
    update: (elapsed: number) => {
      heads.forEach((hp, i) => {
        hp.rotation.z = Math.sin(elapsed * 1.1 + i * 1.7) * 0.18 - 0.1;
      });
    },
  };
}

/**
 * نخلة صحراوية بجذع منحنٍ وسعف يتمايل مع الهوى.
 */
function buildDesertPalm(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 1.35, 1.35, 0.015);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#785A3A', roughness: 0.95 });
  let curX = 0;
  let curY = 0;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const rBot = 0.25 - i * 0.018;
    const rTop = 0.22 - i * 0.018;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.72, 8), trunkMat);
    seg.position.set(curX, curY + 0.34, 0);
    seg.rotation.z = -0.08;
    addInkEdges(seg, mats.inkLine, 36);
    g.add(seg);
    curX += 0.08;
    curY += 0.66;
  }

  const crown = new THREE.Group();
  crown.position.set(curX, curY + 0.1, 0);

  const frondMatA = new THREE.MeshStandardMaterial({ color: '#536A42', roughness: 0.9, side: THREE.DoubleSide });
  const frondMatB = new THREE.MeshStandardMaterial({ color: '#6E7F50', roughness: 0.9, side: THREE.DoubleSide });
  const count = 9;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const frondWrap = new THREE.Group();
    frondWrap.rotation.y = angle;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.35, 4), i % 2 === 0 ? frondMatA : frondMatB);
    blade.scale.set(0.55, 1, 1.0);
    blade.rotation.z = -1.12 - (i % 3) * 0.12;
    blade.position.set(1.02, -0.18 + (i % 2) * 0.16, 0);
    frondWrap.add(blade);
    crown.add(frondWrap);
  }
  g.add(crown);

  enableShadows(g);
  const phase = Math.random() * Math.PI * 2;
  return {
    group: g,
    update: (elapsed: number) => {
      crown.rotation.z = Math.sin(elapsed * 1.15 + phase) * 0.055;
      crown.rotation.x = Math.cos(elapsed * 0.85 + phase) * 0.035;
    },
  };
}

/**
 * رجم صحراوي (علامة طريق من حجارة مصفوفة).
 */
function buildStoneCairn(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const layers: Array<[number, number, number]> = [
    [0.55, 0.24, 0.12],
    [0.42, 0.22, 0.34],
    [0.3, 0.2, 0.54],
    [0.19, 0.17, 0.72],
  ];
  for (const [r, h, y] of layers) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mats.stone);
    rock.scale.set(1.05, h / r, 0.95);
    rock.position.y = y;
    rock.rotation.y = y * 4.2;
    addInkEdges(rock, mats.inkLine, 22);
    g.add(rock);
  }
  enableShadows(g);
  return { group: g };
}

function buildFirewoodStack(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const logs: Array<[number, number, number]> = [
    [-0.14, 0.08, 0.06],
    [0.14, 0.08, -0.05],
    [0.0, 0.08, 0.24],
    [-0.08, 0.22, 0.08],
    [0.1, 0.22, 0.02],
  ];
  for (const [x, y, z] of logs) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.96, 6), mats.woodDark);
    log.rotation.z = Math.PI / 2;
    log.position.set(x, y, z);
    addInkEdges(log, mats.inkLine, 32);
    g.add(log);
  }
  enableShadows(g);
  return { group: g };
}

function buildWaterTrough(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.68), mats.stone);
  body.position.y = 0.21;
  addInkEdges(body, mats.inkLine);
  g.add(body);

  const inner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.46),
    new THREE.MeshStandardMaterial({ color: '#395A6B', roughness: 0.22, metalness: 0.35 })
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.43;
  g.add(inner);

  enableShadows(g);
  return { group: g };
}

/**
 * المصنع المركزي لمجسمات المشهد (Placeholder Registry).
 */
export function buildPropAsset(modelId: PropModelId, mats: SharedMaterials): AnimatedAssetHandle {
  switch (modelId) {
    case 'bait_al_shaar':
      return buildBaitAlShaar(mats);
    case 'side_tent':
      return buildGuestTent(mats);
    case 'carpet_majlis':
      return buildMajlisCarpet(mats);
    case 'firepit':
      return buildFirepit(mats);
    case 'water_jars':
      return buildWaterJars(mats);
    case 'supply_crates':
      return buildSupplyCrates(mats);
    case 'lantern_post':
      return buildLanternPost(mats);
    case 'hitching_post':
      return buildHitchingPost(mats);
    case 'stone_wall_low':
      return buildLowStoneWall(mats);
    case 'desert_rock':
      return buildDesertRock(mats);
    case 'ramth_shrub':
      return buildAwsajShrub(mats);
    case 'npc_sheikh_awwad':
      return buildCharacterFigure(mats, {
        cloakColor: PALETTE.baitBlack,
        ghutraColor: PALETTE.boneWhite,
        trimColor: '#C79B4B',
        beardColor: '#DDD6CA',
        hasStaff: true,
      });
    case 'npc_salem':
      return buildCharacterFigure(mats, {
        cloakColor: '#5C3C24',
        ghutraColor: '#D6C8B0',
        trimColor: '#8A6340',
        beardColor: '#2B211A',
      });
    case 'npc_mahra':
      return buildCharacterFigure(mats, {
        thobeColor: '#6D352B',
        cloakColor: '#2A211E',
        ghutraColor: '#9C3B2E',
        isFemale: true,
      });
    case 'npc_eid':
      return buildCharacterFigure(mats, {
        thobeColor: '#C8BB9F',
        cloakColor: '#5B6254',
        ghutraColor: PALETTE.boneWhite,
        beardColor: '#5A4E43',
        hasStaff: true,
        hasSatchel: true,
      });
    case 'track_pair':
      return buildTrackPair(mats);
    case 'track_heavy':
      return buildTrackHeavy(mats);
    case 'clue_cloth':
      return buildClueCloth(mats);
    case 'clue_ring':
      return buildClueRing(mats);
    case 'abandoned_well':
      return buildAbandonedWell(mats);
    case 'disturbed_sand':
      return buildDisturbedSand(mats);
    case 'trail_signpost':
      return buildTrailSignpost(mats);
    case 'camel_resting':
      return buildCamel(mats, true);
    case 'camel_standing':
      return buildCamel(mats, false);
    case 'goat_flock':
      return buildGoatFlock(mats);
    case 'desert_palm':
      return buildDesertPalm(mats);
    case 'stone_cairn':
      return buildStoneCairn(mats);
    case 'firewood_stack':
      return buildFirewoodStack(mats);
    case 'water_trough':
      return buildWaterTrough(mats);
  }
}

/**
 * مجسم مطر (اللاعب) — إنسان بأبعاد طبيعية وذراعين ورجلين وفانوس يدوي مايل.
 */
export function buildMatarCharacter(mats: SharedMaterials): {
  root: THREE.Group;
  body: THREE.Group;
  leftFoot: THREE.Object3D;
  rightFoot: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  lanternLight: THREE.PointLight;
  lanternBulb: THREE.Mesh;
} {
  const h = createArticulatedHuman(mats, {
    cloakColor: '#3B2F26',
    ghutraColor: PALETTE.saduRed,
    trimColor: '#B5894B',
    beardColor: '#B9B0A4',
    hasSatchel: true,
    hasLantern: true,
  });
  h.root.name = 'matar_player';

  return {
    root: h.root,
    body: h.body,
    leftFoot: h.leftFoot,
    rightFoot: h.rightFoot,
    leftArm: h.leftArm,
    rightArm: h.rightArm,
    lanternLight: h.lanternLight!,
    lanternBulb: h.lanternBulb!,
  };
}
