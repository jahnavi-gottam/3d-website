import * as THREE from 'three';

export interface ProceduralTextureSet {
  travertineMap: THREE.CanvasTexture;
  travertineBump: THREE.CanvasTexture;
  paverMap: THREE.CanvasTexture;
  windowGlowMap: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Honed Roman Travertine Albedo
  const travCanvas = document.createElement('canvas');
  travCanvas.width = 512;
  travCanvas.height = 512;
  const tCtx = travCanvas.getContext('2d')!;
  tCtx.fillStyle = '#ddd5c7';
  tCtx.fillRect(0, 0, 512, 512);

  // Subtle horizontal sedimentary veining
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.045) * 6 + Math.cos(y * 0.13) * 3;
    const shade = 212 + Math.round(wave);
    tCtx.fillStyle = `rgba(${shade}, ${shade - 8}, ${shade - 20}, 0.28)`;
    tCtx.fillRect(0, y, 512, 2);
  }
  // Fine stone block joints
  tCtx.strokeStyle = 'rgba(130, 118, 102, 0.22)';
  tCtx.lineWidth = 1.5;
  for (let y = 0; y < 512; y += 64) {
    tCtx.beginPath();
    tCtx.moveTo(0, y);
    tCtx.lineTo(512, y);
    tCtx.stroke();
    const offset = (y / 64) % 2 === 0 ? 0 : 64;
    for (let x = offset; x < 512; x += 128) {
      tCtx.beginPath();
      tCtx.moveTo(x, y);
      tCtx.lineTo(x, y + 64);
      tCtx.stroke();
    }
  }
  const travertineMap = new THREE.CanvasTexture(travCanvas);
  travertineMap.colorSpace = THREE.SRGBColorSpace;
  travertineMap.wrapS = THREE.RepeatWrapping;
  travertineMap.wrapT = THREE.RepeatWrapping;
  travertineMap.repeat.set(2, 1);
  travertineMap.anisotropy = maxAnisotropy;

  // 2. Travertine Bump Map (Linear)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    const v = i % 2 === 0 ? 150 : 105;
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(px, py, 6, 1.5);
  }
  const travertineBump = new THREE.CanvasTexture(bumpCanvas);
  travertineBump.wrapS = THREE.RepeatWrapping;
  travertineBump.wrapT = THREE.RepeatWrapping;
  travertineBump.repeat.set(2, 1);

  // 3. Granite Promenade Pavers
  const paverCanvas = document.createElement('canvas');
  paverCanvas.width = 512;
  paverCanvas.height = 512;
  const pCtx = paverCanvas.getContext('2d')!;
  pCtx.fillStyle = '#484d54';
  pCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 64) {
      const jitter = ((Math.sin(x * 0.13 + y * 0.27) + 1) * 0.5) * 14 - 7;
      const base = Math.round(74 + jitter);
      pCtx.fillStyle = `rgb(${base}, ${base + 3}, ${base + 7})`;
      pCtx.fillRect(x + 1, y + 1, 62, 30);
    }
  }
  const paverMap = new THREE.CanvasTexture(paverCanvas);
  paverMap.colorSpace = THREE.SRGBColorSpace;
  paverMap.wrapS = THREE.RepeatWrapping;
  paverMap.wrapT = THREE.RepeatWrapping;
  paverMap.repeat.set(16, 12);
  paverMap.anisotropy = maxAnisotropy;

  // 4. Curtain Wall Window Interior Depth & Warm Glow Map
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 512;
  winCanvas.height = 256;
  const wCtx = winCanvas.getContext('2d')!;
  wCtx.fillStyle = '#18242e';
  wCtx.fillRect(0, 0, 512, 256);

  const bayCount = 8;
  const bayW = 512 / bayCount;
  for (let i = 0; i < bayCount; i++) {
    const lit = (i * 5 + 3) % 7 !== 0;
    const gx = i * bayW;
    const grad = wCtx.createLinearGradient(gx, 0, gx, 256);
    if (lit) {
      grad.addColorStop(0, '#ffe3b3');
      grad.addColorStop(0.55, '#c89b62');
      grad.addColorStop(1, '#3b2e23');
    } else {
      grad.addColorStop(0, '#2a3946');
      grad.addColorStop(1, '#141d24');
    }
    wCtx.fillStyle = grad;
    wCtx.fillRect(gx + 5, 10, bayW - 10, 236);

    // Subtle interior soffit ceiling band
    wCtx.fillStyle = 'rgba(255, 244, 224, 0.32)';
    wCtx.fillRect(gx + 5, 10, bayW - 10, 26);

    // Dark bronze mullion divider
    wCtx.fillStyle = '#201c19';
    wCtx.fillRect(gx, 0, 5, 256);
  }
  const windowGlowMap = new THREE.CanvasTexture(winCanvas);
  windowGlowMap.colorSpace = THREE.SRGBColorSpace;
  windowGlowMap.wrapS = THREE.RepeatWrapping;
  windowGlowMap.wrapT = THREE.ClampToEdgeWrapping;
  windowGlowMap.anisotropy = maxAnisotropy;

  // 5. Procedural Water Ripple Normal Map
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 256;
  waterCanvas.height = 256;
  const nCtx = waterCanvas.getContext('2d')!;
  const imgData = nCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const dx =
        Math.cos((x / 256) * Math.PI * 12 + Math.sin((y / 256) * Math.PI * 6)) * 0.4 +
        Math.cos((x / 256) * Math.PI * 24 - (y / 256) * Math.PI * 8) * 0.25;
      const dy =
        Math.sin((y / 256) * Math.PI * 10 + Math.cos((x / 256) * Math.PI * 8)) * 0.4 +
        Math.sin((y / 256) * Math.PI * 20 + (x / 256) * Math.PI * 6) * 0.25;
      imgData.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      imgData.data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      imgData.data[idx + 2] = 240;
      imgData.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(imgData, 0, 0);
  const waterNormalMap = new THREE.CanvasTexture(waterCanvas);
  waterNormalMap.wrapS = THREE.RepeatWrapping;
  waterNormalMap.wrapT = THREE.RepeatWrapping;
  waterNormalMap.repeat.set(14, 14);

  // 6. Soft Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const rad = sCtx.createRadialGradient(128, 128, 18, 128, 128, 128);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  rad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  return {
    travertineMap,
    travertineBump,
    paverMap,
    windowGlowMap,
    waterNormalMap,
    contactShadowMap,
    dispose: () => {
      travertineMap.dispose();
      travertineBump.dispose();
      paverMap.dispose();
      windowGlowMap.dispose();
      waterNormalMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
