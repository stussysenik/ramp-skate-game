/**
 * logoTexture.ts — Ramp branding drawn onto <canvas> and uploaded as textures.
 *
 * Drawing the wordmark + a credit-card prop ourselves (instead of loading a
 * font/SVG over the network) means the branding ALWAYS renders, even offline,
 * and gives us crisp control over the Ramp look: near-black + lime accent.
 *
 * Each helper returns a THREE.CanvasTexture ready to drop on a material's map.
 */

import * as THREE from 'three';

const LIME = '#d6fb51';
const INK = '#0b0b0d';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The little "ramp" mark: a right-triangle wedge = a literal ramp. */
function drawRampMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.lineTo(x + s, y + s);
  ctx.lineTo(x + s, y);
  ctx.closePath();
  ctx.fill();
}

function finalize(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Transparent wordmark for wall billboards: a ramp wedge + "ramp" in lime.
 */
export function makeWordmarkTexture(color = LIME): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  drawRampMark(ctx, 120, 96, 190, color);

  ctx.fillStyle = color;
  ctx.font = '900 250px Arial, Helvetica, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('ramp', 360, 200);
  return finalize(c);
}

/**
 * Wordmark on a bold ink panel — reads loud against the bright light-theme sky.
 */
export function makeBillboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = INK;
  roundRect(ctx, 0, 0, c.width, c.height, 48);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = LIME;
  roundRect(ctx, 22, 22, c.width - 44, c.height - 44, 34);
  ctx.stroke();

  drawRampMark(ctx, 130, 100, 180, LIME);
  ctx.fillStyle = LIME;
  ctx.font = '900 240px Arial, Helvetica, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('ramp', 360, 196);
  return finalize(c);
}

/**
 * A Ramp credit card prop — the literal "ramp card" the game is promoting.
 * Standard card aspect (~1.585:1). Lime accents on ink, chip, masked number.
 */
export function makeCardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1012;
  c.height = 638;
  const ctx = c.getContext('2d')!;

  // Card body with a subtle vertical sheen.
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#16161a');
  g.addColorStop(1, INK);
  ctx.fillStyle = g;
  roundRect(ctx, 0, 0, c.width, c.height, 56);
  ctx.fill();

  // Lime hairline frame.
  ctx.strokeStyle = 'rgba(214,251,81,0.55)';
  ctx.lineWidth = 4;
  roundRect(ctx, 18, 18, c.width - 36, c.height - 36, 44);
  ctx.stroke();

  // Wordmark.
  drawRampMark(ctx, 70, 70, 66, LIME);
  ctx.fillStyle = LIME;
  ctx.font = '900 96px Arial, Helvetica, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('ramp', 156, 108);

  // Chip.
  const chip = ctx.createLinearGradient(70, 240, 190, 330);
  chip.addColorStop(0, '#e9e2a1');
  chip.addColorStop(1, '#b6a94f');
  ctx.fillStyle = chip;
  roundRect(ctx, 70, 240, 124, 92, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(132, 240); ctx.lineTo(132, 332);
  ctx.moveTo(70, 286); ctx.lineTo(194, 286);
  ctx.stroke();

  // Masked number.
  ctx.fillStyle = '#f4f4f0';
  ctx.font = '700 70px "Courier New", monospace';
  ctx.fillText('••••  ••••  ••••  0625', 70, 440);

  // Footer.
  ctx.fillStyle = 'rgba(244,244,240,0.65)';
  ctx.font = '700 40px Arial, sans-serif';
  ctx.fillText('SKATE CLUB', 70, 540);
  ctx.fillStyle = LIME;
  ctx.textAlign = 'right';
  ctx.fillText('UNLIMITED AIR', c.width - 70, 540);
  ctx.textAlign = 'left';

  return finalize(c);
}

/**
 * A courtside product banner — the in-world advertising that gives the arena a
 * Ramp personality and carries the pitch. `product` is the headline (e.g. BILL
 * PAY); `tagline` is the wink beneath it (e.g. "nothing but net"). On an ink
 * panel with the wordmark, it reads loud against the bright sky.
 */
export function makeProductBillboard(product: string, tagline = '', accent = LIME): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = INK;
  roundRect(ctx, 0, 0, c.width, c.height, 48);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = accent;
  roundRect(ctx, 22, 22, c.width - 44, c.height - 44, 34);
  ctx.stroke();

  drawRampMark(ctx, 96, 70, 120, accent);
  ctx.fillStyle = accent;
  ctx.font = '900 150px Arial, Helvetica, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('ramp', 240, 122);

  ctx.fillStyle = '#f6f6f2';
  ctx.font = '800 108px Arial, Helvetica, sans-serif';
  ctx.fillText(product.toUpperCase(), 96, 250);

  if (tagline) {
    ctx.fillStyle = accent;
    ctx.font = '700 52px Arial, Helvetica, sans-serif';
    ctx.fillText(tagline, 98, 330);
  }
  return finalize(c);
}

/**
 * Orange leather basketball skin: a soft top-lit gradient + the classic seam
 * pattern (equator, meridians, two curved side panels). Wrapped on a sphere it
 * tumbles like a real ball — the look the 3D hoops revive is built around.
 */
export function makeBasketballTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Leather base with a soft top-light sheen.
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#f2913a');
  g.addColorStop(0.5, '#e07b22');
  g.addColorStop(1, '#c9661a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#1a1411';
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;

  // Equator + the two meridian seams (front/back wrap).
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(1024, 256); //          equator
  ctx.moveTo(512, 0);
  ctx.lineTo(512, 512); //           centre meridian
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 512); //             wrap meridian (left edge)
  ctx.moveTo(1024, 0);
  ctx.lineTo(1024, 512); //          wrap meridian (right edge)
  ctx.stroke();

  // The signature curved panel seams either side of centre.
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.quadraticCurveTo(180, 256, 256, 512);
  ctx.moveTo(768, 0);
  ctx.quadraticCurveTo(844, 256, 768, 512);
  ctx.stroke();

  return finalize(c);
}
