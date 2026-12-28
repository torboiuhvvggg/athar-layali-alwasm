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

function buildOverturnedSaddle(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.85, 0.62, 0.014);

  // Subtle dark crimson stain hint on sand right beside overturned saddle (from GDD opening)
  const stainMat = new THREE.MeshBasicMaterial({
    color: PALETTE.saduRedDark,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const stain = new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), stainMat);
  stain.rotation.x = -Math.PI / 2;
  stain.scale.set(1.25, 0.85, 1);
  stain.position.set(-0.22, 0.019, 0.14);
  g.add(stain);

  const saddle = new THREE.Group();
  // Turned over on its side
  saddle.position.y = 0.32;
  saddle.rotation.z = 2.05;
  saddle.rotation.x = 0.28;

  // Wooden saddle arch frame (غبيط / شداد)
  const frameBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.66), mats.woodMid);
  addInkEdges(frameBase, mats.inkLine);
  saddle.add(frameBase);

  const frontArch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.72, 6), mats.woodDark);
  frontArch.position.set(0.36, 0.32, 0);
  frontArch.rotation.z = -0.35;
  addInkEdges(frontArch, mats.inkLine);
  saddle.add(frontArch);

  const backArch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.66, 6), mats.woodDark);
  backArch.position.set(-0.36, 0.29, 0);
  backArch.rotation.z = 0.35;
  addInkEdges(backArch, mats.inkLine);
  saddle.add(backArch);

  // Red woven saddle blanket tucked onto the frame
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.78), mats.saduTrim);
  blanket.position.set(0, 0.12, 0);
  addInkEdges(blanket, mats.inkLine);
  saddle.add(blanket);

  g.add(saddle);

  // Subtle brass-colored ground focus ring so players notice the opening landmark
  const markerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.84, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.saduRed,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  markerRing.rotation.x = -Math.PI / 2;
  markerRing.position.y = 0.02;
  g.add(markerRing);

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      const pulse = 0.22 + Math.sin(elapsed * 2.2) * 0.12;
      (markerRing.material as THREE.MeshBasicMaterial).opacity = pulse;
    },
  };
}

