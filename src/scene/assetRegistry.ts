import * as THREE from 'three';
import type { PropModelId } from '../types/game';
import {
  PALETTE,
  createBaitHairTexture,
  createCarpetTexture,
  createSaduPatternTexture,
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
}

/**
 * مخزن خامات مشتركة لضمان أداء خفيف وسهولة تعديل الهوية البصرية من مكان واحد.
 */
export function createSharedMaterials(): SharedMaterials {
  const baitTex = createBaitHairTexture();
  const saduTex = createSaduPatternTexture(5, 1);
  const carpetTex = createCarpetTexture();
  const shadowTex = createSoftShadowTexture();

  return {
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

function buildCharacterFigure(
  mats: SharedMaterials,
  opts: {
    thobeColor?: string;
    cloakColor: string;
    ghutraColor: string;
    trimColor?: string;
    hasStaff?: boolean;
    hasAgal?: boolean;
    isFemale?: boolean;
  }
): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.52, 0.52, 0.015);
  const body = new THREE.Group();

  const thobeMat = opts.thobeColor
    ? new THREE.MeshStandardMaterial({ color: opts.thobeColor, roughness: 0.88 })
    : mats.bone;
  const cloakMat = new THREE.MeshStandardMaterial({ color: opts.cloakColor, roughness: 0.92 });
  const ghutraMat = new THREE.MeshStandardMaterial({ color: opts.ghutraColor, roughness: 0.88 });

  const thobe = new THREE.Mesh(
    new THREE.CylinderGeometry(opts.isFemale ? 0.23 : 0.24, opts.isFemale ? 0.42 : 0.38, 1.36, 8),
    thobeMat
  );
  thobe.position.y = 0.68;
  addInkEdges(thobe, mats.inkLine, 35);
  body.add(thobe);

  const cloak = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.44, opts.isFemale ? 1.24 : 1.15, 8, 1, false, 0.35, Math.PI * 1.78),
    cloakMat
  );
  cloak.position.y = 0.78;
  cloak.rotation.y = Math.PI * 0.1;
  addInkEdges(cloak, mats.inkLine, 35);
  body.add(cloak);

  if (opts.trimColor) {
    const trimMat = new THREE.MeshStandardMaterial({
      color: opts.trimColor,
      roughness: 0.45,
      metalness: 0.55,
    });
    const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.82, 0.05), trimMat);
    trimR.position.set(0.11, 0.9, 0.31);
    const trimL = trimR.clone();
    trimL.position.x = -0.11;
    body.add(trimR, trimL);
  }

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#AD805A', roughness: 0.85 })
  );
  head.position.y = 1.54;
  body.add(head);

  const wrap = new THREE.Mesh(
    new THREE.ConeGeometry(opts.isFemale ? 0.31 : 0.28, opts.isFemale ? 0.5 : 0.44, 8),
    ghutraMat
  );
  wrap.position.set(0, opts.isFemale ? 1.58 : 1.62, -0.02);
  addInkEdges(wrap, mats.inkLine, 30);
  body.add(wrap);

  if (opts.hasAgal !== false && !opts.isFemale) {
    const agal = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.032, 6, 14), mats.charcoal);
    agal.rotation.x = Math.PI / 2;
    agal.position.y = 1.73;
    body.add(agal);
  }

  if (opts.hasStaff) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.44, 6), mats.woodMid);
    staff.position.set(0.42, 0.72, 0.16);
    staff.rotation.z = -0.06;
    body.add(staff);
  }

  g.add(body);
  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      body.position.y = Math.sin(elapsed * 1.6) * 0.016;
    },
  };
}

function buildTrackPair(_mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const printMat = new THREE.MeshBasicMaterial({
    color: '#6A4E2E',
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const printGeo = new THREE.PlaneGeometry(0.22, 0.42);
  // Two distinct pairs of tracks walking side by side
  for (let i = -2; i <= 2; i++) {
    const p1 = new THREE.Mesh(printGeo, printMat);
    p1.rotation.x = -Math.PI / 2;
    p1.position.set(-0.28 + (i % 2 === 0 ? -0.08 : 0.08), 0.02, i * 0.34);
    g.add(p1);

    const p2 = new THREE.Mesh(printGeo, printMat);
    p2.rotation.x = -Math.PI / 2;
    p2.scale.set(1.16, 1.12, 1);
    p2.position.set(0.28 + (i % 2 === 0 ? 0.08 : -0.08), 0.02, i * 0.34 + 0.12);
    g.add(p2);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.85, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.sand,
      transparent: true,
      opacity: 0.38,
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
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(elapsed * 2.5) * 0.16;
    },
  };
}

function buildTrackHeavy(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const grooveMat = new THREE.MeshBasicMaterial({
    color: '#5C4024',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const groove = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.55), grooveMat);
  groove.rotation.x = -Math.PI / 2;
  groove.position.set(0.18, 0.022, 0);
  g.add(groove);

  for (let i = -1; i <= 1; i++) {
    const deepPrint = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), grooveMat);
    deepPrint.rotation.x = -Math.PI / 2;
    deepPrint.scale.set(0.9, 1.35, 1);
    deepPrint.position.set(-0.28, 0.024, i * 0.52);
    g.add(deepPrint);
  }

  const moundMat = new THREE.MeshStandardMaterial({ color: '#B08952', roughness: 0.96, flatShading: true });
  const mound = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.14, 7), moundMat);
  mound.position.set(-0.55, 0.06, 0.1);
  addInkEdges(mound, mats.inkLine, 32);
  g.add(mound);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.85, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.saduRed,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.026;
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
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.42), clothMat);
  cloth.position.set(0.28, 0.48, 0.22);
  cloth.rotation.y = 0.4;
  addInkEdges(cloth, mats.inkLine, 20);
  g.add(cloth);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.74, 24),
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
      cloth.rotation.z = Math.sin(elapsed * 3.2) * 0.14;
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.24 + Math.sin(elapsed * 2.4) * 0.16;
    },
  };
}

