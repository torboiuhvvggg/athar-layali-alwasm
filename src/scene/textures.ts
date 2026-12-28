import * as THREE from 'three';

/**
 * خامات إجرائية مرسومة على Canvas تعطي إحساس الحبر والألوان الترابية ونقش السدو
 * باستخدام لوحة ألوان «أثر: ليالي الوسم» الرسمية.
 */
export const PALETTE = {
  sand: '#D9B77C',
  sandDark: '#BE975B',
  sandShadow: '#9B7A4B',
  saduRed: '#9C3B2E',
  saduRedDark: '#6F261C',
  baitBlack: '#1E1A17',
  baitCharcoal: '#2E2823',
  indigoNight: '#1F2A44',
  indigoMist: '#32405F',
  boneWhite: '#F1E9DA',
  inkLine: '#1A1410',
  emberOrange: '#E88A3E',
  emberCore: '#F6C86E',
  shrubSage: '#66634B',
  stoneWarm: '#8C785E',
  woodDark: '#4D3624',
  woodMid: '#6E4F34',
} as const;

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for procedural texture.');
  }
  return [canvas, ctx];
}

/** Deterministic pseudo-random helper so desert textures are consistent */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSandTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  const rand = mulberry32(4219);

  // Base warm desert sand
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic wind-swept dune ripples with soft illustrated feel
  for (let y = 0; y < size; y += 22) {
    ctx.beginPath();
    ctx.strokeStyle = y % 44 === 0 ? 'rgba(130, 96, 52, 0.14)' : 'rgba(241, 233, 218, 0.11)';
    ctx.lineWidth = y % 44 === 0 ? 3.2 : 1.8;
    const phase = rand() * Math.PI * 2;
    const amp = 6 + rand() * 5;
    for (let x = 0; x <= size; x += 16) {
      const wave =
        Math.sin((x / size) * Math.PI * 2 + phase) * amp +
        Math.cos((x / size) * Math.PI * 4 - phase * 0.6) * 2.2;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Fine sand grain & subtle ink stipples
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.5;
    const pick = rand();
    if (pick < 0.48) {
      ctx.fillStyle = 'rgba(155, 118, 68, 0.15)';
    } else if (pick < 0.86) {
      ctx.fillStyle = 'rgba(241, 233, 218, 0.18)';
    } else {
      ctx.fillStyle = 'rgba(30, 26, 23, 0.10)';
    }
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8.5, 8.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBaitHairTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const rand = mulberry32(991);

  ctx.fillStyle = '#2A231E';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle hand-woven goat-hair horizontal stripes
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = rand() > 0.45 ? 'rgba(84, 68, 54, 0.40)' : 'rgba(18, 14, 12, 0.36)';
    ctx.fillRect(0, y, 256, 2 + rand() * 2);
  }

  // Bone-white woven seam lines (characteristic of Bait Al-Sha'ar)
  ctx.fillStyle = 'rgba(241, 233, 218, 0.22)';
  ctx.fillRect(0, 48, 256, 3.5);
  ctx.fillRect(0, 128, 256, 4.5);
  ctx.fillRect(0, 206, 256, 3.5);

  // Fine cross-hatch threads
  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 240, 215, 0.06)' : 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(x, 0, 1, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSaduPatternTexture(repeatX = 4, repeatY = 1): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = PALETTE.saduRed;
  ctx.fillRect(0, 0, w, h);

  // Top and bottom black & bone bands
  ctx.fillStyle = PALETTE.baitBlack;
  ctx.fillRect(0, 0, w, 18);
  ctx.fillRect(0, h - 18, w, 18);

  ctx.fillStyle = PALETTE.boneWhite;
  ctx.fillRect(0, 18, w, 6);
  ctx.fillRect(0, h - 24, w, 6);

  // Center diamond motifs (traditional Sadu geometry)
  const step = 64;
  for (let x = 0; x < w; x += step) {
    const cx = x + step / 2;
    const cy = h / 2;

    // Outer bone diamond
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 26, cy);
    ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx - 26, cy);
    ctx.closePath();
    ctx.fillStyle = PALETTE.boneWhite;
    ctx.fill();

    // Middle black diamond
    ctx.beginPath();
    ctx.moveTo(cx, cy - 19);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 19);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.fillStyle = PALETTE.baitBlack;
    ctx.fill();

    // Inner sand center dot
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx, cy + 7);
    ctx.lineTo(cx - 6, cy);
    ctx.closePath();
    ctx.fillStyle = PALETTE.sand;
    ctx.fill();

    // Small bone teeth on borders
    for (let dx = 8; dx < step; dx += 16) {
      ctx.fillStyle = PALETTE.boneWhite;
      ctx.fillRect(x + dx, 6, 5, 5);
      ctx.fillRect(x + dx, h - 11, 5, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarpetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);

  // Outer woven crimson rug base
  ctx.fillStyle = PALETTE.saduRed;
  ctx.fillRect(0, 0, 512, 256);

  // Dark border frame
  ctx.strokeStyle = PALETTE.baitBlack;
  ctx.lineWidth = 22;
  ctx.strokeRect(16, 16, 480, 224);

  // Bone-white inner frame
  ctx.strokeStyle = PALETTE.boneWhite;
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 32, 448, 192);

  // Horizontal woven Sadu bands
  const bandYs = [58, 128, 198];
  for (const by of bandYs) {
    ctx.fillStyle = PALETTE.baitBlack;
    ctx.fillRect(42, by - 16, 428, 32);

    for (let x = 58; x < 454; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, by - 11);
      ctx.lineTo(x + 12, by);
      ctx.lineTo(x, by + 11);
      ctx.lineTo(x - 12, by);
      ctx.closePath();
      ctx.fillStyle = PALETTE.boneWhite;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, by - 5);
      ctx.lineTo(x + 5, by);
      ctx.lineTo(x, by + 5);
      ctx.lineTo(x - 5, by);
      ctx.closePath();
      ctx.fillStyle = PALETTE.sand;
      ctx.fill();
    }
  }

  // Subtle woven fiber texture
  const rand = mulberry32(303);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(241, 233, 218, 0.06)' : 'rgba(26, 20, 16, 0.08)';
    ctx.fillRect(rand() * 512, rand() * 256, 3, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(26, 20, 16, 0.48)');
  grad.addColorStop(0.55, 'rgba(26, 20, 16, 0.18)');
  grad.addColorStop(1, 'rgba(26, 20, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * يرسم طبع قدم حقيقية في الرمل (عقب + قوس + مشط + أصابع) بحافة رمل مضيئة وظل داخلي عميق.
 */
export function createFootprintTexture(opts: {
  foot: 'left' | 'right';
  heavy?: boolean;
}): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 256);
  ctx.clearRect(0, 0, 128, 256);

  ctx.save();
  if (opts.foot === 'right') {
    ctx.translate(128, 0);
    ctx.scale(-1, 1);
  }

  const deepAlpha = opts.heavy ? 0.88 : 0.7;
  const rimAlpha = opts.heavy ? 0.62 : 0.36;
  const sx = opts.heavy ? 1.12 : 1.0;

  // Raised sunlit sand rim around the heel and ball
  ctx.fillStyle = `rgba(241, 224, 184, ${rimAlpha})`;
  ctx.beginPath();
  ctx.ellipse(64, 198, 28 * sx, 34, 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(62, 106, 36 * sx, 44, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Deep shadow gradient for heel depression
  const heelGrad = ctx.createRadialGradient(66, 198, 4, 64, 198, 28 * sx);
  heelGrad.addColorStop(0, `rgba(54, 34, 15, ${deepAlpha})`);
  heelGrad.addColorStop(0.68, `rgba(82, 54, 24, ${deepAlpha * 0.72})`);
  heelGrad.addColorStop(1, 'rgba(82, 54, 24, 0)');
  ctx.fillStyle = heelGrad;
  ctx.beginPath();
  ctx.ellipse(64, 198, 24 * sx, 30, 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Curved narrow arch connector (makes it unmistakably human!)
  ctx.fillStyle = `rgba(82, 54, 24, ${deepAlpha * 0.45})`;
  ctx.beginPath();
  ctx.ellipse(76, 154, 13 * sx, 28, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Forefoot / ball depression
  const ballGrad = ctx.createRadialGradient(60, 112, 6, 62, 112, 34 * sx);
  ballGrad.addColorStop(0, `rgba(48, 30, 13, ${deepAlpha})`);
  ballGrad.addColorStop(0.7, `rgba(82, 54, 24, ${deepAlpha * 0.76})`);
  ballGrad.addColorStop(1, 'rgba(82, 54, 24, 0)');
  ctx.fillStyle = ballGrad;
  ctx.beginPath();
  ctx.ellipse(62, 110, 31 * sx, 36, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Five distinct toe impressions (big toe on inner side)
  const toes: Array<[number, number, number, number]> = [
    [82, 52, 12.5, 16.5], // big toe
    [60, 48, 9.2, 13],
    [44, 54, 8.2, 11.5],
    [31, 64, 7.2, 10],
    [22, 77, 6.2, 8.5],
  ];
  for (const [tx, ty, rx, ry] of toes) {
    ctx.fillStyle = `rgba(241, 224, 184, ${rimAlpha * 0.7})`;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 2, rx * sx + 2, ry + 2, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(46, 28, 12, ${deepAlpha * 0.92})`;
    ctx.beginPath();
    ctx.ellipse(tx, ty, rx * sx, ry, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * يرسم أثر كفوف ومحو متعجل بالرمل حول القليب المهجور.
 */
export function createHandprintSandTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Brushed palm streaks in sand
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(72, 46, 20, 0.36)' : 'rgba(241, 224, 184, 0.25)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(35 + i * 16, 175 + i * 4);
    ctx.quadraticCurveTo(120, 110 + i * 10, 210 - i * 10, 82 + i * 14);
    ctx.stroke();
  }

  // Distinct palm + 5 finger press marks
  ctx.fillStyle = 'rgba(54, 34, 15, 0.56)';
  ctx.beginPath();
  ctx.ellipse(122, 150, 34, 30, -0.25, 0, Math.PI * 2);
  ctx.fill();
  const fingers: Array<[number, number, number, number, number]> = [
    [164, 146, 10, 22, 0.75],
    [138, 100, 9, 25, 0.15],
    [118, 92, 9, 27, -0.05],
    [98, 98, 8.5, 24, -0.22],
    [82, 114, 7.5, 19, -0.45],
  ];
  for (const [fx, fy, rx, ry, rot] of fingers) {
    ctx.beginPath();
    ctx.ellipse(fx, fy, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle dark crimson spot partially buried under sand
  const blood = ctx.createRadialGradient(148, 172, 4, 148, 172, 26);
  blood.addColorStop(0, 'rgba(118, 30, 22, 0.66)');
  blood.addColorStop(1, 'rgba(118, 30, 22, 0)');
  ctx.fillStyle = blood;
  ctx.fillRect(110, 140, 80, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokePuffTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(96, 96);
  const g = ctx.createRadialGradient(48, 48, 6, 48, 48, 46);
  g.addColorStop(0, 'rgba(222, 214, 200, 0.48)');
  g.addColorStop(0.55, 'rgba(176, 168, 156, 0.18)');
  g.addColorStop(1, 'rgba(176, 168, 156, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(canvas);
}