function buildSheikhAwwad(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.52, 0.52, 0.015);

  const bodyGroup = new THREE.Group();

  // Flowing bone-white thobe
  const thobe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.38, 8), mats.bone);
  thobe.position.y = 0.69;
  addInkEdges(thobe, mats.inkLine, 35);
  bodyGroup.add(thobe);

  // Heavy dark wool bisht draped over shoulders
  const bisht = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.18, 8, 1, false, 0.4, Math.PI * 1.72), mats.charcoal);
  bisht.position.y = 0.8;
  bisht.rotation.y = Math.PI * 0.14;
  addInkEdges(bisht, mats.inkLine, 35);
  bodyGroup.add(bisht);

  // Gold zari trim strip along bisht collar
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.84, 0.06), mats.brass);
  trim.position.set(0.11, 0.92, 0.31);
  bodyGroup.add(trim);
  const trimL = trim.clone();
  trimL.position.x = -0.11;
  bodyGroup.add(trimL);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#A97C56', roughness: 0.85 })
  );
  head.position.y = 1.56;
  bodyGroup.add(head);

  // White/red-tinted shemagh & black agal
  const ghutra = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 8), mats.bone);
  ghutra.position.set(0, 1.62, -0.02);
  addInkEdges(ghutra, mats.inkLine, 30);
  bodyGroup.add(ghutra);

  const agal = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.032, 6, 14), mats.charcoal);
  agal.rotation.x = Math.PI / 2;
  agal.position.y = 1.73;
  bodyGroup.add(agal);

  // Walking staff held in right hand
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.38, 6), mats.woodMid);
  staff.position.set(0.42, 0.69, 0.16);
  staff.rotation.z = -0.06;
  bodyGroup.add(staff);

  g.add(bodyGroup);
  enableShadows(g);

  return {
    group: g,
    update: (elapsed: number) => {
      bodyGroup.position.y = Math.sin(elapsed * 1.6) * 0.018;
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

function buildColdDallah(mats: SharedMaterials): AnimatedAssetHandle {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.72, 0.72, 0.012);

  // Cold gray ash patch
  const ashMat = new THREE.MeshStandardMaterial({
    color: '#5B5650',
    roughness: 0.98,
    flatShading: true,
  });
  const ashPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.08, 10), ashMat);
  ashPatch.position.y = 0.04;
  addInkEdges(ashPatch, mats.inkLine, 30);
  g.add(ashPatch);

  // A few small cold stones
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mats.stone);
    st.scale.set(1.1, 0.7, 0.95);
    st.position.set(Math.cos(a) * 0.44, 0.08, Math.sin(a) * 0.44);
    g.add(st);
  }

  // Darkened cold brass dallah
  const coldBrass = new THREE.MeshStandardMaterial({
    color: '#7A623A',
    roughness: 0.62,
    metalness: 0.55,
  });
  const dBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.22, 8), coldBrass);
  dBase.position.set(0.04, 0.16, -0.04);
  const dNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.17, 8), coldBrass);
  dNeck.position.set(0.04, 0.33, -0.04);
  const dLid = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 8), coldBrass);
  dLid.position.set(0.04, 0.46, -0.04);
  const dSpout = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.19, 6), coldBrass);
  dSpout.position.set(0.16, 0.31, -0.04);
  dSpout.rotation.z = -0.85;
  g.add(dBase, dNeck, dLid, dSpout);

  // Two finjan cups (clue indicator!)
  for (const [cx, cz] of [
    [-0.18, 0.22],
    [0.24, 0.2],
  ]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.075, 8), mats.bone);
    cup.position.set(cx, 0.1, cz);
    addInkEdges(cup, mats.inkLine, 35);
    g.add(cup);
  }

  // Subtle pulsing clue ring
  const clueRing = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.65, 24),
    new THREE.MeshBasicMaterial({
      color: PALETTE.sand,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  clueRing.rotation.x = -Math.PI / 2;
  clueRing.position.y = 0.02;
  g.add(clueRing);

  enableShadows(g);
  return {
    group: g,
    update: (elapsed: number) => {
      (clueRing.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(elapsed * 2.1) * 0.12;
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
    case 'guest_tent':
      return buildGuestTent(mats);
    case 'carpet_majlis':
      return buildMajlisCarpet(mats);
    case 'firepit':
      return buildFirepit(mats);
    case 'overturned_saddle':
      return buildOverturnedSaddle(mats);
    case 'sheikh_awwad':
      return buildSheikhAwwad(mats);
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
    case 'awsaj_shrub':
      return buildAwsajShrub(mats);
    case 'cold_dallah':
      return buildColdDallah(mats);
  }
}

/**
 * مجسم مِطلق (اللاعب) — شخصية قصّاص الأثر بشكل مبسط قابل للاستبدال بـ glTF لاحقًا.
 */
export function buildMutlaqCharacter(mats: SharedMaterials): {
  root: THREE.Group;
  body: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
} {
  const root = new THREE.Group();
  root.name = 'mutlaq_player';
  addContactShadow(root, mats, 0.56, 0.56, 0.018);

  const body = new THREE.Group();

  // Sandals/feet for subtle walking stride cue
  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), mats.woodDark);
  leftFoot.position.set(-0.12, 0.04, 0.02);
  const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), mats.woodDark);
  rightFoot.position.set(0.12, 0.04, -0.02);
  body.add(leftFoot, rightFoot);

  // Inner weathered bone-white thobe
  const thobe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.32, 8), mats.bone);
  thobe.position.y = 0.72;
  addInkEdges(thobe, mats.inkLine, 35);
  body.add(thobe);

  // Dark desert cloak / weathered farwa over shoulders
  const cloakMat = new THREE.MeshStandardMaterial({
    color: '#3B2F26',
    roughness: 0.92,
  });
  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.4, 0.98, 8), cloakMat);
  cloak.position.set(0, 0.92, -0.02);
  addInkEdges(cloak, mats.inkLine, 35);
  body.add(cloak);

  // Leather belt & tracker pouch (distinct silhouette from Sheikh Awwad)
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.1, 8), mats.woodDark);
  belt.position.y = 0.85;
  body.add(belt);

  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.1), mats.saduSolid);
  pouch.position.set(-0.28, 0.78, 0.12);
  addInkEdges(pouch, mats.inkLine);
  body.add(pouch);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#A17450', roughness: 0.85 })
  );
  head.position.y = 1.54;
  body.add(head);

  // Red-accented ghutra/shemagh & black agal (immediately readable against sand & black tent!)
  const ghutra = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.42, 8), mats.saduSolid);
  ghutra.position.set(0, 1.6, -0.02);
  addInkEdges(ghutra, mats.inkLine, 28);
  body.add(ghutra);

  const agal = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 6, 14), mats.charcoal);
  agal.rotation.x = Math.PI / 2;
  agal.position.y = 1.7;
  body.add(agal);

  // Facing nose/collar indicator notch on front (+Z) so facing direction is unmistakably clear
  const collarTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.12), mats.bone);
  collarTip.position.set(0, 1.38, 0.22);
  body.add(collarTip);

  root.add(body);
  enableShadows(root);

  return { root, body, leftFoot, rightFoot };
}