function buildClueRing(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#E7EEF5',
    roughness: 0.2,
    metalness: 0.92,
    emissive: '#B8C9DB',
    emissiveIntensity: 0.35,
  });
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.036, 8, 18), silverMat);
  ringMesh.rotation.x = Math.PI * 0.42;
  ringMesh.position.set(0, 0.09, 0);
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

  void mats;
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
  addContactShadow(g, mats, 1.9, 1.9, 0.012);

  // Outer stone ring
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.56, 1.05, 14, 1, true), mats.stone);
  wall.position.y = 0.52;
  addInkEdges(wall, mats.inkLine, 26);
  g.add(wall);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.2, 7, 14), mats.stone);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.04;
  addInkEdges(rim, mats.inkLine, 26);
  g.add(rim);

  // Dark pit interior
  const pit = new THREE.Mesh(
    new THREE.CircleGeometry(1.24, 14),
    new THREE.MeshBasicMaterial({ color: '#0A0B10' })
  );
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.85;
  g.add(pit);

  // Old timber pulley frame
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

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.75, 5), mats.bone);
  rope.position.set(0, 1.72, 0);
  g.add(rope);

  enableShadows(g);
  return { group: g };
}

function buildDisturbedSand(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  const dirtMat = new THREE.MeshStandardMaterial({
    color: '#8D6A3B',
    roughness: 0.98,
    flatShading: true,
  });
  const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), dirtMat);
  mound.scale.set(1.2, 0.16, 1.0);
  mound.position.y = 0.06;
  addInkEdges(mound, mats.inkLine, 28);
  g.add(mound);

  // Subtle crimson trace beneath brushed sand
  const stain = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 10),
    new THREE.MeshBasicMaterial({
      color: PALETTE.saduRedDark,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  stain.rotation.x = -Math.PI / 2;
  stain.position.set(0.18, 0.13, 0.14);
  g.add(stain);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.74, 0.84, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.saduRed,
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
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(elapsed * 2.5) * 0.18;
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
 * المصنع المركزي لمجسمات المشهد (Placeholder Registry).
 * عند توفير ملفات glTF لاحقًا، يمكن ربطها مباشرة حسب `modelId` دون تغيير كود المشهد أو التصادم.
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
        hasStaff: true,
      });
    case 'npc_salem':
      return buildCharacterFigure(mats, {
        cloakColor: '#5C3C24',
        ghutraColor: '#D6C8B0',
        trimColor: '#8A6340',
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
        hasStaff: true,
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
  }
}

/**
 * مجسم مطر (اللاعب) — قصاص أثر كبير بالسن مع فانوس يدوي مايل يضيء حفر الرمل بالليل.
 */
export function buildMatarCharacter(mats: SharedMaterials): {
  root: THREE.Group;
  body: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  lanternLight: THREE.PointLight;
  lanternBulb: THREE.Mesh;
} {
  const root = new THREE.Group();
  root.name = 'matar_player';
  addContactShadow(root, mats, 0.56, 0.56, 0.018);

  const body = new THREE.Group();

  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), mats.woodDark);
  leftFoot.position.set(-0.12, 0.04, 0.02);
  const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), mats.woodDark);
  rightFoot.position.set(0.12, 0.04, -0.02);
  body.add(leftFoot, rightFoot);

  const thobe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.32, 8), mats.bone);
  thobe.position.y = 0.72;
  addInkEdges(thobe, mats.inkLine, 35);
  body.add(thobe);

  const cloakMat = new THREE.MeshStandardMaterial({ color: '#3B2F26', roughness: 0.92 });
  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.4, 0.98, 8), cloakMat);
  cloak.position.set(0, 0.92, -0.02);
  addInkEdges(cloak, mats.inkLine, 35);
  body.add(cloak);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.1, 8), mats.woodDark);
  belt.position.y = 0.85;
  body.add(belt);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#A17450', roughness: 0.85 })
  );
  head.position.y = 1.54;
  body.add(head);

  const ghutra = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.42, 8), mats.saduSolid);
  ghutra.position.set(0, 1.6, -0.02);
  addInkEdges(ghutra, mats.inkLine, 28);
  body.add(ghutra);

  const agal = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 6, 14), mats.charcoal);
  agal.rotation.x = Math.PI / 2;
  agal.position.y = 1.7;
  body.add(agal);

  // Handheld angled brass lantern for raking light over night sand tracks
  const lanternBulb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.095, 0),
    new THREE.MeshBasicMaterial({ color: '#FFD27D' })
  );
  lanternBulb.position.set(0.38, 0.88, 0.34);
  lanternBulb.visible = false;
  body.add(lanternBulb);

  const lanternLight = new THREE.PointLight('#FFC36B', 0, 12, 1.45);
  lanternLight.position.set(0.55, 0.85, 0.65);
  body.add(lanternLight);

  root.add(body);
  enableShadows(root);

  return { root, body, leftFoot, rightFoot, lanternLight, lanternBulb };
}
