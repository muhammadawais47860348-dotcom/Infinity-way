import * as THREE from 'three';

export interface ProceduralTextures {
  trackBed: THREE.CanvasTexture;
  trackBump: THREE.CanvasTexture;
  platformSlab: THREE.CanvasTexture;
  modernFacadeWarm: THREE.CanvasTexture;
  modernFacadeStone: THREE.CanvasTexture;
  futureFacadeEco: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skyDomeModern: THREE.CanvasTexture;
  skyDomeFuture: THREE.CanvasTexture;
  barrierStripes: THREE.CanvasTexture;
  grassGround: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAniso: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  // 1. Railroad Ballast + Timber Sleepers + 3-lane rails base
  const [tbCanvas, tbCtx] = makeCanvas(512, 512);
  tbCtx.fillStyle = '#c4b8a4';
  tbCtx.fillRect(0, 0, 512, 512);
  // Subtle gravel speckles in warm natural stone hues (NO black/purple)
  let rng = 12345;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const sz = 2 + rand() * 4;
    const shade = 152 + Math.floor(rand() * 58);
    const r = Math.min(235, shade + 10);
    const g = Math.min(228, shade + 2);
    const b = Math.max(110, shade - 16);
    tbCtx.fillStyle = `rgb(${r},${g},${b})`;
    tbCtx.fillRect(x, y, sz, sz);
  }
  // Wooden railway sleepers spaced evenly
  for (let row = 0; row < 8; row++) {
    const y = row * 64 + 14;
    tbCtx.fillStyle = '#755b43';
    tbCtx.fillRect(14, y, 484, 22);
    tbCtx.fillStyle = '#8b6f54';
    tbCtx.fillRect(14, y + 2, 484, 6);
    tbCtx.fillStyle = '#5c4632';
    tbCtx.fillRect(14, y + 18, 484, 4);
  }
  // Subtle lane divider ballast bands
  tbCtx.fillStyle = 'rgba(130, 114, 92, 0.28)';
  tbCtx.fillRect(0, 0, 22, 512);
  tbCtx.fillRect(490, 0, 22, 512);
  const trackBed = configureTexture(tbCanvas, 3, 22, true, maxAniso);

  // 1b. Track grayscale bump map
  const [bumpCanvas, bumpCtx] = makeCanvas(256, 256);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 95 + Math.floor(rand() * 90);
    bumpCtx.fillStyle = `rgb(${v},${v},${v})`;
    bumpCtx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }
  for (let row = 0; row < 8; row++) {
    bumpCtx.fillStyle = '#dcdcdc';
    bumpCtx.fillRect(8, row * 32 + 7, 240, 11);
  }
  const trackBump = configureTexture(bumpCanvas, 3, 22, false, maxAniso);

  // 2. Concrete platform slab with safety edge line
  const [pfCanvas, pfCtx] = makeCanvas(256, 256);
  pfCtx.fillStyle = '#dcd5c7';
  pfCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    pfCtx.strokeStyle = 'rgba(135, 122, 102, 0.35)';
    pfCtx.lineWidth = 2;
    pfCtx.beginPath();
    pfCtx.moveTo(0, y);
    pfCtx.lineTo(256, y);
    pfCtx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    pfCtx.beginPath();
    pfCtx.moveTo(x, 0);
    pfCtx.lineTo(x, 256);
    pfCtx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    const v = 195 + Math.floor(rand() * 35);
    pfCtx.fillStyle = `rgba(${v},${v - 5},${v - 14},0.35)`;
    pfCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  const platformSlab = configureTexture(pfCanvas, 1, 18, true, maxAniso);

  // 3. Modern City warm terracotta brick facade with sunlit sky-reflecting windows
  const [mfCanvas, mfCtx] = makeCanvas(256, 512);
  mfCtx.fillStyle = '#c88062';
  mfCtx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 32; row++) {
    const y = row * 16;
    mfCtx.fillStyle = row % 2 === 0 ? 'rgba(176,101,72,0.4)' : 'rgba(220,164,132,0.28)';
    mfCtx.fillRect(0, y, 256, 2);
  }
  // Windows reflecting daylight sky blue & warm cream blinds
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = 18 + c * 60;
      const wy = 24 + r * 60;
      mfCtx.fillStyle = '#eee6d8';
      mfCtx.fillRect(wx - 4, wy - 4, 42, 46);
      const grad = mfCtx.createLinearGradient(wx, wy, wx, wy + 38);
      grad.addColorStop(0, '#6fb4de');
      grad.addColorStop(0.55, '#9ed1ec');
      grad.addColorStop(1, '#d8e8eb');
      mfCtx.fillStyle = grad;
      mfCtx.fillRect(wx, wy, 34, 38);
      // Mullions
      mfCtx.fillStyle = '#e5dcc9';
      mfCtx.fillRect(wx + 16, wy, 2, 38);
      mfCtx.fillRect(wx, wy + 18, 34, 2);
    }
  }
  const modernFacadeWarm = configureTexture(mfCanvas, 1, 1, true, maxAniso);

  // 4. Modern City warm sandstone office facade
  const [msCanvas, msCtx] = makeCanvas(256, 512);
  msCtx.fillStyle = '#dfd2bc';
  msCtx.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 10; r++) {
    const wy = 16 + r * 50;
    msCtx.fillStyle = '#c8b89d';
    msCtx.fillRect(0, wy + 34, 256, 6);
    for (let c = 0; c < 4; c++) {
      const wx = 14 + c * 60;
      const g = msCtx.createLinearGradient(wx, wy, wx + 44, wy + 30);
      g.addColorStop(0, '#5a99be');
      g.addColorStop(1, '#a9d7eb');
      msCtx.fillStyle = g;
      msCtx.fillRect(wx, wy, 44, 30);
      msCtx.strokeStyle = '#efe8da';
      msCtx.lineWidth = 2;
      msCtx.strokeRect(wx, wy, 44, 30);
    }
  }
  const modernFacadeStone = configureTexture(msCanvas, 1, 1, true, maxAniso);

  // 5. Future City sunlit white limestone + eco-teal glass + green terrace strips
  const [ffCanvas, ffCtx] = makeCanvas(256, 512);
  ffCtx.fillStyle = '#f2efe7';
  ffCtx.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 8; r++) {
    const y = 14 + r * 62;
    const g = ffCtx.createLinearGradient(0, y, 256, y + 36);
    g.addColorStop(0, '#5eaeb2');
    g.addColorStop(0.5, '#9ed4d2');
    g.addColorStop(1, '#d4ece9');
    ffCtx.fillStyle = g;
    ffCtx.fillRect(10, y, 236, 36);
    // Warm cedar vertical fins
    ffCtx.fillStyle = '#ba8f64';
    for (let x = 22; x < 240; x += 36) {
      ffCtx.fillRect(x, y - 4, 6, 44);
    }
    // Every other floor has a lush green balcony garden strip
    if (r % 2 === 1) {
      ffCtx.fillStyle = '#539452';
      ffCtx.fillRect(8, y + 34, 240, 10);
      ffCtx.fillStyle = '#79ba66';
      ffCtx.fillRect(12, y + 32, 232, 5);
    }
  }
  const futureFacadeEco = configureTexture(ffCanvas, 1, 1, true, maxAniso);

  // 6. Soft radial contact shadow disc (warm umber, NO pure black)
  const [csCanvas, csCtx] = makeCanvas(128, 128);
  const grad = csCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(66, 55, 42, 0.52)');
  grad.addColorStop(0.55, 'rgba(66, 55, 42, 0.24)');
  grad.addColorStop(1, 'rgba(66, 55, 42, 0.0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 7. Daylight sky domes (modern bright azure + future sunlit sky-mint)
  const makeSkyTex = (top: string, mid: string, horizon: string, sunTint: string) => {
    const [c, ctx] = makeCanvas(512, 256);
    const sg = ctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, top);
    sg.addColorStop(0.36, mid);
    sg.addColorStop(0.62, horizon);
    sg.addColorStop(1, '#cfe8f5');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 256);
    // Soft sun halo
    const sun = ctx.createRadialGradient(340, 102, 8, 340, 102, 88);
    sun.addColorStop(0, '#fffdf2');
    sun.addColorStop(0.32, sunTint);
    sun.addColorStop(1, 'rgba(255, 245, 210, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 512, 256);
    // Crisp soft daylight clouds
    ctx.fillStyle = 'rgba(255, 253, 248, 0.72)';
    for (let i = 0; i < 12; i++) {
      const cx = (i * 48 + 30) % 512;
      const cy = 96 + (i % 3) * 18;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42 + (i % 4) * 8, 11 + (i % 2) * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const skyDomeModern = makeSkyTex('#2b82c4', '#5cb0e6', '#b8e0f6', 'rgba(255,235,170,0.6)');
  const skyDomeFuture = makeSkyTex('#2d8cb3', '#66bdd1', '#c7ebe7', 'rgba(255,242,190,0.55)');

  // 8. Barrier caution stripes (natural terracotta & warm ivory)
  const [brCanvas, brCtx] = makeCanvas(256, 64);
  brCtx.fillStyle = '#f5eee0';
  brCtx.fillRect(0, 0, 256, 64);
  brCtx.fillStyle = '#c85a3f';
  for (let x = -64; x < 320; x += 48) {
    brCtx.beginPath();
    brCtx.moveTo(x, 64);
    brCtx.lineTo(x + 24, 64);
    brCtx.lineTo(x + 48, 0);
    brCtx.lineTo(x + 24, 0);
    brCtx.closePath();
    brCtx.fill();
  }
  const barrierStripes = configureTexture(brCanvas, 1, 1, true, maxAniso);

  // 9. Natural green grass embankment texture
  const [grCanvas, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#6da659';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const shade = rand();
    grCtx.fillStyle = shade < 0.33 ? '#5c934b' : shade < 0.66 ? '#7cb363' : '#85ba6a';
    grCtx.fillRect(rand() * 256, rand() * 256, 3, 6);
  }
  const grassGround = configureTexture(grCanvas, 6, 24, true, maxAniso);

  return {
    trackBed,
    trackBump,
    platformSlab,
    modernFacadeWarm,
    modernFacadeStone,
    futureFacadeEco,
    contactShadow,
    skyDomeModern,
    skyDomeFuture,
    barrierStripes,
    grassGround,
    dispose: () => {
      trackBed.dispose();
      trackBump.dispose();
      platformSlab.dispose();
      modernFacadeWarm.dispose();
      modernFacadeStone.dispose();
      futureFacadeEco.dispose();
      contactShadow.dispose();
      skyDomeModern.dispose();
      skyDomeFuture.dispose();
      barrierStripes.dispose();
      grassGround.dispose();
    },
  };
}
