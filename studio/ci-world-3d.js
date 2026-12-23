import * as THREE from '/vendor/three/build/three.module.js';
import { RoomEnvironment } from '/vendor/three/examples/jsm/environments/RoomEnvironment.js';

/* ============================================================================
 * CAPTAIN INSTANT — V2 1:1 ROBLOX PARITY 3D WORLD & CHARACTER ENGINE (Three.js)
 * Built for exact frame-for-frame visual match against the Captain Instant
 * reference video (deep Roblox Future Lighting blacks, sculpted swept Roblox
 * hair, warm skin & bold faces, real-time bloom glow, Manhattan sets & crowds)
 * and 100% reproducible across every new episode via declarative blueprints.
 * ============================================================================ */

const RENDER_W = 540;
const RENDER_H = 960;

/* Software WebGL detection per threejs skill (GPU string, never UA) */
function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch (_) {
    return true;
  }
}

/* ============================================================================
 * PROCEDURAL PBR TEXTURES (100% Zero-404 CanvasTextures, SRGBColorSpace)
 * ============================================================================ */
function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createTextureLibrary(maxAniso) {
  const lib = {};

  /* 1. Deep steel-blue glass curtain skyscraper (exact shot_000, shot_001, shot_020) */
  lib.glassTower = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5a6d91');
    g.addColorStop(0.45, '#3e5173');
    g.addColorStop(1, '#26344f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const cols = 10, rows = 14;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = ((r * 7 + c * 13) % 5) * 5;
        ctx.fillStyle = `rgb(${54 + shade},${70 + shade},${98 + shade})`;
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
        ctx.fillStyle = 'rgba(175,198,232,0.14)';
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, (rh - 4) * 0.36);
      }
    }
    ctx.strokeStyle = '#1b2438';
    ctx.lineWidth = 3.5;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h); ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(w, r * rh); ctx.stroke();
    }
  }, 2, 4, maxAniso);

  /* 1b. Pale mist modern apartment tower (shot_000 right background & shot_001 right tower) */
  lib.paleTower = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9aa3ba';
    ctx.fillRect(0, 0, w, h);
    const cols = 12, rows = 20;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = '#b4bccf';
      ctx.fillRect(0, r * rh, w, rh * 0.32);
      for (let c = 0; c < cols; c++) {
        const v = 108 + ((r * 13 + c * 7) % 4) * 8;
        ctx.fillStyle = `rgb(${v},${v + 6},${v + 20})`;
        ctx.fillRect(c * cw + 3, r * rh + rh * 0.35, cw - 6, rh * 0.52);
      }
    }
  }, 1, 3, maxAniso);

  /* 2. Warm NYC brownstone / golden-hour office tower (shot_001, shot_015, shot_045, shot_095) */
  lib.brownstone = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8b6856';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = 0; y < h; y += 14) ctx.fillRect(0, y, w, 2);

    const cols = 6, rows = 8;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = '#65493d';
      ctx.fillRect(0, r * rh, w, 6);
      ctx.fillStyle = '#b69076';
      ctx.fillRect(0, r * rh + 6, w, 3);
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + 11, wy = r * rh + 13, ww = cw - 22, wh = rh - 21;
        const lit = ((r * 11 + c * 5) % 6) === 0;
        ctx.fillStyle = lit ? '#8e6b42' : '#160f0f';
        ctx.fillRect(wx, wy, ww, wh);
        // Window mullions
        ctx.strokeStyle = '#3d2c26';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
        ctx.moveTo(wx, wy + wh * 0.45); ctx.lineTo(wx + ww, wy + wh * 0.45);
        ctx.stroke();
        ctx.fillStyle = '#c9a06c';
        ctx.fillRect(wx - 3, wy + wh, ww + 6, 4);
      }
    }
  }, 2, 3, maxAniso);

  /* 2b. Cream/sandstone downtown office facade (shot_015 sunlit street canyon & shot_030) */
  lib.sandstoneTower = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d4b89c';
    ctx.fillRect(0, 0, w, h);
    const cols = 8, rows = 10;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = '#b4947a';
      ctx.fillRect(0, r * rh, w, 5);
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + 8, wy = r * rh + 10, ww = cw - 16, wh = rh - 16;
        const lit = ((r * 5 + c * 9) % 5) === 0;
        ctx.fillStyle = lit ? '#a88462' : '#2a201e';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = '#7c6252';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, ww, wh);
      }
    }
  }, 2, 4, maxAniso);

  /* 3. Running-bond brick sidewalk pavers (shot_045 vivid yellow-lit bricks & plaza_dusk) */
  lib.brickPaver = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2d2922';
    ctx.fillRect(0, 0, w, h);
    const rows = 16, cols = 8;
    const rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 136 + ((r * 19 + c * 31) & 27);
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        ctx.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, 4);
      }
    }
  }, 6, 12, maxAniso);

  /* 4. Pitch-black asphalt road with crisp double yellow center lines (shot_003, shot_015) */
  lib.asphaltRoad = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#090a0e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      const x = (i * 97) % w, y = (i * 53 + (i >> 3) * 17) % h;
      const v = 14 + (i % 14);
      ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.fillStyle = '#f5c400';
    ctx.fillRect(w * 0.466, 0, w * 0.022, h);
    ctx.fillRect(w * 0.512, 0, w * 0.022, h);
  }, 1, 8, maxAniso);

  /* 4b. Plain dark charcoal asphalt (no center line for plaza/crosswalk zones) */
  lib.darkAsphalt = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#18181e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 73) % w, y = (i * 41 + (i >> 2) * 19) % h;
      const v = 22 + (i % 16);
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }, 6, 6, maxAniso);

  /* 5. Crisp bright white zebra crosswalk stripes on pitch-black asphalt (shot_015) */
  lib.crosswalk = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f6f6f8';
    const stripes = 7;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillRect(i * sw + sw * 0.22, 16, sw * 0.56, h - 32);
    }
  }, 1, 1, maxAniso);

  /* 6. Exact JET-BLACK & RICH GOLD LEAGUE OF GREATNESS stage banner (shot_065!) */
  lib.leagueBanner = makeCanvasTex(512, 768, (ctx, w, h) => {
    ctx.fillStyle = '#020203';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2, cy = 220, R = 104;
    ctx.strokeStyle = '#f8ba00';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.36, 0, Math.PI * 2); ctx.stroke();
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * R * 0.36, cy + Math.sin(ang) * R * 0.36);
      ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8ba00';
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#020203';
    ctx.fillRect(cx - 8, cy - 23, 16, 46);

    // Laurel wreath left & right
    ctx.fillStyle = '#f8ba00';
    for (const side of [-1, 1]) {
      for (let k = 0; k < 10; k++) {
        const ang = Math.PI * 0.56 - k * 0.21;
        const lx = cx + side * Math.cos(ang) * (R + 30);
        const ly = cy + Math.sin(ang) * (R + 30);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (-ang + 0.58));
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // Top gold star
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? 18 : 7.5;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const sx = cx + Math.cos(a) * r, sy = cy - R - 26 + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath(); ctx.fill();

    // Unclipped bold italic gold typography with comfortable horizontal margins
    ctx.save();
    ctx.transform(1, 0, -0.14, 1, 60, 0);
    ctx.fillStyle = '#f8bf00';
    ctx.textAlign = 'center';
    ctx.font = '900 78px Impact, "Arial Black", sans-serif';
    ctx.fillText('LEAGUE OF', cx - 6, 488);
    ctx.font = '900 84px Impact, "Arial Black", sans-serif';
    ctx.fillText('GREATNESS', cx - 6, 588);
    ctx.restore();
  }, 1, 1, maxAniso);

  /* 7. Tall vertical rich gold street banner (shot_001 flanking towers) */
  lib.streetBanner = makeCanvasTex(256, 768, (ctx, w, h) => {
    ctx.fillStyle = '#e0a200';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#121212';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(w / 2, 235, 72, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w / 2, 235, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#121212';
    ctx.fillRect(w / 2 - 6, 211, 12, 48);
    ctx.font = '900 34px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEAGUE OF', w / 2, 445);
    ctx.fillText('GREATNESS', w / 2, 495);
  }, 1, 1, maxAniso);

  /* 7b. US Flag texture for Neoclassical Bank columns (shot_015!) */
  lib.usFlag = makeCanvasTex(256, 160, (ctx, w, h) => {
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#cc1c24' : '#f4f4f6';
      ctx.fillRect(0, (i / 13) * h, w, h / 13 + 1);
    }
    ctx.fillStyle = '#142a66';
    ctx.fillRect(0, 0, w * 0.42, h * (7 / 13));
    ctx.fillStyle = '#ffffff';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillRect(8 + c * 15, 7 + r * 15, 4, 4);
      }
    }
  }, 1, 1, maxAniso);

  /* 8. Fiery swirling golden-orange molten chest orb emblem (512px, exact shot_040!) */
  lib.chestEmblem = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.45, h * 0.38, 16, w * 0.5, h * 0.5, w * 0.52);
    g.addColorStop(0, '#fff794');
    g.addColorStop(0.26, '#ffc214');
    g.addColorStop(0.62, '#f08200');
    g.addColorStop(0.88, '#c25000');
    g.addColorStop(1, '#5a1e00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Organic molten solar plasma ribbons across the disc (exact shot_040!)
    ctx.lineCap = 'round';
    const bands = [
      { y: 132, c: 'rgba(255,248,162,0.58)', lw: 26, amp: 24 },
      { y: 196, c: 'rgba(204,84,0,0.46)',    lw: 24, amp: 28 },
      { y: 256, c: 'rgba(255,232,96,0.62)',  lw: 30, amp: 26 },
      { y: 318, c: 'rgba(186,68,0,0.48)',    lw: 24, amp: 24 },
      { y: 376, c: 'rgba(255,216,74,0.52)',  lw: 22, amp: 20 }
    ];
    for (const b of bands) {
      ctx.strokeStyle = b.c;
      ctx.lineWidth = b.lw;
      ctx.beginPath();
      ctx.moveTo(-16, b.y);
      ctx.bezierCurveTo(w * 0.30, b.y - b.amp, w * 0.68, b.y + b.amp, w + 16, b.y - b.amp * 0.35);
      ctx.stroke();
    }
    // Subtle specular dome sheen on upper-left quadrant
    const sheen = ctx.createRadialGradient(w * 0.38, h * 0.28, 6, w * 0.38, h * 0.28, w * 0.28);
    sheen.addColorStop(0, 'rgba(255,255,220,0.42)');
    sheen.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Crisp dark beveled outer rim
    ctx.strokeStyle = 'rgba(34,12,0,0.72)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 7, 0, Math.PI * 2);
    ctx.stroke();
  }, 1, 1, maxAniso);

  /* 8b. Segmented beveled orange armor texture for Captain Instant boots & gauntlets (512px!) */
  lib.orangeArmor = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f89208');
    g.addColorStop(0.48, '#e27800');
    g.addColorStop(1, '#b65400');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical metallic sheen gradient across plates
    const mg = ctx.createLinearGradient(0, 0, w, 0);
    mg.addColorStop(0, 'rgba(0,0,0,0.14)');
    mg.addColorStop(0.28, 'rgba(255,224,140,0.16)');
    mg.addColorStop(0.55, 'rgba(255,240,180,0.06)');
    mg.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, w, h);

    // Highlight bevel lines directly below each armor seam
    ctx.strokeStyle = 'rgba(255,220,130,0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10, h * 0.36 + 6); ctx.lineTo(w - 10, h * 0.36 + 6);
    ctx.moveTo(10, h * 0.72 + 6); ctx.lineTo(w - 10, h * 0.72 + 6);
    ctx.stroke();

    // Crisp recessed dark-umber armor panel grooves (exact shot_000 & shot_080!)
    ctx.strokeStyle = '#2b1000';
    ctx.lineWidth = 9;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.36); ctx.lineTo(w, h * 0.36);
    ctx.moveTo(0, h * 0.72); ctx.lineTo(w, h * 0.72);
    ctx.moveTo(w * 0.5, h * 0.36); ctx.lineTo(w * 0.5, h * 0.72);
    ctx.stroke();
  }, 1, 1, maxAniso);

  /* 8c. True obsidian pitch-black Captain suit with ultra-subtle dark seam contour (zero grey wash!) */
  lib.captainSuit = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#010102';
    ctx.fillRect(0, 0, w, h);
    // Whisper-subtle dark bronze waistband & collar seam only visible up close
    ctx.fillStyle = '#140a02';
    ctx.fillRect(0, 8, w, 3);
    ctx.fillRect(0, h - 9, w, 3);
  }, 1, 1, maxAniso);

  /* 8d. Lush leafy Roblox foliage texture (shot_000, shot_001, shot_020, shot_045) */
  lib.foliage = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#142c10';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = (i * 67 + (i % 7) * 19) % w;
      const y = (i * 43 + (i % 5) * 29) % h;
      const r = 7 + (i % 10);
      const greens = ['#1c3c16', '#244a1c', '#2e5d22', '#10240d', '#346825'];
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.65, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2, maxAniso);

  /* 8e. Speckled ash mound texture (shot_055) */
  lib.ashTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#928876';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const x = (i * 89) % w, y = (i * 47 + (i >> 3) * 13) % h;
      const v = 115 + (i % 55);
      ctx.fillStyle = `rgb(${v},${v - 8},${v - 20})`;
      ctx.fillRect(x, y, 3, 3);
    }
  }, 2, 2, maxAniso);

  /* 9. Orange Captain Instant merch briefcase (shot_020!) */
  lib.briefcase = makeCanvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#ff8c00';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c45900';
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#df1612';
    ctx.fillRect(20, 30, w - 40, h - 60);
    ctx.fillStyle = '#ffe01a';
    ctx.beginPath(); ctx.arc(w / 2, 82, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = '900 36px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', w / 2, 95);
    ctx.fillStyle = '#ffe01a';
    ctx.font = '900 20px "Arial Black", sans-serif';
    ctx.fillText('CAPTAIN INSTANT', w / 2, 140);
  }, 1, 1, maxAniso);

  /* 10. Crisp black-and-white striped fan shirt (shot_020!) */
  lib.stripedShirt = makeCanvasTex(256, 256, (ctx, w, h) => {
    for (let y = 0; y < h; y += 20) {
      ctx.fillStyle = ((y / 20) % 2 === 0) ? '#f2f2f4' : '#0b0c10';
      ctx.fillRect(0, y, w, 20);
    }
  }, 1, 1, maxAniso);

  /* 10b. Glowing cyan-core orange energy cube (exact shot_080!) */
  lib.cubeSide = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffa940');
    g.addColorStop(0.5, '#e88234');
    g.addColorStop(1, '#c46024');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#682c0e';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }, 1, 1, maxAniso);

  lib.cubeTopGlow = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e88a32';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#d6fff8');
    g.addColorStop(0.75, '#00ffd5');
    g.addColorStop(1, '#e88a32');
    ctx.fillStyle = g;
    ctx.fillRect(14, 14, w - 28, h - 28);
  }, 1, 1, maxAniso);

  /* 11. Sky dome textures: Dusk (shot_000/001), Golden Hour (shot_015/045), Sunset Clouds (shot_075!) */
  lib.skyDusk = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#1e2450');
    g.addColorStop(0.36, '#2e366b');
    g.addColorStop(0.50, '#5a638f');
    g.addColorStop(0.60, '#aeb5ca');
    g.addColorStop(0.70, '#78809c');
    g.addColorStop(1.0, '#181c2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Hazy pale distant city skyline silhouettes on horizon (exact shot_000 & shot_001!)
    ctx.fillStyle = 'rgba(176,184,208,0.68)';
    for (let x = 0; x < w; x += 26) {
      const bh = 28 + ((x * 43) % 72);
      ctx.fillRect(x, h * 0.60 - bh, 21, bh + 50);
    }
  }, 1, 1, maxAniso);

  lib.skyGolden = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#6a86b4');
    g.addColorStop(0.36, '#9cb0cc');
    g.addColorStop(0.52, '#dfc0ad');
    g.addColorStop(0.62, '#f5c294');
    g.addColorStop(0.75, '#7c5848');
    g.addColorStop(1.0, '#1e1616');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, maxAniso);

  lib.skySunset = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#221e34');
    g.addColorStop(0.28, '#46283e');
    g.addColorStop(0.46, '#943548');
    g.addColorStop(0.58, '#e84434');
    g.addColorStop(0.66, '#ff6a26');
    g.addColorStop(0.74, '#220b10');
    g.addColorStop(1.0, '#070408');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Rich layered sunset cumulus & glowing crimson-magenta cloud bands (exact shot_075!)
    for (let i = 0; i < 44; i++) {
      const cx = (i * 73) % w;
      const cy = h * 0.16 + ((i * 39) % (h * 0.42));
      const rx = 44 + (i % 5) * 26;
      const ry = 16 + (i % 4) * 11;
      const cg = ctx.createRadialGradient(cx, cy - ry * 0.2, 4, cx, cy, rx);
      if (i % 3 === 0) {
        cg.addColorStop(0, 'rgba(255,172,134,0.74)');
        cg.addColorStop(0.55, 'rgba(182,86,88,0.44)');
      } else if (i % 3 === 1) {
        cg.addColorStop(0, 'rgba(242,56,92,0.72)');
        cg.addColorStop(0.6, 'rgba(128,28,58,0.38)');
      } else {
        cg.addColorStop(0, 'rgba(220,145,120,0.62)');
        cg.addColorStop(0.6, 'rgba(85,48,66,0.32)');
      }
      cg.addColorStop(1, 'rgba(40,20,35,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  }, 1, 1, maxAniso);

  /* 12. Hand-Painted 512px Roblox Expression Decals (crisp brow/teeth shading & exact ref proportions!) */
  lib.faces = {};
  const exprs = ['angry_teeth', 'smirk', 'frown', 'smile', 'smile_girl', 'shocked', 'serious'];
  for (const expr of exprs) {
    lib.faces[expr] = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = 256;
      const eyeL = 192, eyeR = 320, eyeY = 216;

      // Helper for sleek glossy Roblox eye ovals with soft micro-glint
      function drawRobloxEye(x, y, rx, ry, ink, glintAlpha) {
        ctx.fillStyle = ink || '#18100c';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        if (glintAlpha > 0) {
          ctx.fillStyle = `rgba(255,248,236,${glintAlpha})`;
          ctx.beginPath();
          ctx.ellipse(x - rx * 0.28, y - ry * 0.30, rx * 0.24, ry * 0.20, -0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (expr === 'angry_teeth') {
        // Soft luminous crimson anger blush blooming across eyes & upper cheeks (exact shot_000!)
        const rg = ctx.createRadialGradient(cx, 208, 22, cx, 208, 178);
        rg.addColorStop(0, 'rgba(255,34,22,0.52)');
        rg.addColorStop(0.55, 'rgba(255,44,26,0.22)');
        rg.addColorStop(1, 'rgba(255,36,18,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);

        // Closer-set fierce oval eyes tucked directly under furrowed brows
        drawRobloxEye(eyeL + 6, eyeY + 12, 20, 32, '#140c0b', 0.16);
        drawRobloxEye(eyeR - 6, eyeY + 12, 20, 32, '#140c0b', 0.16);

        // Thick hand-painted furrowed V-brows with slight underside shading
        ctx.strokeStyle = 'rgba(130,22,12,0.30)';
        ctx.lineWidth = 28;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(140, 152); ctx.lineTo(234, 198); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(372, 152); ctx.lineTo(278, 198); ctx.stroke();

        ctx.strokeStyle = '#140c0b';
        ctx.lineWidth = 22;
        ctx.beginPath(); ctx.moveTo(140, 148); ctx.lineTo(234, 194); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(372, 148); ctx.lineTo(278, 194); ctx.stroke();

        // Compact crisp rounded clenched-teeth box with subtle ivory shading (exact shot_000 & shot_030!)
        const tx = 162, ty = 294, tw = 188, th = 78;
        const tg = ctx.createLinearGradient(0, ty, 0, ty + th);
        tg.addColorStop(0, '#ffffff');
        tg.addColorStop(0.48, '#f8f6f2');
        tg.addColorStop(0.52, '#e4e0dc');
        tg.addColorStop(1, '#ffffff');
        ctx.fillStyle = tg;
        ctx.strokeStyle = '#140c0b';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, th, 20);
        ctx.fill();
        ctx.stroke();

        // Subtle soft shaded tooth divisions (realistic clenched grit, not stark thick black grid)
        ctx.strokeStyle = 'rgba(26,20,20,0.72)';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(tx + 10, ty + th * 0.5); ctx.lineTo(tx + tw - 10, ty + th * 0.5); ctx.stroke();
        ctx.strokeStyle = 'rgba(54,46,46,0.48)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(tx + tw * 0.30, ty + 8); ctx.lineTo(tx + tw * 0.30, ty + th - 8);
        ctx.moveTo(tx + tw * 0.50, ty + 8); ctx.lineTo(tx + tw * 0.50, ty + th - 8);
        ctx.moveTo(tx + tw * 0.70, ty + 8); ctx.lineTo(tx + tw * 0.70, ty + th - 8);
        ctx.stroke();
      } else if (expr === 'smirk') {
        // Exact shot_040 iconic Captain Instant smirk: closer sleek espresso ovals, cocked left brow, compact confident U-smirk!
        drawRobloxEye(202, 224, 21, 34, '#24140d', 0.14);
        drawRobloxEye(310, 214, 22, 38, '#24140d', 0.14);

        // Thick sculpted cocked brow crease directly capping the left eye (exact shot_040!)
        ctx.strokeStyle = '#24140d';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(156, 178);
        ctx.quadraticCurveTo(192, 186, 228, 196);
        ctx.stroke();

        // Compact smooth confident curved smirk (tapered organic calligraphic stroke, exact shot_040!)
        ctx.fillStyle = '#24140d';
        ctx.beginPath();
        ctx.moveTo(170, 326);
        ctx.quadraticCurveTo(256, 392, 344, 322);
        ctx.quadraticCurveTo(348, 336, 336, 346);
        ctx.quadraticCurveTo(256, 414, 178, 348);
        ctx.quadraticCurveTo(166, 338, 170, 326);
        ctx.closePath();
        ctx.fill();
      } else if (expr === 'smile' || expr === 'smile_girl') {
        if (expr === 'smile_girl') {
          // Subtle warm rosy cheek tint for Emerald Star (shot_045!)
          for (const bx of [154, 358]) {
            const bg = ctx.createRadialGradient(bx, 274, 4, bx, 274, 42);
            bg.addColorStop(0, 'rgba(255,112,118,0.28)');
            bg.addColorStop(1, 'rgba(255,112,118,0)');
            ctx.fillStyle = bg;
            ctx.fillRect(bx - 44, 230, 88, 88);
          }
        }
        drawRobloxEye(eyeL, eyeY + 4, 21, 34, '#18100d', expr === 'smile_girl' ? 0.42 : 0.16);
        drawRobloxEye(eyeR, eyeY + 4, 21, 34, '#18100d', expr === 'smile_girl' ? 0.42 : 0.16);
        if (expr === 'smile_girl') {
          // Delicate feminine Roblox upper lashes & subtle brow arcs
          ctx.strokeStyle = '#18100d';
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(156, eyeY - 22); ctx.quadraticCurveTo(192, eyeY - 46, 226, eyeY - 24); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(286, eyeY - 24); ctx.quadraticCurveTo(320, eyeY - 46, 356, eyeY - 22); ctx.stroke();
          // Outer lash flicks
          ctx.lineWidth = 9;
          ctx.beginPath(); ctx.moveTo(170, eyeY - 8); ctx.lineTo(148, eyeY - 18); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(342, eyeY - 8); ctx.lineTo(364, eyeY - 18); ctx.stroke();
        }
        ctx.strokeStyle = '#18100d';
        ctx.lineWidth = 20;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(174, 306);
        ctx.quadraticCurveTo(cx, 378, 338, 306);
        ctx.stroke();
      } else if (expr === 'frown') {
        // Exact shot_020 annoyed frown
        drawRobloxEye(eyeL + 10, eyeY + 8, 18, 28, '#160f0d', 0.12);
        drawRobloxEye(eyeR - 10, eyeY + 8, 18, 28, '#160f0d', 0.12);
        ctx.strokeStyle = '#160f0d';
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(158, 166); ctx.lineTo(226, 184); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(354, 166); ctx.lineTo(286, 184); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(192, 344);
        ctx.quadraticCurveTo(cx, 298, 320, 344);
        ctx.stroke();
      } else if (expr === 'shocked') {
        drawRobloxEye(eyeL, eyeY + 4, 21, 34, '#160f0d', 0.22);
        drawRobloxEye(eyeR, eyeY + 4, 21, 34, '#160f0d', 0.22);
        ctx.strokeStyle = '#160f0d';
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(152, 152); ctx.quadraticCurveTo(eyeL, 120, 226, 152); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(286, 152); ctx.quadraticCurveTo(eyeR, 120, 360, 152); ctx.stroke();
        ctx.fillStyle = '#160f0d';
        ctx.beginPath(); ctx.ellipse(cx, 332, 38, 48, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // serious / deadpan (exact shot_080 & shot_055: clean compact classic eyes, no angry V-brows, short straight/subtle mouth!)
        drawRobloxEye(202, 222, 17, 27, '#18100d', 0.10);
        drawRobloxEye(310, 222, 17, 27, '#18100d', 0.10);
        ctx.strokeStyle = '#18100d';
        ctx.lineWidth = 17;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(212, 314);
        ctx.quadraticCurveTo(cx, 306, 300, 314);
        ctx.stroke();
      }
    }, 1, 1, maxAniso);
  }

  /* 13. Soft radial contact shadow + directional cast shadow + volumetric halo/cone/edge-AO textures */
  lib.contactShadow = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.84)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  lib.dirShadow = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.52, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  lib.volumetricHalo = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.26)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.06)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  lib.lightCone = makeCanvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.30, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.08)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  lib.edgeAO = makeCanvasTex(16, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.35, 'rgba(0,0,0,0.32)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  return lib;
}

/* ============================================================================
 * SCULPTED 1:1 ROBLOX R6 BEVELED HEAD, BODY & LAYERED HAIR GEOMETRY
 * ============================================================================ */
const BEVEL_BOX_CACHE = new Map();

/**
 * Creates a smooth subtly-beveled Roblox R6 box while keeping exact planar UVs (0..1)
 * so suit/armor textures map cleanly with authentic edge catch-lights.
 */
function createBeveledBoxGeometry(w, h, d, radius = 0.055, segs = 4) {
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${radius.toFixed(3)}_${segs}`;
  if (BEVEL_BOX_CACHE.has(key)) return BEVEL_BOX_CACHE.get(key);

  const geo = new THREE.BoxGeometry(w, h, d, segs, segs, segs);
  const pos = geo.attributes.position;
  const r = Math.min(radius, w * 0.24, h * 0.24, d * 0.24);
  const hx = w * 0.5 - r;
  const hy = h * 0.5 - r;
  const hz = d * 0.5 - r;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const cx = Math.max(-hx, Math.min(hx, x));
    const cy = Math.max(-hy, Math.min(hy, y));
    const cz = Math.max(-hz, Math.min(hz, z));
    let dx = x - cx;
    let dy = y - cy;
    let dz = z - cz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) {
      const s = r / len;
      pos.setXYZ(i, cx + dx * s, cy + dy * s, cz + dz * s);
    }
  }
  geo.computeVertexNormals();
  BEVEL_BOX_CACHE.set(key, geo);
  return geo;
}

function createRobloxHeadGeometry() {
  // Exact Roblox R6 pill-cylinder bevel profile (smooth crown & curved jawline, 36 radial segs!)
  const R = 0.625;
  const H = 1.20;
  const bevel = 0.21;
  const pts = [new THREE.Vector2(0.0, 0.0)];
  // Bottom jawline bevel curve
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const ang = -Math.PI * 0.5 + (i / steps) * (Math.PI * 0.5);
    const rx = (R - bevel) + Math.cos(ang) * bevel;
    const ry = bevel + Math.sin(ang) * bevel;
    pts.push(new THREE.Vector2(Math.max(0.001, rx), ry));
  }
  // Subtle organic mid-cheek fullness
  pts.push(new THREE.Vector2(R + 0.008, H * 0.50));
  // Top crown bevel curve
  for (let i = 0; i <= steps; i++) {
    const ang = (i / steps) * (Math.PI * 0.5);
    const rx = (R - bevel) + Math.cos(ang) * bevel;
    const ry = (H - bevel) + Math.sin(ang) * bevel;
    pts.push(new THREE.Vector2(Math.max(0.001, rx), ry));
  }
  pts.push(new THREE.Vector2(0.0, H));
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}

/* Smooth sculpted curved hair lock (thick rounded tapered Roblox Trecky blade) */
function createHairLockGeo() {
  const geo = new THREE.SphereGeometry(0.5, 16, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -0.5..+0.5
    const z = pos.getZ(i);
    const t = (y + 0.5); // 0 at root -> 1 at tip
    const taper = 1.0 - t * t * 0.62;
    const bendX = t * t * 0.30;
    const bendZ = -t * t * 0.14;
    pos.setXYZ(i, x * taper + bendX, y * 1.42, z * taper * 0.84 + bendZ);
  }
  geo.computeVertexNormals();
  return geo;
}

const SHARED_HAIR_LOCK_GEO = createHairLockGeo();

function buildRobloxHair(colorHex, emissiveHex, emissiveInt, style, specColorHex) {
  const group = new THREE.Group();
  const baseColor = new THREE.Color(colorHex);
  const specTint = specColorHex != null
    ? new THREE.Color(specColorHex)
    : baseColor.clone().lerp(new THREE.Color(0xffffff), 0.35);

  // Tinted physical specular eliminates the washed-out pale-pink forehead glare band!
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex || 0x000000,
    emissiveIntensity: emissiveInt || 0,
    roughness: 0.44,
    metalness: 0.0,
    specularIntensity: 0.18,
    specularColor: specTint,
    envMapIntensity: 0.04
  });

  if (style === 'long_blonde') {
    // Exact shot_045 Emerald Star lush golden-blonde flowing parted Roblox hair (100% scalp coverage, clear brows!)
    mat.roughness = 0.40;
    mat.specularIntensity = 0.24;

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.49), mat);
    dome.position.set(0, 0.86, -0.02);
    dome.scale.set(1.03, 0.74, 1.05);
    group.add(dome);

    // Smooth tapered front side curtains framing cheeks cleanly past shoulders
    const curtainGeo = new THREE.CylinderGeometry(0.24, 0.34, 1.52, 14);
    const curL = new THREE.Mesh(curtainGeo, mat);
    curL.position.set(-0.56, 0.30, 0.16);
    curL.rotation.set(-0.08, 0.10, -0.15);
    curL.scale.set(0.88, 1.0, 1.14);
    const curR = new THREE.Mesh(curtainGeo, mat);
    curR.position.set(0.56, 0.30, 0.16);
    curR.rotation.set(-0.08, -0.10, 0.15);
    curR.scale.set(0.88, 1.0, 1.14);
    group.add(curL, curR);

    // Full flowing back hair curtain
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 1.68, 18, 1, false, Math.PI * 0.56, Math.PI * 0.88), mat);
    back.position.set(0, 0.22, -0.08);
    group.add(back);
    const backFill = new THREE.Mesh(createBeveledBoxGeometry(1.26, 1.56, 0.38, 0.08, 3), mat);
    backFill.position.set(0, 0.26, -0.50);
    group.add(backFill);

    // Clean center-parted sweeping forehead bangs framing eyebrows cleanly
    const bL = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
    bL.position.set(-0.34, 0.98, 0.46);
    bL.rotation.set(0.24, 0.18, 2.18);
    bL.scale.set(0.48, 0.52, 0.42);
    const bR = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
    bR.position.set(0.34, 0.98, 0.46);
    bR.rotation.set(0.24, -0.18, -2.18);
    bR.scale.set(0.48, 0.52, 0.42);
    group.add(bL, bR);
    return group;
  }

  if (style === 'swept_short') {
    // Exact shot_030 Giant Mech full-coverage swept espresso-brown Roblox hair (clear fierce brows, zero baldness!)
    mat.roughness = 0.42;
    mat.specularIntensity = 0.16;

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.49), mat);
    dome.position.set(0, 0.86, -0.03);
    dome.scale.set(1.03, 0.74, 1.05);
    group.add(dome);

    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.66, 0.88, 18, 1, false, Math.PI * 0.52, Math.PI * 0.96),
      mat
    );
    backShell.position.set(0, 0.52, -0.04);
    group.add(backShell);

    // Sideburns / temples framing face tightly
    const sideL = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
    sideL.position.set(-0.58, 0.72, 0.16);
    sideL.rotation.set(0.14, 0.18, 2.98);
    sideL.scale.set(0.30, 0.58, 0.46);
    const sideR = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
    sideR.position.set(0.58, 0.72, 0.16);
    sideR.rotation.set(0.14, -0.18, -2.98);
    sideR.scale.set(0.30, 0.58, 0.46);
    group.add(sideL, sideR);

    // Thick natural swept-side forehead wave & crown volume sitting right above brows (exact shot_030!)
    const sweeps = [
      { pos: [-0.36, 0.99, 0.44], rot: [0.38, 0.24, -0.64], s: [0.44, 0.46, 0.38] },
      { pos: [-0.04, 1.03, 0.48], rot: [0.34, 0.06, -0.82], s: [0.54, 0.54, 0.42] },
      { pos: [0.28, 0.99, 0.44],  rot: [0.36, -0.20, -1.04], s: [0.46, 0.48, 0.38] },
      { pos: [-0.14, 1.20, 0.12], rot: [0.16, 0.08, -0.45], s: [0.60, 0.56, 0.56] },
      { pos: [0.20, 1.18, 0.06],  rot: [0.14, -0.10, -0.62], s: [0.58, 0.54, 0.54] }
    ];
    for (const sw of sweeps) {
      const m = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
      m.position.set(...sw.pos);
      m.rotation.set(...sw.rot);
      m.scale.set(...sw.s);
      group.add(m);
    }
    return group;
  }

  // Exact Roblox Trecky Hero Hair (100% continuous crimson skullcap + sculpted bangs right above eyebrows!)
  // 1. Thick continuous sculpted crown shell enclosing top of skull (y=0.86..1.41 — ZERO skin poke-through, full brows visible!)
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.49), mat);
  crown.position.set(0, 0.86, -0.02);
  crown.scale.set(1.03, 0.74, 1.05);
  group.add(crown);

  // 2. Curved back nape volume wrapping cleanly around rear of skull
  const backShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.66, 0.90, 18, 1, false, Math.PI * 0.52, Math.PI * 0.96),
    mat
  );
  backShell.position.set(0, 0.54, -0.04);
  group.add(backShell);
  const backCore = new THREE.Mesh(new THREE.SphereGeometry(0.70, 16, 12), mat);
  backCore.position.set(0, 0.78, -0.22);
  backCore.scale.set(1.02, 0.88, 0.88);
  group.add(backCore);

  // 3. Compact curved temple locks framing cheeks tightly alongside eyes (exact shot_040!)
  const sideL = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
  sideL.position.set(-0.58, 0.72, 0.16);
  sideL.rotation.set(0.14, 0.22, 2.94);
  sideL.scale.set(0.32, 0.60, 0.44);
  const sideR = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
  sideR.position.set(0.58, 0.72, 0.16);
  sideR.rotation.set(0.14, -0.22, -2.94);
  sideR.scale.set(0.32, 0.60, 0.44);
  group.add(sideL, sideR);

  // 4. Sculpted swept forehead bangs framing eyebrows cleanly without hiding expressions!
  const bangs = [
    { pos: [-0.42, 0.97, 0.44], rot: [0.38, 0.28, -0.56], s: [0.40, 0.46, 0.36] },
    { pos: [-0.15, 1.01, 0.48], rot: [0.34, 0.12, -0.78], s: [0.48, 0.50, 0.40] },
    { pos: [0.15, 1.02, 0.47],  rot: [0.32, -0.08, -0.96], s: [0.50, 0.52, 0.40] },
    { pos: [0.40, 0.95, 0.40],  rot: [0.38, -0.32, -1.26], s: [0.40, 0.44, 0.36] }
  ];
  for (const b of bangs) {
    const m = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
    m.position.set(...b.pos);
    m.rotation.set(...b.rot);
    m.scale.set(...b.s);
    group.add(m);
  }

  // 5. Chunkier tightly-layered swept crown tufts (exact shot_000 & shot_040 silhouette!)
  const waves = [
    { pos: [-0.36, 1.18, 0.16], rot: [0.16, 0.14, -0.26], s: [0.52, 0.56, 0.50] },
    { pos: [-0.08, 1.26, 0.14], rot: [0.14, 0.04, -0.38], s: [0.60, 0.66, 0.56] },
    { pos: [0.20, 1.24, 0.10],  rot: [0.12, -0.08, -0.50], s: [0.60, 0.64, 0.56] },
    { pos: [0.44, 1.12, 0.02],  rot: [0.14, -0.22, -0.74], s: [0.48, 0.52, 0.48] },
    { pos: [-0.18, 1.22, -0.20], rot: [-0.18, 0.06, -0.28], s: [0.56, 0.58, 0.54] },
    { pos: [0.18, 1.20, -0.24],  rot: [-0.20, -0.10, -0.44], s: [0.56, 0.58, 0.54] }
  ];
  for (const wv of waves) {
    const m = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, mat);
    m.position.set(...wv.pos);
    m.rotation.set(...wv.rot);
    m.scale.set(...wv.s);
    group.add(m);
  }

  return group;
}

function buildCurvedCape(colorHex, emissiveHex, emissiveInt) {
  // Higher-subdivision 10x14 cloth mesh for fluid multi-harmonic traveling cape waves
  const geo = new THREE.PlaneGeometry(2.06, 3.05, 10, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // +1.525 at top -> -1.525 at hem
    const t = (1.525 - y) / 3.05;
    // Flare cleanly toward hem & curve naturally back with subtle folds
    pos.setX(i, x * (0.94 + t * 0.34));
    pos.setZ(i, -t * 0.72 - t * t * 0.42 + Math.cos(x * 2.1) * 0.07 * t);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex || 0x000000,
    emissiveIntensity: emissiveInt || 0,
    roughness: 0.38,
    metalness: 0.04,
    specularIntensity: 0.28,
    envMapIntensity: 0.16,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -1.48, -0.06);

  // Raised glowing beveled superhero cape collar wings flaring up behind neck (exact shot_040 golden V!)
  const wingGeo = createBeveledBoxGeometry(0.98, 0.38, 0.24, 0.05, 3);
  const wingL = new THREE.Mesh(wingGeo, mat);
  wingL.position.set(-0.80, 0.36, 0.04);
  wingL.rotation.z = -0.44;
  const wingR = new THREE.Mesh(wingGeo, mat);
  wingR.position.set(0.80, 0.36, 0.04);
  wingR.rotation.z = 0.44;

  const pivot = new THREE.Group();
  pivot.position.set(0, 3.96, -0.50);
  pivot.add(mesh, wingL, wingR);
  return { pivot, mesh, wingL, wingR, baseGeoPos: Float32Array.from(pos.array) };
}

function createRobloxHeroRig(texLib, headGeo, cfg) {
  const root = new THREE.Group();

  // Soft contact AO disc + dynamic directional cast shadow grounded at y = 0.02
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.65, 22),
    new THREE.MeshBasicMaterial({ map: texLib.contactShadow, transparent: true, opacity: 0.72, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  shadow.userData.noShadow = true;
  root.add(shadow);

  const castShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 4.6),
    new THREE.MeshBasicMaterial({ map: texLib.dirShadow, transparent: true, opacity: 0.56, depthWrite: false })
  );
  castShadowMesh.rotation.x = -Math.PI / 2;
  castShadowMesh.position.set(-0.9, 0.022, -1.2);
  castShadowMesh.userData.noShadow = true;
  root.add(castShadowMesh);

  const body = new THREE.Group();
  root.add(body);

  // True pitch-black obsidian suit contrast via low-specular MeshPhysicalMaterial (eliminates grey dielectric wash!)
  const isPitchBlack = Boolean(cfg.pitchBlackSuit);
  const suitMat = cfg.torsoTex
    ? new THREE.MeshPhysicalMaterial({
        map: cfg.torsoTex,
        color: 0xffffff,
        roughness: isPitchBlack ? 0.92 : 0.72,
        metalness: 0.0,
        specularIntensity: isPitchBlack ? 0.05 : 0.22,
        envMapIntensity: isPitchBlack ? 0.0 : 0.05
      })
    : new THREE.MeshPhysicalMaterial({
        color: cfg.suitColor,
        roughness: isPitchBlack ? 0.92 : 0.56,
        metalness: 0.02,
        specularIntensity: isPitchBlack ? 0.06 : 0.32,
        envMapIntensity: isPitchBlack ? 0.01 : 0.10
      });

  const trimMat = cfg.trimTex
    ? new THREE.MeshPhysicalMaterial({
        map: cfg.trimTex,
        color: 0xffffff,
        emissive: cfg.trimEmissive || 0x000000,
        emissiveIntensity: cfg.trimEmissiveInt || 0,
        roughness: 0.32,
        metalness: 0.14,
        specularIntensity: 0.48,
        clearcoat: 0.22,
        clearcoatRoughness: 0.34,
        envMapIntensity: 0.20
      })
    : new THREE.MeshPhysicalMaterial({
        color: cfg.trimColor,
        emissive: cfg.trimEmissive || 0x000000,
        emissiveIntensity: cfg.trimEmissiveInt || 0,
        roughness: 0.32,
        metalness: 0.14,
        specularIntensity: 0.42,
        envMapIntensity: 0.18
      });

  // Warm luminous classic Roblox peach skin (no cool grey-beige shadow mud!)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: cfg.skinColor || 0xffd2a0,
    emissive: 0x461c04,
    emissiveIntensity: 0.24,
    roughness: 0.46,
    metalness: 0.0,
    specularIntensity: 0.20,
    specularColor: new THREE.Color(0xffe4c4),
    envMapIntensity: 0.05
  });

  /* --- BEVELED R6 LEGS (y = 0..2.0, hip-pivoted at y = 2.0) --- */
  const legUpperGeo = createBeveledBoxGeometry(0.98, 1.18, 0.98, 0.05, 3);
  const bootGeo = createBeveledBoxGeometry(1.02, 0.82, 1.02, 0.055, 3);
  function makeLeg(sideX) {
    const hip = new THREE.Group();
    hip.position.set(sideX * 0.50, 2.0, 0);
    const upper = new THREE.Mesh(legUpperGeo, suitMat);
    upper.position.y = -0.59;
    hip.add(upper);
    // Segmented beveled armor boot (exact shot_000 & shot_080 orange boots!)
    const boot = new THREE.Mesh(bootGeo, trimMat);
    boot.position.y = -1.59;
    hip.add(boot);
    return hip;
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  body.add(legL, legR);

  /* --- BEVELED R6 TORSO (y = 2.0..4.0) --- */
  const torso = new THREE.Group();
  torso.position.set(0, 2.0, 0);
  const torsoBox = new THREE.Mesh(createBeveledBoxGeometry(2.0, 2.0, 1.02, 0.06, 4), suitMat);
  torsoBox.position.y = 1.0;
  torso.add(torsoBox);

  // Subtle dark neck-base shadow collar ring for clean head-to-torso separation
  const neckShadow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 0.05, 20),
    new THREE.MeshBasicMaterial({ color: 0x050304 })
  );
  neckShadow.position.set(0, 2.005, 0);
  torso.add(neckShadow);

  // Glowing chest emblem disc (exact shot_040 / shot_055 / shot_045!)
  if (cfg.emblem === 'orange_orb') {
    texLib.chestEmblem.center.set(0.5, 0.5);
    texLib.chestEmblem.rotation = Math.PI / 2;
    const orb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.07, 32),
      new THREE.MeshPhysicalMaterial({
        map: texLib.chestEmblem,
        color: 0xffffff,
        emissive: 0xff8c00,
        emissiveIntensity: 0.78,
        roughness: 0.22,
        metalness: 0.16,
        clearcoat: 0.40,
        clearcoatRoughness: 0.22,
        envMapIntensity: 0.28
      })
    );
    orb.rotation.set(Math.PI / 2, 0, 0);
    orb.position.set(0, 1.06, 0.505);
    torso.add(orb);
  } else if (cfg.emblem === 'emerald_ring') {
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f8fa, roughness: 0.34, metalness: 0.04, specularIntensity: 0.30, envMapIntensity: 0.15 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 28), whiteMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.18, 0.50);
    torso.add(ring);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.20, 0.11), suitMat);
    bar.position.set(0, 1.18, 0.51);
    torso.add(bar);
    const sideL = new THREE.Mesh(createBeveledBoxGeometry(0.24, 1.98, 1.05, 0.04, 3), whiteMat);
    sideL.position.set(-0.88, 1.0, 0);
    const sideR = new THREE.Mesh(createBeveledBoxGeometry(0.24, 1.98, 1.05, 0.04, 3), whiteMat);
    sideR.position.set(0.88, 1.0, 0);
    const belt = new THREE.Mesh(createBeveledBoxGeometry(2.04, 0.24, 1.06, 0.04, 3), whiteMat);
    belt.position.set(0, 0.14, 0);
    torso.add(sideL, sideR, belt);
  } else if (cfg.emblem === 'volt_stripes') {
    const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xffdc00, emissive: 0xcc8800, emissiveIntensity: 0.48, roughness: 0.24, metalness: 0.45 });
    const stripeL = new THREE.Mesh(createBeveledBoxGeometry(0.14, 1.98, 1.05, 0.03, 3), goldMat);
    stripeL.position.set(-0.56, 1.0, 0);
    const stripeR = new THREE.Mesh(createBeveledBoxGeometry(0.14, 1.98, 1.05, 0.03, 3), goldMat);
    stripeR.position.set(0.56, 1.0, 0);
    torso.add(stripeL, stripeR);
  }

  /* --- ARTICULATED BEVELED R6 ARMS (Shoulder + Forearm Elbow Hinge) --- */
  const armUpperGeo = createBeveledBoxGeometry(0.96, 1.02, 0.96, 0.05, 3);
  const cuffGeo = createBeveledBoxGeometry(1.02, 0.78, 1.02, 0.055, 3);
  const handGeo = createBeveledBoxGeometry(0.92, 0.26, 0.92, 0.05, 3);
  const lowerArmGeo = createBeveledBoxGeometry(0.96, 1.0, 0.96, 0.05, 3);

  function makeArm(sideX) {
    const sh = new THREE.Group();
    sh.rotation.order = 'YXZ';
    sh.position.set(sideX * 1.48, 1.88, 0);

    const upper = new THREE.Mesh(armUpperGeo, suitMat);
    upper.position.y = -0.38;
    sh.add(upper);

    const elbow = new THREE.Group();
    elbow.rotation.order = 'YXZ';
    elbow.position.set(0, -0.88, 0);
    sh.add(elbow);

    if (cfg.hasGauntlets) {
      const cuff = new THREE.Mesh(cuffGeo, trimMat);
      cuff.position.y = -0.39;
      elbow.add(cuff);
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.y = -0.90;
      elbow.add(hand);
    } else {
      const lower = new THREE.Mesh(lowerArmGeo, cfg.bareForearms ? skinMat : trimMat);
      lower.position.y = -0.50;
      elbow.add(lower);
    }
    sh.userData.elbow = elbow;
    return sh;
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);
  torso.add(armL, armR);

  /* --- HEAD (neck-pivoted cleanly at y = 2.01 inside torso — zero Z-fighting!) --- */
  const neck = new THREE.Group();
  neck.position.set(0, 2.01, 0);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  neck.add(headMesh);

  // Curved face decal flush to front of beveled Roblox cylinder head
  const faceMat = new THREE.MeshBasicMaterial({
    map: texLib.faces.smile,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const faceGeo = new THREE.CylinderGeometry(0.638, 0.638, 1.02, 24, 1, true, -0.78, 1.56);
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.y = 0.56;
  neck.add(faceMesh);

  // Sculpted 3D Roblox Hair with tinted speculars
  const hair = buildRobloxHair(cfg.hairColor, cfg.hairEmissive, cfg.hairEmissiveInt, cfg.hairStyle, cfg.hairSpecular);
  neck.add(hair);
  torso.add(neck);

  /* --- FLOWING CAPE --- */
  let cape = null;
  if (cfg.capeColor !== null) {
    cape = buildCurvedCape(cfg.capeColor, cfg.capeEmissive, cfg.capeEmissiveInt);
    body.add(cape.pivot);
  }

  body.add(torso);

  return {
    root,
    body,
    torso,
    neck,
    armL,
    armR,
    legL,
    legR,
    faceMat,
    cape,
    contactShadow: shadow,
    castShadowMesh,
    shadowScale: 1.0,
    setFace(expr) {
      faceMat.map = texLib.faces[expr] || texLib.faces.smile;
      faceMat.needsUpdate = true;
    }
  };
}

/* Giant Red Mech Suit Villain (exact shot_030: glossy candy-crimson beveled armor + huge snarling espresso-haired head!) */
function createGiantMechRig(texLib, headGeo) {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(4.6, 24),
    new THREE.MeshBasicMaterial({ map: texLib.contactShadow, transparent: true, opacity: 0.78, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  shadow.userData.noShadow = true;
  root.add(shadow);

  const castShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 12.2),
    new THREE.MeshBasicMaterial({ map: texLib.dirShadow, transparent: true, opacity: 0.62, depthWrite: false })
  );
  castShadowMesh.rotation.x = -Math.PI / 2;
  castShadowMesh.position.set(-2.4, 0.022, -3.2);
  castShadowMesh.userData.noShadow = true;
  root.add(castShadowMesh);

  const body = new THREE.Group();
  root.add(body);

  const redArmor = new THREE.MeshPhysicalMaterial({
    color: 0xb00505,
    emissive: 0x260000,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.52,
    clearcoatRoughness: 0.24,
    specularIntensity: 0.55,
    envMapIntensity: 0.24
  });
  const redDeep = new THREE.MeshPhysicalMaterial({
    color: 0x6c0303,
    roughness: 0.38,
    metalness: 0.26,
    clearcoat: 0.25,
    envMapIntensity: 0.18
  });
  const darkMetal = new THREE.MeshPhysicalMaterial({
    color: 0x160a0c,
    roughness: 0.44,
    metalness: 0.48,
    envMapIntensity: 0.22
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffcaa0,
    emissive: 0x421a04,
    emissiveIntensity: 0.22,
    roughness: 0.46,
    metalness: 0.0,
    specularIntensity: 0.18,
    envMapIntensity: 0.05
  });

  // Massive beveled armored mech legs
  const legL = new THREE.Group(); legL.position.set(-1.55, 3.2, 0);
  const legR = new THREE.Group(); legR.position.set(1.55, 3.2, 0);
  const thighGeo = createBeveledBoxGeometry(2.0, 3.2, 2.1, 0.14, 3);
  const kneeGeo = createBeveledBoxGeometry(2.2, 0.72, 2.3, 0.10, 3);
  for (const lg of [legL, legR]) {
    const thigh = new THREE.Mesh(thighGeo, redArmor);
    thigh.position.y = -1.6;
    const knee = new THREE.Mesh(kneeGeo, redDeep);
    knee.position.y = -1.5;
    lg.add(thigh, knee);
  }
  body.add(legL, legR);

  // Towering glossy crimson beveled armor torso (exact shot_030!)
  const torso = new THREE.Group();
  torso.position.set(0, 3.2, 0);
  const chest = new THREE.Mesh(createBeveledBoxGeometry(5.6, 4.6, 3.5, 0.22, 4), redArmor);
  chest.position.y = 2.3;
  torso.add(chest);

  // Beveled front chest breastplate & dark recessed armor vents
  const breast = new THREE.Mesh(createBeveledBoxGeometry(4.4, 2.4, 0.58, 0.12, 3), redArmor);
  breast.position.set(0, 2.8, 1.85);
  breast.rotation.x = -0.14;
  torso.add(breast);
  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(createBeveledBoxGeometry(2.8 - i * 0.4, 0.28, 0.30, 0.05, 2), redDeep);
    vent.position.set(0, 1.05 + i * 0.52, 1.82);
    torso.add(vent);
  }

  // High angled beveled crimson cowl collar framing the giant snarling Roblox head (exact shot_030!)
  const collarBack = new THREE.Mesh(createBeveledBoxGeometry(5.3, 2.9, 1.4, 0.18, 3), redArmor);
  collarBack.position.set(0, 5.2, -1.05);
  collarBack.rotation.x = 0.12;
  const collarSideGeo = createBeveledBoxGeometry(1.45, 2.55, 3.2, 0.16, 3);
  const collarL = new THREE.Mesh(collarSideGeo, redArmor);
  collarL.position.set(-2.45, 5.0, -0.05);
  collarL.rotation.z = -0.18;
  const collarR = new THREE.Mesh(collarSideGeo, redArmor);
  collarR.position.set(2.45, 5.0, -0.05);
  collarR.rotation.z = 0.18;
  torso.add(collarBack, collarL, collarR);

  // Heavy beveled mech shoulder pauldrons & armored arms
  const pauldronGeo = createBeveledBoxGeometry(2.35, 2.05, 2.65, 0.18, 3);
  const pauldronTrimGeo = createBeveledBoxGeometry(2.42, 0.36, 2.72, 0.08, 2);
  const forearmGeo = createBeveledBoxGeometry(1.78, 3.6, 1.98, 0.14, 3);
  const fistGeo = createBeveledBoxGeometry(1.88, 1.22, 1.98, 0.12, 3);

  function makeMechArm(sideX) {
    const sh = new THREE.Group();
    sh.position.set(sideX * 3.65, 3.7, 0);
    const pauldron = new THREE.Mesh(pauldronGeo, redArmor);
    pauldron.position.y = 0.25;
    const trim = new THREE.Mesh(pauldronTrimGeo, redDeep);
    trim.position.y = -0.6;
    const forearm = new THREE.Mesh(forearmGeo, redArmor);
    forearm.position.y = -2.0;
    const fist = new THREE.Mesh(fistGeo, darkMetal);
    fist.position.y = -3.9;
    sh.add(pauldron, trim, forearm, fist);
    return sh;
  }
  const armL = makeMechArm(-1);
  const armR = makeMechArm(1);
  torso.add(armL, armR);

  // Giant snarling dark-brown-haired Roblox head nested inside crimson cowl (exact shot_030!)
  const neck = new THREE.Group();
  neck.position.set(0, 4.15, 0.30);
  neck.scale.setScalar(2.35);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  neck.add(headMesh);
  const faceMat = new THREE.MeshBasicMaterial({
    map: texLib.faces.angry_teeth,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const faceMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.638, 0.638, 1.02, 24, 1, true, -0.78, 1.56),
    faceMat
  );
  faceMesh.position.y = 0.56;
  neck.add(faceMesh);
  const hair = buildRobloxHair(0x361408, 0x0e0401, 0.10, 'swept_short', 0x6e361c);
  neck.add(hair);
  torso.add(neck);

  body.add(torso);
  return {
    root,
    body,
    torso,
    neck,
    armL,
    armR,
    legL,
    legR,
    faceMat,
    cape: null,
    contactShadow: shadow,
    castShadowMesh,
    shadowScale: 2.6,
    isMech: true,
    setFace(expr) {
      faceMat.map = texLib.faces[expr] || texLib.faces.angry_teeth;
      faceMat.needsUpdate = true;
    }
  };
}

/* ============================================================================
 * 108-CITIZEN DENSE INSTANCED 3D ROBLOX CROWD (exact shot_001 & shot_003!)
 * ============================================================================ */
function createRobloxCrowd(count = 108) {
  const group = new THREE.Group();
  const torsoGeo = new THREE.BoxGeometry(1.72, 1.85, 0.90);
  const headGeo = new THREE.CylinderGeometry(0.54, 0.54, 1.04, 10);
  const hairGeo = new THREE.SphereGeometry(0.64, 10, 8);
  const armGeo = new THREE.BoxGeometry(0.74, 1.65, 0.76);

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, metalness: 0.04, envMapIntensity: 0.2 });

  const torsos = new THREE.InstancedMesh(torsoGeo, mat, count);
  const heads = new THREE.InstancedMesh(headGeo, mat, count);
  const hairs = new THREE.InstancedMesh(hairGeo, mat, count);
  const armsL = new THREE.InstancedMesh(armGeo, mat, count);
  const armsR = new THREE.InstancedMesh(armGeo, mat, count);

  const shirtColors = [
    0x141926, 0xeaeaf0, 0xb81d18, 0x3664a8, 0x222630,
    0xd43828, 0xd8a620, 0x4b5c6e, 0x5c361e, 0x7c22a8,
    0xd8d8e0, 0x2e4c36
  ];
  const skinColors = [0xf2b484, 0xe6a374, 0xc98456, 0x8d5524, 0xf8cea8];
  const hairColors = [0x141010, 0x6b3214, 0xe0a81e, 0xc81612, 0xd4daf0, 0x321c10, 0xe85a14, 0x9888b8];

  const meta = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const cols = 9;
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const jx = Math.sin(i * 19.3) * 0.38;
    const jz = Math.cos(i * 11.7) * 0.42;
    const x = (c - (cols - 1) / 2) * 2.02 + jx;
    const z = -10.5 + r * 2.02 + jz;
    const sc = 0.88 + ((i * 7) % 5) * 0.045;
    const rotY = Math.PI + Math.sin(i * 3.1) * 0.32;
    meta.push({ x, z, sc, rotY, phase: i * 0.77 });

    col.setHex(shirtColors[i % shirtColors.length]);
    torsos.setColorAt(i, col);
    armsL.setColorAt(i, col);
    armsR.setColorAt(i, col);

    col.setHex(skinColors[i % skinColors.length]);
    heads.setColorAt(i, col);

    col.setHex(hairColors[(i * 3) % hairColors.length]);
    hairs.setColorAt(i, col);
  }

  for (const m of [torsos, heads, hairs, armsL, armsR]) {
    m.frustumCulled = false;
    group.add(m);
  }

  function updateCrowd(timeSec, cheerBoost = 0) {
    for (let i = 0; i < count; i++) {
      const p = meta[i];
      const hop = Math.abs(Math.sin(timeSec * 3.8 + p.phase)) * (0.12 + cheerBoost * 0.24);
      const yBase = 1.6 * p.sc + hop;

      dummy.position.set(p.x, yBase + 0.92 * p.sc, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.sc);
      dummy.updateMatrix();
      torsos.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, yBase + 2.38 * p.sc, p.z);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, yBase + 2.78 * p.sc, p.z);
      dummy.scale.set(p.sc * 1.05, p.sc * 0.82, p.sc * 1.05);
      dummy.updateMatrix();
      hairs.setMatrixAt(i, dummy.matrix);

      const armLift = (i % 3 === 0 || cheerBoost > 0.3) ? (2.35 + Math.sin(timeSec * 6 + p.phase) * 0.28) : 0.14;
      const cosY = Math.cos(p.rotY), sinY = Math.sin(p.rotY);

      dummy.scale.setScalar(p.sc);
      dummy.position.set(p.x - cosY * 1.22 * p.sc, yBase + (armLift > 1 ? 1.82 : 0.95) * p.sc, p.z + sinY * 1.22 * p.sc);
      dummy.rotation.set(armLift, p.rotY, 0.14);
      dummy.updateMatrix();
      armsL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + cosY * 1.22 * p.sc, yBase + (armLift > 1 ? 1.82 : 0.95) * p.sc, p.z - sinY * 1.22 * p.sc);
      dummy.rotation.set(armLift, p.rotY, -0.14);
      dummy.updateMatrix();
      armsR.setMatrixAt(i, dummy.matrix);
    }
    torsos.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    hairs.instanceMatrix.needsUpdate = true;
    armsL.instanceMatrix.needsUpdate = true;
    armsR.instanceMatrix.needsUpdate = true;
  }

  updateCrowd(0, 0);
  return { group, updateCrowd };
}

/* ============================================================================
 * VOLUMETRIC HALO, LIGHT CONE, AMBIENT OCCLUSION & SHADOW HELPERS
 * ============================================================================ */
function createHaloSprite(haloTex, colorHex, scaleX, scaleY, opacity) {
  const mat = new THREE.SpriteMaterial({
    map: haloTex,
    color: colorHex,
    transparent: true,
    opacity: opacity != null ? opacity : 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scaleX, scaleY != null ? scaleY : scaleX, 1);
  sp.userData.noShadow = true;
  return sp;
}

function createLightCone(coneTex, rTop, rBot, height, colorHex, opacity) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, 18, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    map: coneTex,
    color: colorHex,
    transparent: true,
    opacity: opacity != null ? opacity : 0.16,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const cone = new THREE.Mesh(geo, mat);
  cone.userData.noShadow = true;
  return cone;
}

function createGroundAO(contactTex, rx, rz, opacity = 0.62) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.022;
  m.userData.noShadow = true;
  return m;
}

function createEdgeAOStrip(edgeAOTex, length, depth, opacity = 0.56) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(length, depth),
    new THREE.MeshBasicMaterial({ map: edgeAOTex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.userData.noShadow = true;
  return m;
}

function configureShadows(rootObj, cast, receive) {
  rootObj.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData && o.userData.noShadow) {
      o.castShadow = false;
      o.receiveShadow = false;
      return;
    }
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat && (mat.isMeshBasicMaterial || mat.transparent || mat.blending === THREE.AdditiveBlending)) {
      o.castShadow = false;
      o.receiveShadow = false;
      return;
    }
    o.castShadow = Boolean(cast);
    o.receiveShadow = Boolean(receive);
  });
}

/* ============================================================================
 * COMPOSITE 3D CITY PROPS (Streetlamps, Lush Trees, Bollards, Cars, Merch, HQ)
 * ============================================================================ */
function createStreetlamp(glowMat, poolTex, texLib) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.85, 8), iron);
  base.position.y = 0.425;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), iron);
  pole.position.y = 3.5;
  const lanternFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.16, 6), iron);
  lanternFrame.position.y = 6.2;
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.80, 6), glowMat);
  lanternGlass.position.y = 6.64;
  lanternGlass.userData.noShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.36, 6), iron);
  cap.position.y = 7.20;
  g.add(base, pole, lanternFrame, lanternGlass, cap);

  // Soft volumetric golden halo around lantern + downward atmospheric light cone
  const halo = createHaloSprite(texLib.volumetricHalo, 0xffe466, 3.6, 3.6, 0.72);
  halo.position.set(0, 6.64, 0);
  const coreHalo = createHaloSprite(texLib.volumetricHalo, 0xffffe8, 1.5, 1.5, 0.82);
  coreHalo.position.set(0, 6.64, 0);
  const cone = createLightCone(texLib.lightCone, 0.32, 3.1, 6.45, 0xffe054, 0.15);
  cone.position.y = 3.25;
  g.add(halo, coreHalo, cone);

  // Vivid glowing yellow-gold streetlamp pool projected onto ground + subtle pole base AO
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(4.8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffea38,
      alphaMap: poolTex,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.04;
  pool.userData.noShadow = true;
  const baseAO = createGroundAO(texLib.contactShadow, 0.95, 0.95, 0.65);
  g.add(pool, baseAO);
  return g;
}

function createRobloxTree(texLib) {
  // Lush multi-cluster leafy dark-green Roblox tree (exact shot_000, shot_001, shot_045!)
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.90, metalness: 0.0, envMapIntensity: 0.10 });
  const leaf1 = new THREE.MeshStandardMaterial({ map: texLib.foliage, color: 0x8cb474, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.10 });
  const leaf2 = new THREE.MeshStandardMaterial({ map: texLib.foliage, color: 0x5c884a, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.10 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.4, 7), bark);
  trunk.position.y = 1.7;
  g.add(trunk);

  const puffs = [
    [0, 4.7, 0, 1.95, leaf1],
    [-1.4, 4.1, 0.6, 1.45, leaf2],
    [1.45, 4.2, -0.5, 1.50, leaf1],
    [0.3, 5.9, 0.25, 1.45, leaf1],
    [-0.7, 4.5, -1.2, 1.42, leaf2],
    [0.9, 5.1, 1.1, 1.32, leaf2],
    [-1.1, 5.3, -0.4, 1.28, leaf1],
    [1.2, 3.6, 0.85, 1.15, leaf2],
    [-0.2, 3.7, 1.3, 1.18, leaf1],
    [0.2, 6.6, -0.3, 1.05, leaf2]
  ];
  const puffGeo = new THREE.IcosahedronGeometry(1.0, 1);
  for (const [x, y, z, r, m] of puffs) {
    const s = new THREE.Mesh(puffGeo, m);
    s.position.set(x, y, z);
    s.scale.set(r * 1.08, r * 0.92, r * 1.05);
    s.rotation.set(x * 0.7, y * 0.5, z * 0.6);
    g.add(s);
  }

  // Soft canopy ground shadow under tree
  const treeAO = createGroundAO(texLib.contactShadow, 3.1, 3.1, 0.64);
  g.add(treeAO);
  return g;
}

function createBollard(texLib) {
  const g = new THREE.Group();
  const blk = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.45, metalness: 0.45, envMapIntensity: 0.22 });
  const yel = new THREE.MeshStandardMaterial({ color: 0xffc800, emissive: 0x664400, emissiveIntensity: 0.3, roughness: 0.35, metalness: 0.2 });
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 1.25, 10), blk); p1.position.y = 0.625;
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.24, 10), yel); b1.position.y = 0.30;
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.24, 10), yel); b2.position.y = 0.92;
  g.add(p1, b1, b2, createGroundAO(texLib.contactShadow, 0.65, 0.65, 0.58));
  return g;
}

function createGoldenCar(texLib) {
  // Blazing glowing neon-gold SUV + adjacent silver sedan (exact shot_015!)
  const g = new THREE.Group();
  const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffee18 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.85 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.38, 6.4), goldGlow);
  hull.position.y = 1.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.15, 3.3), goldGlow);
  cabin.position.set(0, 2.25, -0.35);
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.28), goldGlow);
  mirrorL.position.set(-1.85, 1.85, 0.9);
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.28), goldGlow);
  mirrorR.position.set(1.85, 1.85, 0.9);
  g.add(hull, cabin, mirrorL, mirrorR);

  // Soft dark under-chassis AO + warm radiant golden glow spill onto asphalt
  const carAO = createGroundAO(texLib.contactShadow, 2.4, 3.8, 0.72);
  const carGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 9.6),
    new THREE.MeshBasicMaterial({
      map: texLib.volumetricHalo,
      color: 0xffd824,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  carGlow.rotation.x = -Math.PI / 2;
  carGlow.position.y = 0.032;
  carGlow.userData.noShadow = true;
  g.add(carAO, carGlow);

  const wGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.44, 12);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.65, 2.0], [1.65, 2.0], [-1.65, -2.0], [1.65, -2.0]]) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.54, wz);
    g.add(w);
  }

  // Secondary silver background sedan in adjacent lane (shot_015 detail!)
  const silverMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b4, roughness: 0.35, metalness: 0.55 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x263246, roughness: 0.2, metalness: 0.6 });
  const sHull = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.1, 5.4), silverMat);
  sHull.position.set(4.6, 0.95, -5.2);
  const sCab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 2.8), winMat);
  sCab.position.set(4.6, 1.85, -5.5);
  const sAO = createGroundAO(texLib.contactShadow, 2.1, 3.3, 0.68);
  sAO.position.set(4.6, 0.022, -5.2);
  g.add(sHull, sCab, sAO);

  return g;
}

function createMerchTable(texLib) {
  // Exact shot_020 folding grey table stacked with bright orange Captain Instant briefcases!
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: 0xaeaeb6, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.18 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x42444c, roughness: 0.45, metalness: 0.55 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 2.1), topMat);
  top.position.y = 2.05;
  g.add(top);
  for (const [lx, lz] of [[-2.7, -0.8], [2.7, -0.8], [-2.7, 0.8], [2.7, 0.8]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.05, 8), legMat);
    leg.position.set(lx, 1.025, lz);
    g.add(leg);
  }
  const caseMat = new THREE.MeshStandardMaterial({
    map: texLib.briefcase, color: 0xffffff,
    emissive: 0x441600, emissiveIntensity: 0.22,
    roughness: 0.35, metalness: 0.12, envMapIntensity: 0.25
  });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xee7800, roughness: 0.38 });
  const positions = [
    [-2.45, 2.58, 0.45], [-1.45, 2.58, 0.45], [-1.95, 2.58, -0.35],
    [1.35, 2.58, 0.40], [2.35, 2.58, 0.35]
  ];
  for (const [bx, by, bz] of positions) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 0.44), caseMat);
    box.position.set(bx, by, bz);
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.13), handleMat);
    hnd.position.set(bx, by + 0.48, bz);
    g.add(box, hnd);
  }
  g.add(createGroundAO(texLib.contactShadow, 3.8, 1.8, 0.68));
  return g;
}

function createAshPile(texLib) {
  // Exact shot_055 textured conical grey ash mound + charred dark cape debris blocks!
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: texLib.ashTex, color: 0xffffff, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.10 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.35, 22), mat);
  cone.position.y = 0.66;
  g.add(cone);

  const charred = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.9, envMapIntensity: 0.08 });
  const scrap1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.9), charred);
  scrap1.position.set(1.25, 0.10, 0.85);
  scrap1.rotation.y = 0.22;
  const scrap2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.7), new THREE.MeshStandardMaterial({ color: 0xdca400, roughness: 0.7 }));
  scrap2.position.set(2.05, 0.08, -0.2);
  scrap2.rotation.y = -0.35;
  g.add(scrap1, scrap2, createGroundAO(texLib.contactShadow, 2.4, 2.2, 0.72));
  return g;
}

function createOfficeChair(texLib) {
  // Exact shot_055 blocky Roblox grey swivel chair!
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x7e808a, roughness: 0.65, metalness: 0.08, envMapIntensity: 0.14 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.45, metalness: 0.45, envMapIntensity: 0.18 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.25, 8), darkMat); stem.position.y = 0.72;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 1.65), seatMat); seat.position.y = 1.44;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.95, 0.26), seatMat); back.position.set(0, 2.45, -0.72);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 1.25), seatMat); armL.position.set(-0.84, 1.85, -0.05);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 1.25), seatMat); armR.position.set(0.84, 1.85, -0.05);
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.22), seatMat); base1.position.y = 0.18;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.55), seatMat); base2.position.y = 0.18;
  g.add(stem, seat, back, armL, armR, base1, base2, createGroundAO(texLib.contactShadow, 1.35, 1.35, 0.70));
  return g;
}

function createEnergyCube(texLib) {
  // Exact shot_080 orange-gold metallic cube with blazing cyan-white glowing core top + volumetric halo!
  const g = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({ map: texLib.cubeSide, color: 0xffffff, emissive: 0x773200, emissiveIntensity: 0.42, roughness: 0.28, metalness: 0.22 });
  const topMat = new THREE.MeshBasicMaterial({ map: texLib.cubeTopGlow, color: 0xffffff });
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.84, 0.84),
    [topMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  cube.rotation.set(0.32, 0.55, -0.18);
  g.add(cube);

  // Tight radiant cyan-turquoise volumetric aura right on cube core (keeps Captain's face warm peach!)
  const cubeHalo = createHaloSprite(texLib.volumetricHalo, 0x2cffea, 1.55, 1.55, 0.52);
  cubeHalo.position.set(0.04, 0.36, 0.10);
  const coreSpark = createHaloSprite(texLib.volumetricHalo, 0xe8ffff, 0.82, 0.82, 0.56);
  coreSpark.position.set(0.04, 0.38, 0.14);
  g.add(cubeHalo, coreSpark);

  // Foreground blue armored hero shoulder/pillar framing the left edge (exact shot_080!)
  const bluePillar = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 3.1, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x0c5cc4, roughness: 0.38, metalness: 0.18, envMapIntensity: 0.22 })
  );
  bluePillar.position.set(-1.38, -0.45, 0.52);
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.12, 1.08),
    new THREE.MeshStandardMaterial({ color: 0xff6e00, emissive: 0x883300, emissiveIntensity: 0.38 })
  );
  trim.position.set(-1.38, -1.78, 0.52);
  g.add(bluePillar, trim);
  return g;
}

function createShockwaveProp() {
  const g = new THREE.Group();
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.20, 12, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd020, transparent: true, opacity: 0.85, depthWrite: false })
  );
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.14, 12, 36),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.72, depthWrite: false })
  );
  const core = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 1.75, 24),
    new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
  );
  g.add(ring1, ring2, core);
  return g;
}

/* ============================================================================
 * DETERMINISTIC 3D MULTI-LAYERED CINEMA PARTICLE VFX (100% Scrub-Safe!)
 * Adapts automatically to shockwaves, launches, energy cube, sunset embers,
 * ash motes, and twilight streetlamp dust across every episode!
 * ============================================================================ */
function createCinemaParticles(texLib, count = 48) {
  const group = new THREE.Group();
  const sprites = [];
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: texLib.volumetricHalo,
      color: 0xffd850,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.userData.noShadow = true;
    sp.visible = false;
    group.add(sp);
    sprites.push(sp);
    seeds.push({
      a: ((i * 137.508) % 360) * Math.PI / 180,
      r: 0.25 + ((i * 29) % 100) / 100,
      h: ((i * 47) % 100) / 100,
      spd: 0.65 + ((i * 19) % 100) / 100,
      sz: 0.14 + ((i * 13) % 100) / 420,
      alt: i % 3
    });
  }

  function updateParticles(timeSec, uEff, mode, origin, impactPulse) {
    if (!mode || mode === 'none') {
      group.visible = false;
      return;
    }
    group.visible = true;
    const ox = origin[0], oy = origin[1], oz = origin[2];

    for (let i = 0; i < count; i++) {
      const sp = sprites[i];
      const s = seeds[i];

      if (mode === 'shockwave') {
        // Explosive radial sparks bursting outward from impact center
        const burst = Math.min(1, uEff * 1.45 + (impactPulse || 0) * 0.25);
        const rad = 0.6 + burst * (3.2 + s.r * 5.8);
        const ang = s.a + timeSec * (s.alt === 0 ? 1.8 : -1.4);
        const elev = (s.h - 0.5) * 4.4 * burst;
        sp.position.set(ox + Math.cos(ang) * rad, Math.max(0.15, oy + elev), oz + Math.sin(ang) * rad * 0.55);
        const sc = (0.28 + s.sz * 1.4) * (1.15 - burst * 0.55);
        sp.scale.set(sc, sc, 1);
        sp.material.color.setHex(s.alt === 0 ? 0xffe448 : s.alt === 1 ? 0x28fff0 : 0xff7a18);
        sp.material.opacity = Math.max(0, (1 - burst * 0.72) * 0.88);
        sp.visible = sp.material.opacity > 0.03;
      } else if (mode === 'launch') {
        // Fiery gold upward thruster sparks & exhaust trail behind launching hero
        const cycle = (timeSec * (1.2 + s.spd) + s.h) % 1;
        const rad = 0.35 + cycle * (1.4 + s.r * 1.4);
        const ang = s.a + timeSec * 4.2;
        sp.position.set(ox + Math.cos(ang) * rad, Math.max(0.08, oy - cycle * 4.2 + 0.6), oz + Math.sin(ang) * rad);
        const sc = (0.24 + s.sz) * (1 - cycle * 0.65);
        sp.scale.set(sc, sc * 1.8, 1);
        sp.material.color.setHex(s.alt === 0 ? 0xffd22a : 0xff6a14);
        sp.material.opacity = (1 - cycle) * 0.82;
        sp.visible = true;
      } else if (mode === 'energy_cube') {
        // Tight sparkling cyan plasma motes orbiting & rising softly around the energy cube
        if (i >= 24) { sp.visible = false; continue; }
        const cycle = (timeSec * (0.45 + s.spd * 0.35) + s.h) % 1;
        const rad = 0.42 + s.r * 0.68;
        const ang = s.a + timeSec * (1.6 + s.spd * 0.6);
        sp.position.set(ox + Math.cos(ang) * rad, oy + (cycle - 0.25) * 1.4, oz + Math.sin(ang) * rad * 0.7);
        const sc = (0.10 + s.sz * 0.5) * Math.sin(cycle * Math.PI);
        sp.scale.set(sc, sc, 1);
        sp.material.color.setHex(s.alt === 0 ? 0x38fff0 : 0xd8ffff);
        sp.material.opacity = Math.sin(cycle * Math.PI) * 0.72;
        sp.visible = sp.material.opacity > 0.03;
      } else if (mode === 'sunset_embers') {
        // Subtle glowing warm sunset embers drifting gently over helipad
        if (i >= 22) { sp.visible = false; continue; }
        const cycle = (timeSec * (0.22 + s.spd * 0.16) + s.h) % 1;
        const rad = 1.6 + s.r * 5.2;
        const ang = s.a + timeSec * 0.35;
        sp.position.set(ox + Math.cos(ang) * rad, 0.2 + cycle * 6.5, oz + Math.sin(ang) * rad);
        const sc = 0.12 + s.sz * 0.45;
        sp.scale.set(sc, sc, 1);
        sp.material.color.setHex(s.alt === 0 ? 0xff8c32 : 0xffd068);
        sp.material.opacity = Math.sin(cycle * Math.PI) * 0.45;
        sp.visible = sp.material.opacity > 0.03;
      } else if (mode === 'ash_motes') {
        // Quiet drifting dust motes rising in HQ sconce light
        if (i >= 18) { sp.visible = false; continue; }
        const cycle = (timeSec * (0.15 + s.spd * 0.12) + s.h) % 1;
        sp.position.set(ox + Math.cos(s.a + timeSec * 0.3) * (1.0 + s.r * 2.8), 0.3 + cycle * 4.8, oz + Math.sin(s.a) * (0.8 + s.r * 2.2));
        const sc = 0.09 + s.sz * 0.32;
        sp.scale.set(sc, sc, 1);
        sp.material.color.setHex(0xffe8c2);
        sp.material.opacity = Math.sin(cycle * Math.PI) * 0.32;
        sp.visible = sp.material.opacity > 0.02;
      } else {
        // Subtle ambient golden streetlamp light motes
        if (i >= 16) { sp.visible = false; continue; }
        const cycle = (timeSec * (0.14 + s.spd * 0.10) + s.h) % 1;
        sp.position.set(ox + Math.cos(s.a + timeSec * 0.25) * (2.5 + s.r * 6.5), 0.8 + cycle * 6.0, oz + Math.sin(s.a) * (2.5 + s.r * 6.5));
        const sc = 0.10 + s.sz * 0.36;
        sp.scale.set(sc, sc, 1);
        sp.material.color.setHex(0xffe680);
        sp.material.opacity = Math.sin(cycle * Math.PI) * 0.24;
        sp.visible = sp.material.opacity > 0.02;
      }
    }
  }

  return { group, updateParticles };
}

/* ============================================================================
 * THE 6 EXACT CAPTAIN INSTANT 3D SETS (Deep Roblox Lighting, AO & Halos!)
 * ============================================================================ */
function buildAllSets(texLib) {
  const sets = {};
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffffd8 });

  const poolTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#aaaaaa');
    g.addColorStop(1, '#000000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  const glassMat = new THREE.MeshStandardMaterial({ map: texLib.glassTower, color: 0xffffff, roughness: 0.32, metalness: 0.22, envMapIntensity: 0.28 });
  const paleGlassMat = new THREE.MeshStandardMaterial({ map: texLib.paleTower, color: 0xd8dfee, roughness: 0.45, metalness: 0.12, envMapIntensity: 0.18 });
  const brickWallMat = new THREE.MeshStandardMaterial({ map: texLib.brownstone, color: 0xffffff, roughness: 0.78, metalness: 0.04, envMapIntensity: 0.14 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ map: texLib.sandstoneTower, color: 0xffffff, roughness: 0.68, metalness: 0.04, envMapIntensity: 0.16 });
  const paverMat = new THREE.MeshStandardMaterial({ map: texLib.brickPaver, color: 0xa8a49c, roughness: 0.82, metalness: 0.04, envMapIntensity: 0.12 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: texLib.asphaltRoad, color: 0xffffff, roughness: 0.90, metalness: 0.02, envMapIntensity: 0.08 });
  const darkAsphaltMat = new THREE.MeshStandardMaterial({ map: texLib.darkAsphalt, color: 0xffffff, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.08 });

  /* ---------- SET 1: plaza_dusk (exact shot_000, shot_001, shot_020, shot_030, shot_040!) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 22, 16), new THREE.MeshBasicMaterial({ map: texLib.skyDusk, side: THREE.BackSide }));
    sky.userData.noShadow = true;
    g.add(sky);

    // Dark twilight plaza asphalt + flanking brick sidewalks
    const road = new THREE.Mesh(new THREE.PlaneGeometry(22, 140), darkAsphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.0, -10);
    g.add(road);

    const swGeo = new THREE.BoxGeometry(16, 0.24, 140);
    const swL = new THREE.Mesh(swGeo, paverMat); swL.position.set(-18.5, -0.06, -10);
    const swR = new THREE.Mesh(swGeo, paverMat); swR.position.set(18.5, -0.06, -10);
    g.add(swL, swR);

    // Curb & building-base Ambient Occlusion strips for crisp architectural grounding
    const aoCurbL = createEdgeAOStrip(texLib.edgeAO, 120, 1.8, 0.56);
    aoCurbL.rotation.z = -Math.PI / 2; aoCurbL.position.set(-9.7, 0.02, -10);
    const aoCurbR = createEdgeAOStrip(texLib.edgeAO, 120, 1.8, 0.56);
    aoCurbR.rotation.z = Math.PI / 2; aoCurbR.position.set(9.7, 0.02, -10);
    const aoBldL = createEdgeAOStrip(texLib.edgeAO, 64, 2.2, 0.62);
    aoBldL.rotation.z = -Math.PI / 2; aoBldL.position.set(-12.4, 0.075, -2);
    const aoBldR = createEdgeAOStrip(texLib.edgeAO, 64, 2.2, 0.62);
    aoBldR.rotation.z = Math.PI / 2; aoBldR.position.set(12.4, 0.075, -2);
    g.add(aoCurbL, aoCurbR, aoBldL, aoBldR);

    // Towering hero steel-blue glass skyscraper directly behind plaza (exact shot_000 & shot_001!)
    const mainTower = new THREE.Mesh(new THREE.BoxGeometry(18, 68, 16), glassMat);
    mainTower.position.set(-3.4, 34, -34);
    g.add(mainTower);
    const stepTop = new THREE.Mesh(new THREE.BoxGeometry(14, 22, 12), glassMat);
    stepTop.position.set(-3.4, 76, -34);
    g.add(stepTop);

    // Secondary pale misty high-rise & apartment blocks on right (exact shot_000 & shot_001!)
    const secTower = new THREE.Mesh(new THREE.BoxGeometry(13, 52, 13), paleGlassMat);
    secTower.position.set(10.5, 26, -44);
    const midApt = new THREE.Mesh(new THREE.BoxGeometry(16, 24, 12), paleGlassMat);
    midApt.position.set(11.5, 12, -32);
    g.add(secTower, midApt);

    // Flanking warm brownstone buildings with tall vertical GOLD League banners (exact shot_001!)
    const bLeft = new THREE.Mesh(new THREE.BoxGeometry(12, 46, 62), brickWallMat);
    bLeft.position.set(-19.5, 23, -2);
    const bRight = new THREE.Mesh(new THREE.BoxGeometry(12, 46, 62), brickWallMat);
    bRight.position.set(19.5, 23, -2);
    g.add(bLeft, bRight);

    const bannerMat = new THREE.MeshStandardMaterial({ map: texLib.streetBanner, color: 0xffffff, roughness: 0.45, metalness: 0.08, envMapIntensity: 0.20 });
    const banL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 17, 3.8), bannerMat);
    banL.position.set(-12.6, 15.0, 2.5);
    const banR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 17, 3.8), bannerMat);
    banR.position.set(12.6, 15.0, 2.5);
    g.add(banL, banR);

    // Lush multi-cluster leafy trees & glowing Victorian streetlamps + bollards (exact shot_000 / shot_001!)
    for (const [tx, tz, sc] of [[4.2, -5.8, 1.15], [8.8, -13, 1.35], [-9.2, -13, 1.25], [8.5, -22, 1.15], [-7.5, -22, 1.15]]) {
      const t = createRobloxTree(texLib);
      t.position.set(tx, 0, tz);
      t.scale.setScalar(sc);
      g.add(t);
    }
    for (const [lx, lz] of [[4.8, -3.4], [-9.2, -4.5], [9.2, -12.0], [-9.2, -14.0], [9.2, 4.0], [-9.2, 4.0]]) {
      const lp = createStreetlamp(lampGlow, poolTex, texLib);
      lp.position.set(lx, 0, lz);
      g.add(lp);
    }
    for (const bz of [-8, -2, 4, 10]) {
      const bl = createBollard(texLib); bl.position.set(-9.6, 0, bz);
      const br = createBollard(texLib); br.position.set(9.6, 0, bz);
      g.add(bl, br);
    }

    configureShadows(g, true, true);
    sets.plaza_dusk = {
      group: g,
      fogColor: 0x252e4f,
      fogDensity: 0.0052,
      hemi: [0x8296d0, 0x352818, 0.47],
      key: [0xffe2b4, 1.42, [12, 22, 18]],
      fill: [0x768ecc, 0.24, [-12, 8, 14]],
      rim: [0x588cff, 0.80, [-14, 14, -18]],
      pt: [0xffe048, 2.8, [4.6, 5.2, -2.6]]
    };
  }

  /* ---------- SET 2: avenue_crowd (exact shot_003 & shot_095!) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyDusk, side: THREE.BackSide }));
    sky.userData.noShadow = true;
    g.add(sky);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(20, 140), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    g.add(road);

    const swL = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), paverMat); swL.position.set(-18, -0.06, 0);
    const swR = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), paverMat); swR.position.set(18, -0.06, 0);
    g.add(swL, swR);

    // Curb AO strips along avenue edges
    const aoCurbL = createEdgeAOStrip(texLib.edgeAO, 120, 1.8, 0.62);
    aoCurbL.rotation.z = -Math.PI / 2; aoCurbL.position.set(-9.1, 0.02, 0);
    const aoCurbR = createEdgeAOStrip(texLib.edgeAO, 120, 1.8, 0.62);
    aoCurbR.rotation.z = Math.PI / 2; aoCurbR.position.set(9.1, 0.02, 0);
    g.add(aoCurbL, aoCurbR);

    const backFacade = new THREE.Mesh(new THREE.BoxGeometry(56, 36, 10), brickWallMat);
    backFacade.position.set(0, 18, -28);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(12, 40, 70), brickWallMat); sideL.position.set(-22, 20, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(12, 40, 70), brickWallMat); sideR.position.set(22, 20, 0);
    g.add(backFacade, sideL, sideR);

    for (const [lx, lz] of [[-10.2, -10], [10.2, -10], [-10.2, 4], [10.2, 4]]) {
      const lp = createStreetlamp(lampGlow, poolTex, texLib);
      lp.position.set(lx, 0, lz);
      g.add(lp);
    }
    for (const bz of [-12, -4, 4, 12]) {
      const bl = createBollard(texLib); bl.position.set(-9.5, 0, bz);
      const br = createBollard(texLib); br.position.set(9.5, 0, bz);
      g.add(bl, br);
    }

    configureShadows(g, true, true);
    sets.avenue_crowd = {
      group: g,
      fogColor: 0x10131e,
      fogDensity: 0.0055,
      hemi: [0x6c7ba8, 0x1c1510, 0.36],
      key: [0xffda94, 1.48, [10, 26, 16]],
      fill: [0x506290, 0.18, [-10, 8, 12]],
      rim: [0x6e92ff, 0.72, [-16, 12, -14]],
      pt: [0xffd840, 2.4, [0, 8.0, -2]]
    };
  }

  /* ---------- SET 3: intersection_golden (exact shot_015 & shot_045!) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyGolden, side: THREE.BackSide }));
    sky.userData.noShadow = true;
    g.add(sky);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 140), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    g.add(road);

    // Crisp bright white zebra crosswalks (exact shot_015!)
    const cwMat = new THREE.MeshStandardMaterial({ map: texLib.crosswalk, color: 0xffffff, roughness: 0.85, envMapIntensity: 0.08 });
    const cw1 = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 5.4), cwMat);
    cw1.rotation.x = -Math.PI / 2; cw1.position.set(0, 0.03, 3.8);
    const cw2 = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 5.4), cwMat);
    cw2.rotation.x = -Math.PI / 2; cw2.position.set(0, 0.03, -9.2);
    g.add(cw1, cw2);

    // Vivid golden-yellow illuminated running-bond brick sidewalks (exact shot_045!)
    const goldBrickMat = new THREE.MeshStandardMaterial({
      map: texLib.brickPaver, color: 0xffe446,
      emissive: 0x523c00, emissiveIntensity: 0.34,
      roughness: 0.68, envMapIntensity: 0.12
    });
    const swL = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), goldBrickMat); swL.position.set(-16.5, -0.05, 0);
    const swR = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), goldBrickMat); swR.position.set(16.5, -0.05, 0);
    g.add(swL, swR);

    // Curb & building-base AO strips for warm golden-hour contrast
    const aoCurbL = createEdgeAOStrip(texLib.edgeAO, 120, 1.6, 0.54);
    aoCurbL.rotation.z = -Math.PI / 2; aoCurbL.position.set(-8.2, 0.02, 0);
    const aoCurbR = createEdgeAOStrip(texLib.edgeAO, 120, 1.6, 0.54);
    aoCurbR.rotation.z = Math.PI / 2; aoCurbR.position.set(8.2, 0.02, 0);
    g.add(aoCurbL, aoCurbR);

    // Sunlit Manhattan sandstone & brownstone towers flanking the golden canyon (leaving wide open yellow sidewalk x = 9..15!)
    for (let i = 0; i < 5; i++) {
      const z = -10 - i * 20;
      const bL = new THREE.Mesh(new THREE.BoxGeometry(12, 38 + (i % 2) * 16, 17), i % 2 === 0 ? brickWallMat : sandstoneMat);
      bL.position.set(-20.5, 19 + (i % 2) * 8, z);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(12, 36 + ((i + 1) % 2) * 18, 17), i % 2 === 0 ? brickWallMat : sandstoneMat);
      bR.position.set(21.5, 18 + ((i + 1) % 2) * 9, z);
      g.add(bL, bR);
    }

    // Grand Neoclassical Stone Bank with pediment, Ionic columns & US Flags (exact shot_015!)
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xdec4ac, roughness: 0.62, envMapIntensity: 0.16 });
    const bankBody = new THREE.Mesh(new THREE.BoxGeometry(8, 13, 20), marbleMat);
    bankBody.position.set(17.5, 6.5, -16);
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(7, 2.4, 20), marbleMat);
    entablature.position.set(14.8, 11.8, -16);
    const pedGeo = new THREE.CylinderGeometry(0, 6.2, 3.2, 4);
    pedGeo.rotateY(Math.PI / 4);
    const pediment = new THREE.Mesh(pedGeo, marbleMat);
    pediment.position.set(14.8, 14.4, -16);
    pediment.scale.set(0.7, 1.0, 1.85);
    g.add(bankBody, entablature, pediment);

    const flagMat = new THREE.MeshBasicMaterial({ map: texLib.usFlag, side: THREE.DoubleSide });
    for (let cz = -23; cz <= -9; cz += 3.5) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 10.6, 12), marbleMat);
      col.position.set(12.8, 5.3, cz);
      g.add(col);
    }
    const flag1 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), flagMat);
    flag1.position.set(11.6, 6.8, -11.2); flag1.rotation.y = -0.35;
    const flag2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), flagMat);
    flag2.position.set(11.6, 6.8, -16.5); flag2.rotation.y = -0.35;
    g.add(flag1, flag2);

    // Overhead silver traffic signal gantry with blazing white light + volumetric glare halo (exact shot_015!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xa2a8b2, roughness: 0.35, metalness: 0.65 });
    const gantryPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 12.2, 8), poleMat);
    gantryPost.position.set(-8.6, 6.1, -6.5);
    const gantryArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 17.5, 8), poleMat);
    gantryArm.rotation.z = Math.PI / 2;
    gantryArm.position.set(0, 11.2, -6.5);
    const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.7), new THREE.MeshStandardMaterial({ color: 0xe2e4e8, roughness: 0.4 }));
    sigBox.position.set(3.0, 10.3, -6.5);
    const redLight = new THREE.Mesh(new THREE.CircleGeometry(0.30, 12), new THREE.MeshBasicMaterial({ color: 0xff1c1c }));
    redLight.position.set(3.0, 11.0, -6.12);
    const redHalo = createHaloSprite(texLib.volumetricHalo, 0xff2818, 1.4, 1.4, 0.58);
    redHalo.position.set(3.0, 11.0, -6.05);
    const glareBulb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glareBulb.position.set(-5.6, 10.6, -6.5);
    const glareHalo = createHaloSprite(texLib.volumetricHalo, 0xfff8dc, 6.4, 6.4, 0.88);
    glareHalo.position.set(-5.6, 10.6, -6.2);
    g.add(gantryPost, gantryArm, sigBox, redLight, redHalo, glareBulb, glareHalo);

    // Vintage streetlamps + lush leafy trees (including right golden brick sidewalk for exact shot_045!)
    const lp1 = createStreetlamp(lampGlow, poolTex, texLib); lp1.position.set(3.8, 0, -2.5);
    const lp2 = createStreetlamp(lampGlow, poolTex, texLib); lp2.position.set(-8.5, 0, -12);
    const lp3 = createStreetlamp(lampGlow, poolTex, texLib); lp3.position.set(14.0, 0, -2.2);
    const tr = createRobloxTree(texLib); tr.position.set(5.4, 0, -4.8); tr.scale.setScalar(1.25);
    const tr2 = createRobloxTree(texLib); tr2.position.set(15.2, 0, -5.8); tr2.scale.setScalar(1.3);
    g.add(lp1, lp2, lp3, tr, tr2);

    configureShadows(g, true, true);
    sets.intersection_golden = {
      group: g,
      fogColor: 0xc29274,
      fogDensity: 0.0042,
      hemi: [0xffd8aa, 0x482d18, 0.52],
      key: [0xffcc78, 1.68, [16, 20, 16]],
      fill: [0xffa860, 0.24, [-12, 8, 14]],
      rim: [0xff9c3c, 0.92, [-16, 10, -18]],
      pt: [0xffe640, 3.2, [13.5, 5.6, -2.0]]
    };
  }

  /* ---------- SET 4: league_stage (exact shot_065 JET-BLACK LEAGUE OF GREATNESS banner + podium!) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyDusk, side: THREE.BackSide }));
    sky.userData.noShadow = true;
    g.add(sky);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), darkAsphaltMat);
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);

    // Deep blue glass tower directly behind stage
    const bgTower = new THREE.Mesh(new THREE.BoxGeometry(30, 62, 14), glassMat);
    bgTower.position.set(0, 31, -22);
    g.add(bgTower);

    // Exact JET-BLACK & RICH GOLD hanging LEAGUE OF GREATNESS banner (MeshBasicMaterial keeps blacks pure #020203!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.35, metalness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4b600, emissive: 0x553800, emissiveIntensity: 0.32, roughness: 0.25, metalness: 0.5 });
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 15.8, 10), poleMat); poleL.position.set(-4.35, 7.9, -2.6);
    const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 15.8, 10), poleMat); poleR.position.set(4.35, 7.9, -2.6);
    const finL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat); finL.position.set(-4.35, 15.85, -2.6);
    const finR = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat); finR.position.set(4.35, 15.85, -2.6);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 9.2, 10), goldMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 15.1, -2.6);

    const bannerPlane = new THREE.Mesh(
      new THREE.BoxGeometry(8.1, 11.0, 0.16),
      new THREE.MeshBasicMaterial({ map: texLib.leagueBanner, color: 0xffffff })
    );
    bannerPlane.position.set(0, 9.4, -2.6);
    g.add(poleL, poleR, finL, finR, crossbar, bannerPlane);

    // Glossy red speaker podium in front + soft floor AO (exact shot_065!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9e120e, roughness: 0.44, metalness: 0.08, envMapIntensity: 0.22 });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.45, 1.05), woodMat);
    podium.position.set(0, 1.225, 1.45);
    const podiumTop = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 1.25), woodMat);
    podiumTop.position.set(0, 2.50, 1.45);
    podiumTop.rotation.x = 0.15;
    const podAO = createGroundAO(texLib.contactShadow, 1.6, 1.2, 0.72);
    podAO.position.set(0, 0.022, 1.45);
    g.add(podium, podiumTop, podAO);

    configureShadows(g, true, true);
    sets.league_stage = {
      group: g,
      fogColor: 0x131930,
      fogDensity: 0.005,
      hemi: [0x6e82ba, 0x1c1512, 0.44],
      key: [0xffde98, 1.54, [8, 18, 16]],
      fill: [0x647ab8, 0.22, [-10, 8, 12]],
      rim: [0xffb424, 0.86, [-10, 12, -8]],
      pt: [0xffe07d, 2.2, [0, 7.5, 4.5]]
    };
  }

  /* ---------- SET 5: rooftop_sunset (exact shot_075 pitch-black roof + glowing orange helipad + sunset clouds!) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), new THREE.MeshBasicMaterial({ map: texLib.skySunset, side: THREE.BackSide }));
    sky.userData.noShadow = true;
    g.add(sky);

    // Pitch-black rooftop deck (exact shot_075!)
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(30, 2.0, 30),
      new THREE.MeshBasicMaterial({ color: 0x030305 })
    );
    roof.position.y = -1.0;
    g.add(roof);

    // Blazing glowing orange-red circular helipad ring + soft radial up-glow haze (exact shot_075!)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.0, 5.1, 44),
      new THREE.MeshBasicMaterial({ color: 0xff5a00, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 7.45, 48),
      new THREE.MeshBasicMaterial({ color: 0xff7000, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    g.add(outerRing);

    const padGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 14.5),
      new THREE.MeshBasicMaterial({
        map: texLib.volumetricHalo,
        color: 0xff5400,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    padGlow.rotation.x = -Math.PI / 2;
    padGlow.position.y = 0.035;
    padGlow.userData.noShadow = true;
    g.add(padGlow);

    // Silhouetted dusk glass skyscraper rising on left background (exact shot_075!)
    const duskGlass = new THREE.MeshStandardMaterial({ map: texLib.glassTower, color: 0x865668, roughness: 0.45, metalness: 0.15, envMapIntensity: 0.14 });
    const distTower = new THREE.Mesh(new THREE.BoxGeometry(13, 30, 13), duskGlass);
    distTower.position.set(-14, -4, -22);
    g.add(distTower);

    configureShadows(g, true, true);
    sets.rooftop_sunset = {
      group: g,
      fogColor: 0x4a2434,
      fogDensity: 0.0040,
      hemi: [0xd48288, 0x1a0810, 0.50],
      key: [0xff904a, 1.72, [16, 10, 14]],
      fill: [0x6e5478, 0.24, [-14, 6, 12]],
      rim: [0xff4458, 1.05, [-14, 14, -16]],
      pt: [0xff5c00, 2.8, [0, 2.0, 2.5]]
    };
  }

  /* ---------- SET 6: hq_interior (exact shot_055 & shot_080 pitch-black HQ + blazing white wall orb!) ---------- */
  {
    const g = new THREE.Group();
    const darkWall = new THREE.MeshBasicMaterial({ color: 0x030305 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x252732, roughness: 0.80, metalness: 0.04, envMapIntensity: 0.08 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), floorMat);
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(34, 20, 0.6), darkWall);
    backWall.position.set(0, 10, -8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 20, 34), darkWall);
    leftWall.position.set(-12, 10, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 20, 34), darkWall);
    rightWall.position.set(12, 10, 0);
    g.add(backWall, leftWall, rightWall);

    // Wall-to-floor AO strips so dark HQ floor meets walls seamlessly
    const backAO = createEdgeAOStrip(texLib.edgeAO, 32, 3.2, 0.82);
    backAO.position.set(0, 0.02, -6.2);
    g.add(backAO);

    // Blazing white wall sconce orb + large soft volumetric halo + warm floor spill (exact shot_055!)
    const sconce = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sconce.position.set(0.75, 4.4, -6.2);
    const sconceHalo = createHaloSprite(texLib.volumetricHalo, 0xfff5e4, 4.8, 4.8, 0.78);
    sconceHalo.position.set(0.75, 4.4, -5.85);
    const sconcePool = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffecc8,
        alphaMap: poolTex,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    sconcePool.rotation.x = -Math.PI / 2;
    sconcePool.position.set(0.35, 0.028, 0.4);
    sconcePool.userData.noShadow = true;
    g.add(sconce, sconceHalo, sconcePool);

    configureShadows(g, true, true);
    sets.hq_interior = {
      group: g,
      fogColor: 0x030306,
      fogDensity: 0.011,
      hemi: [0x3c4560, 0x121016, 0.30],
      key: [0xffe6c4, 1.56, [6, 10, 12]],
      fill: [0x323b56, 0.16, [-8, 6, 10]],
      rim: [0x58a8ff, 0.72, [-8, 8, -4]],
      pt: [0xfff4d8, 3.6, [0.75, 4.4, -4.2]]
    };
  }

  return sets;
}

/* ============================================================================
 * CHARACTER POSE LIBRARY (3D Articulated Roblox R6 Shoulder + Elbow Poses!)
 * ============================================================================ */
function setArmPose(arm, shRot, elRot) {
  arm.rotation.set(shRot[0], shRot[1], shRot[2]);
  if (arm.userData.elbow) {
    if (elRot) arm.userData.elbow.rotation.set(elRot[0], elRot[1], elRot[2]);
    else arm.userData.elbow.rotation.set(0, 0, 0);
  }
}

function applyActorPose(rig, poseName, t, capeBoost = 1.0, uEff = 0.5, impactPulse = 0) {
  const Anim = window.CIAnim;
  const breathe = Math.sin(t * 2.6) * 0.028;
  const headDrift = Math.sin(t * 1.55) * 0.045;

  // Volume-preserving squash & stretch + anticipation vertical offset
  const sq = Anim
    ? Anim.computeSquashStretch(poseName, uEff, t, impactPulse)
    : { sx: 1, sy: 1, sz: 1, dy: 0 };

  rig.body.position.set(0, sq.dy, 0);
  rig.body.scale.set(sq.sx, sq.sy, sq.sz);
  rig.body.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  setArmPose(rig.armL, [0, 0, 0.08], [0, 0, 0]);
  setArmPose(rig.armR, [0, 0, -0.08], [0, 0, 0]);
  rig.legL.rotation.set(0, 0, 0);
  rig.legR.rotation.set(0, 0, 0);

  if (rig.isMech) {
    if (poseName === 'mech_roar') {
      const heave = Math.sin(t * 3.6);
      rig.torso.rotation.x = 0.06 + heave * 0.035;
      rig.armL.rotation.set(-0.85 - heave * 0.14, 0, 0.45 + heave * 0.05);
      rig.armR.rotation.set(-0.85 + heave * 0.14, 0, -0.45 - heave * 0.05);
      rig.neck.rotation.set(-0.06 + Math.sin(t * 5.2) * 0.045, Math.sin(t * 2.1) * 0.05, 0);
    } else if (poseName === 'mech_slam') {
      // Heavy wind-up anticipation -> explosive downward slam follow-through
      const cyc = (uEff * 1.6) % 1;
      const slamWave = cyc < 0.35
        ? -Math.sin((cyc / 0.35) * Math.PI * 0.5) * 0.72
        : Math.sin(((cyc - 0.35) / 0.65) * Math.PI) * 0.85;
      rig.armL.rotation.set(-1.55 + slamWave, 0, 0.25);
      rig.armR.rotation.set(-1.55 + slamWave, 0, -0.25);
      rig.torso.rotation.x = 0.12 + slamWave * 0.14;
      rig.neck.rotation.x = -0.08 + slamWave * 0.06;
    } else if (poseName === 'mech_hit') {
      const recoil = Anim ? Anim.easeOutBack(Math.min(1, uEff * 1.6), 1.2) : 1.0;
      const jolt = impactPulse * 0.12;
      rig.torso.rotation.x = -0.30 * recoil - jolt;
      rig.torso.rotation.z = -0.15 * recoil;
      rig.neck.rotation.x = -0.18 * recoil;
      rig.armL.rotation.set(-1.12 * recoil, 0, 0.88);
      rig.armR.rotation.set(-0.82 * recoil, 0, -0.92);
    }
    return;
  }

  switch (poseName) {
    case 'fist_clasp':
      // Exact shot_000 iconic hands-clasped-in-front power stance with living shoulder/breath tension
      rig.torso.rotation.x = 0.02 + breathe * 0.45;
      setArmPose(rig.armL, [-0.82 + breathe * 0.4, 0.08, 0.44], [-0.52, 0.12, 0.92]);
      setArmPose(rig.armR, [-0.82 + breathe * 0.4, -0.08, -0.44], [-0.52, -0.12, -0.92]);
      rig.neck.rotation.set(0.04 + breathe * 0.8, headDrift * 0.4, 0);
      break;
    case 'hero_hips':
      rig.torso.rotation.z = Math.sin(t * 1.4) * 0.02;
      setArmPose(rig.armL, [-0.10, 0, -0.22 - breathe * 0.5], [-0.20, 0, 0.34]);
      setArmPose(rig.armR, [-0.10, 0, 0.22 + breathe * 0.5], [-0.20, 0, -0.34]);
      rig.neck.rotation.set(breathe * 0.5, headDrift, -0.02 + Math.sin(t * 1.1) * 0.02);
      break;
    case 'arms_crossed':
      // Exact shot_045 & shot_075 tight folded arms cleanly across front of chest + confident stance
      rig.torso.rotation.x = -0.02 + breathe * 0.4;
      setArmPose(rig.armL, [-0.72, 0.08, 0.38], [-0.58, 0.14, 1.05]);
      setArmPose(rig.armR, [-0.78, -0.08, -0.38], [-0.52, -0.14, -1.05]);
      rig.neck.rotation.set(0.02 + breathe * 0.5, headDrift * 0.5, 0.02);
      break;
    case 'hover_idle': {
      const bob = Math.sin(t * 2.9) * 0.22 + Math.sin(t * 5.8) * 0.03;
      rig.body.position.y += bob;
      rig.torso.rotation.x = 0.06 + Math.cos(t * 2.9) * 0.03;
      setArmPose(rig.armL, [-0.14 + Math.sin(t * 2.9) * 0.05, 0, -0.28], [-0.12, 0, 0]);
      setArmPose(rig.armR, [-0.14 + Math.sin(t * 2.9) * 0.05, 0, 0.28], [-0.12, 0, 0]);
      rig.legL.rotation.x = 0.20 + Math.sin(t * 2.9 - 0.6) * 0.06;
      rig.legR.rotation.x = -0.10 + Math.cos(t * 2.9 - 0.6) * 0.05;
      rig.neck.rotation.set(-0.04, headDrift * 0.6, 0);
      break;
    }
    case 'hover_punch': {
      // Anticipation wind-up -> forward kinetic thrust
      const lunge = Anim ? Anim.easeOutExpo(Math.min(1, Math.max(0, (uEff - 0.18) / 0.55))) : 0.7;
      rig.body.position.y += Math.sin(t * 3.8) * 0.16;
      rig.torso.rotation.x = 0.12 + lunge * 0.12;
      rig.torso.rotation.y = 0.14 - lunge * 0.32;
      setArmPose(rig.armL, [-0.45 - lunge * 0.18, 0, -0.34], [-0.45, 0, 0]);
      setArmPose(rig.armR, [-0.75 - lunge * 0.92, 0, 0.08], [-0.35 + lunge * 0.28, 0, 0]);
      rig.legL.rotation.x = 0.32;
      rig.neck.rotation.y = -rig.torso.rotation.y * 0.65;
      break;
    }
    case 'punch_impact': {
      // Explosive wind-up -> hit-stop punch strike -> follow-through settle
      const strike = Anim ? Anim.easeOutExpo(Math.min(1, uEff / 0.38)) : 1.0;
      const follow = 1.0 + impactPulse * 0.14;
      rig.torso.rotation.x = (0.28 * strike) * follow;
      rig.torso.rotation.y = (-0.34 * strike) * follow;
      setArmPose(rig.armR, [-1.72 * strike, 0.10, 0.06], [0, 0, 0]);
      setArmPose(rig.armL, [0.58 * strike, 0, -0.36], [-0.42, 0, 0]);
      rig.legL.rotation.x = -0.34 * strike;
      rig.legR.rotation.x = 0.38 * strike;
      rig.neck.rotation.set(-0.08, 0.22 * strike, 0);
      break;
    }
    case 'sky_launch': {
      // Anticipation crouch (u < 0.22) -> aerodynamic rocket stretch!
      const launch = Anim ? Anim.easeOutExpo(Math.max(0, (uEff - 0.18) / 0.55)) : 1.0;
      const crouch = uEff < 0.22 ? Math.sin((uEff / 0.22) * Math.PI) : 0;
      rig.torso.rotation.x = 0.18 * crouch + 0.12 * launch;
      setArmPose(rig.armL, [-0.55 * crouch - 2.75 * launch, 0, -0.14], [0, 0, 0]);
      setArmPose(rig.armR, [-0.55 * crouch - 2.65 * launch, 0, 0.14], [0, 0, 0]);
      rig.legL.rotation.x = 0.24 * launch - 0.28 * crouch;
      rig.legR.rotation.x = 0.10 * launch + 0.22 * crouch;
      rig.neck.rotation.x = -0.18 * launch;
      break;
    }
    case 'wave_cheer':
      // Upbeat rhythmic wave with lively wrist/elbow follow-through
      setArmPose(rig.armL, [-0.38 + Math.sin(t * 5.2) * 0.08, 0, -0.52], [-0.55 + Math.cos(t * 5.2) * 0.12, 0, -0.20]);
      setArmPose(rig.armR, [-0.25, 0, 0.22], [-0.25, 0, 0]);
      rig.neck.rotation.set(0, headDrift * 0.7, Math.sin(t * 2.6) * 0.04);
      break;
    case 'victory_arms': {
      const lift = Math.sin(t * 4.4) * 0.08;
      setArmPose(rig.armL, [-2.45 + lift, 0, -0.32], [0, 0, 0]);
      setArmPose(rig.armR, [-2.45 - lift, 0, 0.32], [0, 0, 0]);
      rig.neck.rotation.x = -0.08 + breathe;
      break;
    }
    case 'podium_speech':
      // Exact shot_065 standing confidently behind red podium with rhythmic orator gestures!
      rig.torso.rotation.y = Math.sin(t * 1.8) * 0.04;
      setArmPose(rig.armL, [-0.62 + Math.sin(t * 4.0) * 0.10, 0, 0.14], [-0.42 + Math.cos(t * 4.0) * 0.08, 0, 0.12]);
      setArmPose(rig.armR, [-0.66 - Math.sin(t * 4.0) * 0.10, 0, -0.14], [-0.42 - Math.cos(t * 4.0) * 0.08, 0, -0.12]);
      rig.neck.rotation.set(breathe, Math.sin(t * 2.2) * 0.07, 0);
      break;
    case 'desk_hands':
      // Exact shot_020 hands resting forward on merch table with weary sigh!
      rig.torso.rotation.x = 0.06 + breathe * 0.6;
      setArmPose(rig.armL, [-0.74, 0.06, 0.14], [-0.48, 0.08, 0.16]);
      setArmPose(rig.armR, [-0.74, -0.06, -0.14], [-0.48, -0.08, -0.16]);
      rig.neck.rotation.set(0.06 + breathe, headDrift * 0.4, 0);
      break;
    case 'shrug':
      setArmPose(rig.armL, [-0.65 + breathe * 1.2, 0, -0.52], [-0.55, 0, 0]);
      setArmPose(rig.armR, [-0.65 + breathe * 1.2, 0, 0.52], [-0.55, 0, 0]);
      rig.neck.rotation.set(0.04, 0, 0.11 + Math.sin(t * 3.0) * 0.03);
      break;
    case 'point_right':
      setArmPose(rig.armL, [-0.15, 0, -0.16], [0, 0, 0]);
      setArmPose(rig.armR, [-1.32 + Math.sin(t * 4.5) * 0.05, 0.12, 0.16], [0, 0, 0]);
      rig.neck.rotation.y = -0.10 + headDrift * 0.4;
      break;
    case 'cube_charge':
      // Exact shot_080: cradles glowing energy cube cleanly from underneath without blocking the glowing cyan top!
      rig.torso.rotation.x = 0.03 + breathe * 0.4;
      setArmPose(rig.armL, [-0.32, 0.08, -0.18], [-0.42, 0, 0.10]);
      setArmPose(rig.armR, [-0.40, -0.10, -0.18], [-0.28, -0.06, -0.10]);
      rig.neck.rotation.set(0.06 + breathe * 0.5, -0.04, 0);
      break;
    case 'fly_brace':
      rig.body.position.y += Math.sin(t * 5) * 0.20;
      rig.torso.rotation.x = -0.08;
      setArmPose(rig.armL, [-1.20, 0.18, -0.38], [-0.35, 0, 0]);
      setArmPose(rig.armR, [-1.20, -0.18, 0.38], [-0.35, 0, 0]);
      rig.legL.rotation.x = 0.36;
      rig.legR.rotation.x = 0.18;
      break;
    case 'run_flee': {
      const cyc = Math.sin(t * 11);
      rig.torso.rotation.x = 0.22;
      rig.torso.rotation.y = -cyc * 0.14;
      setArmPose(rig.armL, [-1.1 + cyc * 0.58, 0, -0.24], [-0.48, 0, 0]);
      setArmPose(rig.armR, [-1.1 - cyc * 0.58, 0, 0.24], [-0.48, 0, 0]);
      rig.legL.rotation.x = cyc * 0.74;
      rig.legR.rotation.x = -cyc * 0.74;
      rig.neck.rotation.y = cyc * 0.08;
      break;
    }
    default:
      setArmPose(rig.armL, [0, 0, -0.10 - breathe], [0, 0, 0]);
      setArmPose(rig.armR, [0, 0, 0.10 + breathe], [0, 0, 0]);
  }

  // Multi-harmonic traveling-wave cape cloth physics + secondary collar wing sway
  if (rig.cape) {
    const dynBoost = capeBoost + impactPulse * 0.45;
    rig.cape.pivot.rotation.x = 0.10 + dynBoost * 0.105 + Math.sin(t * 4.2) * 0.048 * dynBoost;
    rig.cape.pivot.rotation.z = Math.sin(t * 2.4) * 0.025 * dynBoost;
    if (rig.cape.wingL && rig.cape.wingR) {
      const wFlutter = Math.sin(t * 6.5) * 0.025 * dynBoost;
      rig.cape.wingL.rotation.z = -0.44 - wFlutter;
      rig.cape.wingR.rotation.z = 0.44 + wFlutter;
    }
    const pos = rig.cape.mesh.geometry.attributes.position;
    const base = rig.cape.baseGeoPos;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      if (Anim) {
        const wv = Anim.computeCapeWave(bx, by, t, dynBoost);
        pos.setX(i, bx + wv.dx);
        pos.setZ(i, bz + wv.dz);
      } else {
        const factor = Math.max(0, (1.525 - by) / 3.05);
        pos.setZ(i, bz + Math.sin(t * 4.8 + bx * 2.2 + by * 1.4) * 0.11 * factor * dynBoost);
      }
    }
    pos.needsUpdate = true;
  }
}

/* ============================================================================
 * REAL-TIME ROBLOX 3-TIER BLOOM + CINEMATIC COLOR GRADING + CAPTION + POSTERIZER
 * ============================================================================ */
function applyRobloxPostFX(e, activeSetId) {
  const PostFX = window.CIPostFX;
  const preset = PostFX ? PostFX.getGradePreset(activeSetId) : {
    bloomThreshold: 172, bloomKnee: 66, bloomStrength: 0.48
  };

  // 1. Extract bright emissive & high-saturation highlights into bloom buffer
  const bw = e.bloomBuf.width, bh = e.bloomBuf.height;
  const bCtx = e.bloomCtx;
  bCtx.clearRect(0, 0, bw, bh);
  bCtx.drawImage(e.refBuf, 0, 0, bw, bh);
  const bImg = bCtx.getImageData(0, 0, bw, bh);

  if (PostFX) {
    PostFX.extractBloomHighlights(bImg.data, bImg.data, preset.bloomThreshold, preset.bloomKnee);
  } else {
    const d = bImg.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const excess = Math.max(0, maxC - 178) + Math.max(0, luma - 172) * 0.6;
      const k = excess > 0 ? Math.min(1.0, excess / 68) : 0;
      d[i] = Math.round(r * k);
      d[i + 1] = Math.round(g * k);
      d[i + 2] = Math.round(b * k);
      d[i + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);

  // 2. Per-set Roblox Future Lighting LUT Color Grading & subtle edge vignette
  const rCtx = e.refCtx;
  if (PostFX) {
    const frameImg = rCtx.getImageData(0, 0, RENDER_W, RENDER_H);
    PostFX.applyColorGradeAndVignette(frameImg.data, RENDER_W, RENDER_H, preset);
    rCtx.putImageData(frameImg, 0, 0);
  }

  // 3. 3-tier selective highlight bloom (tight crisp core + medium halo + wide atmospheric glow!)
  const s = preset.bloomStrength != null ? preset.bloomStrength : 0.48;
  rCtx.save();
  rCtx.globalCompositeOperation = 'screen';
  rCtx.filter = 'blur(4px)';
  rCtx.globalAlpha = Math.min(0.85, s * 0.72);
  rCtx.drawImage(e.bloomBuf, 0, 0, RENDER_W, RENDER_H);
  rCtx.filter = 'blur(11px)';
  rCtx.globalAlpha = Math.min(0.85, s * 0.62);
  rCtx.drawImage(e.bloomBuf, 0, 0, RENDER_W, RENDER_H);
  rCtx.filter = 'blur(24px)';
  rCtx.globalAlpha = Math.min(0.75, s * 0.42);
  rCtx.drawImage(e.bloomBuf, 0, 0, RENDER_W, RENDER_H);
  rCtx.restore();
}

/* Cinema radial action speed lines & hit-stop impact flash overlay (launches, whip-pans, punch impacts!) */
function drawSpeedLinesOverlay(ctx, w, h, intensity, frameIdx, impactPulse) {
  const amt = Math.min(1, intensity || 0);
  const pulse = Math.min(1, impactPulse || 0);
  if (amt < 0.04 && pulse < 0.04) return;

  ctx.save();
  const cx = w * 0.5;
  const cy = h * 0.45;
  const maxR = Math.hypot(w, h) * 0.62;

  if (amt >= 0.04) {
    const rays = 44;
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * Math.PI * 2 + Math.sin(i * 17.3 + frameIdx * 0.7) * 0.06;
      const innerFrac = 0.44 + ((i * 31 + frameIdx * 7) % 19) * 0.014 - amt * 0.10;
      const r0 = maxR * Math.max(0.28, innerFrac);
      const r1 = maxR * 1.05;
      const width = 1.6 + ((i * 13) % 5) * 0.85 * amt;
      const alpha = (0.14 + ((i * 23 + frameIdx * 3) % 10) * 0.025) * amt;
      ctx.strokeStyle = i % 4 === 0 ? `rgba(255,222,120,${alpha.toFixed(3)})` : `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }
  }

  // Crisp comic/anime hit-stop radial impact flash on freeze-frame peaks
  if (pulse >= 0.08) {
    const fg = ctx.createRadialGradient(cx, cy, 12, cx, cy, maxR * 0.92);
    fg.addColorStop(0, `rgba(255,248,210,${(pulse * 0.24).toFixed(3)})`);
    fg.addColorStop(0.55, `rgba(255,190,60,${(pulse * 0.10).toFixed(3)})`);
    fg.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function drawCaptainCaption(ctx, w, h, text) {
  if (!text) return;
  ctx.save();
  const fs = text.length > 10 ? Math.round(w * 0.072) : text.length > 7 ? Math.round(w * 0.080) : Math.round(w * 0.090);
  ctx.font = `900 ${fs}px "Arial Black", Impact, "Montserrat", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = w * 0.5;
  const cy = h * 0.72;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(10, Math.round(fs * 0.28));
  ctx.strokeStyle = '#000000';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 3;
  ctx.strokeText(text, cx, cy);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

/* Real K-level block-posterized Traced Final (matches Captain Instant v9 gate!) */
function posterizeToTracedFinal(refImgData, outImgData, w, h, blockSize = 2, levels = 10) {
  const src = refImgData.data;
  const dst = outImgData.data;
  const step = 255 / (levels - 1);

  for (let by = 0; by < h; by += blockSize) {
    const yEnd = Math.min(h, by + blockSize);
    for (let bx = 0; bx < w; bx += blockSize) {
      const xEnd = Math.min(w, bx + blockSize);
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let y = by; y < yEnd; y++) {
        let row = (y * w + bx) * 4;
        for (let x = bx; x < xEnd; x++, row += 4) {
          sr += src[row];
          sg += src[row + 1];
          sb += src[row + 2];
          cnt++;
        }
      }
      const qr = Math.min(255, Math.round(Math.round((sr / cnt) / step) * step));
      const qg = Math.min(255, Math.round(Math.round((sg / cnt) / step) * step));
      const qb = Math.min(255, Math.round(Math.round((sb / cnt) / step) * step));
      for (let y = by; y < yEnd; y++) {
        let row = (y * w + bx) * 4;
        for (let x = bx; x < xEnd; x++, row += 4) {
          dst[row] = qr;
          dst[row + 1] = qg;
          dst[row + 2] = qb;
          dst[row + 3] = 255;
        }
      }
    }
  }
}

function computeDiffImageData(refImgData, finImgData, outImgData) {
  const a = refImgData.data;
  const b = finImgData.data;
  const d = outImgData.data;
  let sumAbs = 0;
  const px = a.length >> 2;
  for (let i = 0; i < a.length; i += 4) {
    const dr = Math.abs(a[i] - b[i]);
    const dg = Math.abs(a[i + 1] - b[i + 1]);
    const db = Math.abs(a[i + 2] - b[i + 2]);
    sumAbs += dr + dg + db;
    d[i] = Math.min(255, dr * 3);
    d[i + 1] = Math.min(255, dg * 3);
    d[i + 2] = Math.min(255, db * 3);
    d[i + 3] = 255;
  }
  return sumAbs / (px * 3);
}

/* ============================================================================
 * SINGLETON 3D ENGINE INITIALIZER & PUBLIC API
 * ============================================================================ */
let engine = null;

function ensureEngine() {
  if (engine) return engine;

  const isSoftwareGl = detectSoftwareGl();
  const glCanvas = document.createElement('canvas');
  glCanvas.width = RENDER_W;
  glCanvas.height = RENDER_H;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setSize(RENDER_W, RENDER_H, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Crisp Roblox saturation & deep pure blacks + real PCFSoftShadowMap on GPU!
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.20;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(45, RENDER_W / RENDER_H, 0.1, 300);

  // Shared 4-point cinema lighting rig (hemi + shadow-casting key + soft fill + colored rim + local accent point)
  const hemiLight = new THREE.HemisphereLight(0x768bc8, 0x2a1f12, 0.42);
  const keyLight = new THREE.DirectionalLight(0xffe0ac, 1.48);
  keyLight.position.set(12, 22, 18);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 85;
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.03;
  keyLight.shadow.radius = 3;
  const fillLight = new THREE.DirectionalLight(0x7088c8, 0.24);
  fillLight.position.set(-12, 8, 14);
  const rimLight = new THREE.DirectionalLight(0x588cff, 0.88);
  rimLight.position.set(-14, 14, -18);
  const accentPoint = new THREE.PointLight(0xffe048, 2.9, 44, 1.35);
  scene.add(hemiLight, keyLight, keyLight.target, fillLight, rimLight, accentPoint);

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texLib = createTextureLibrary(maxAniso);
  const headGeo = createRobloxHeadGeometry();

  // All 6 exact Captain Instant sets
  const sets = buildAllSets(texLib);
  for (const k of Object.keys(sets)) {
    sets[k].group.visible = false;
    scene.add(sets[k].group);
  }

  // Exact Captain Instant character cast (100% shared & reproducible across EVERY episode!)
  const actors = {
    captain: createRobloxHeroRig(texLib, headGeo, {
      torsoTex: texLib.captainSuit,
      pitchBlackSuit: true,
      suitColor: 0x010102,
      trimTex: texLib.orangeArmor,
      trimColor: 0xee7c00,
      trimEmissive: 0x5c2400,
      trimEmissiveInt: 0.30,
      hairColor: 0xf40800,
      hairEmissive: 0x5c0000,
      hairEmissiveInt: 0.34,
      hairSpecular: 0xff3c18,
      hairStyle: 'spiky',
      emblem: 'orange_orb',
      hasGauntlets: true,
      capeColor: 0xffaa00,
      capeEmissive: 0x8a4200,
      capeEmissiveInt: 0.44
    }),
    volt: createRobloxHeroRig(texLib, headGeo, {
      suitColor: 0x101c42,
      pitchBlackSuit: false,
      trimColor: 0xffe400,
      trimEmissive: 0x996c00,
      trimEmissiveInt: 0.36,
      hairColor: 0x0088ff,
      hairEmissive: 0x0074ff,
      hairEmissiveInt: 0.94,
      hairSpecular: 0x66ccff,
      hairStyle: 'spiky',
      emblem: 'volt_stripes',
      hasGauntlets: true,
      capeColor: 0xffee18,
      capeEmissive: 0xffb800,
      capeEmissiveInt: 1.32
    }),
    emerald: createRobloxHeroRig(texLib, headGeo, {
      suitColor: 0x048e2c,
      trimColor: 0xf6f8fa,
      hairColor: 0xf6be38,
      hairEmissive: 0x422800,
      hairEmissiveInt: 0.18,
      hairSpecular: 0xffe896,
      hairStyle: 'long_blonde',
      emblem: 'emerald_ring',
      hasGauntlets: true,
      capeColor: 0xf8f8f2
    }),
    fan: createRobloxHeroRig(texLib, headGeo, {
      torsoTex: texLib.stripedShirt,
      suitColor: 0xffffff,
      trimColor: 0x101218,
      hairColor: 0xff7e0c,
      hairEmissive: 0x4e1c00,
      hairEmissiveInt: 0.20,
      hairSpecular: 0xffb85c,
      hairStyle: 'spiky',
      emblem: null,
      hasGauntlets: false,
      bareForearms: true,
      capeColor: null
    }),
    mech: createGiantMechRig(texLib, headGeo)
  };
  for (const k of Object.keys(actors)) {
    configureShadows(actors[k].root, true, true);
    actors[k].root.visible = false;
    scene.add(actors[k].root);
  }

  // Shared 108-citizen 3D Roblox crowd
  const crowd = createRobloxCrowd(108);
  crowd.group.visible = false;
  scene.add(crowd.group);

  // Reusable scene props (with grounded soft AO & shadow casting)
  const props = {
    gold_car: createGoldenCar(texLib),
    merch_table: createMerchTable(texLib),
    ash_pile: createAshPile(texLib),
    office_chair: createOfficeChair(texLib),
    energy_cube: createEnergyCube(texLib),
    shockwave: createShockwaveProp()
  };
  props.gold_car.position.set(-0.6, 0, -6.5);
  props.merch_table.position.set(0, 0, 0.35);
  props.ash_pile.position.set(-0.45, 0, 1.45);
  props.ash_pile.scale.setScalar(0.86);
  props.office_chair.position.set(1.95, 0, -0.35);
  props.office_chair.rotation.y = -0.85;
  props.energy_cube.position.set(0.42, 2.86, 1.05);
  props.shockwave.position.set(-0.6, 4.4, -1.6);
  for (const k of Object.keys(props)) {
    configureShadows(props[k], k !== 'shockwave', true);
    props[k].visible = false;
    scene.add(props[k]);
  }

  // Deterministic multi-layered 3D particle VFX pool
  const particles = createCinemaParticles(texLib, 48);
  particles.group.visible = false;
  scene.add(particles.group);

  // Internal 2D pixel buffers for fast Ref + Bloom + Traced Final + Diff x3
  const refBuf = document.createElement('canvas'); refBuf.width = RENDER_W; refBuf.height = RENDER_H;
  const refCtx = refBuf.getContext('2d', { willReadFrequently: true });
  const bloomBuf = document.createElement('canvas'); bloomBuf.width = 135; bloomBuf.height = 240;
  const bloomCtx = bloomBuf.getContext('2d', { willReadFrequently: true });
  const finBuf = document.createElement('canvas'); finBuf.width = RENDER_W; finBuf.height = RENDER_H;
  const finCtx = finBuf.getContext('2d', { willReadFrequently: true });
  const diffBuf = document.createElement('canvas'); diffBuf.width = RENDER_W; diffBuf.height = RENDER_H;
  const diffCtx = diffBuf.getContext('2d', { willReadFrequently: true });

  const refImg = refCtx.createImageData(RENDER_W, RENDER_H);
  const finImg = finCtx.createImageData(RENDER_W, RENDER_H);
  const diffImg = diffCtx.createImageData(RENDER_W, RENDER_H);

  engine = {
    isSoftwareGl,
    renderer,
    scene,
    camera,
    hemiLight,
    keyLight,
    fillLight,
    rimLight,
    accentPoint,
    sets,
    actors,
    crowd,
    props,
    particles,
    refBuf,
    refCtx,
    bloomBuf,
    bloomCtx,
    finBuf,
    finCtx,
    diffBuf,
    diffCtx,
    refImg,
    finImg,
    diffImg,
    cacheKey: '',
    finReadyKey: '',
    diffReadyKey: '',
    lastLiveMae: 0
  };
  return engine;
}

function renderRefToBuffer(compiledEp, frameIdx) {
  const e = ensureEngine();
  const key = compiledEp.id + ':' + frameIdx;
  if (e.cacheKey === key) return e;

  const shot = window.CIEpisodes.shotAtFrame(compiledEp, frameIdx);
  const cap = window.CIEpisodes.captionAtFrame(compiledEp, frameIdx);
  const Anim = window.CIAnim;
  const uRaw = shot.nframes > 1 ? (frameIdx - shot.f0) / (shot.nframes - 1) : 0;
  const cam = shot.cam || { pos: [0, 3.2, 7.6], target: [0, 2.7, 0], fov: 45 };

  // Deterministic hit-stop impact freeze-frame remapping (100% scrub-safe!)
  const freezeInfo = Anim
    ? Anim.applyImpactFreeze(uRaw, cam.freezeAt, cam.freezeDur)
    : { uEff: uRaw, frozen: false, impactPulse: 0 };
  const u = freezeInfo.uEff;
  const impactPulse = freezeInfo.impactPulse;
  const localT = u * ((shot.nframes - 1) / compiledEp.fps);

  // Toggle active set & apply set lighting
  const activeSetId = e.sets[shot.set] ? shot.set : 'plaza_dusk';
  for (const k of Object.keys(e.sets)) {
    e.sets[k].group.visible = (k === activeSetId);
  }
  const sCfg = e.sets[activeSetId];
  e.scene.fog = new THREE.FogExp2(sCfg.fogColor, sCfg.fogDensity);
  e.hemiLight.color.setHex(sCfg.hemi[0]);
  e.hemiLight.groundColor.setHex(sCfg.hemi[1]);
  e.hemiLight.intensity = sCfg.hemi[2];
  e.keyLight.color.setHex(sCfg.key[0]);
  e.keyLight.intensity = sCfg.key[1];
  e.keyLight.position.set(...sCfg.key[2]);
  if (sCfg.fill) {
    e.fillLight.color.setHex(sCfg.fill[0]);
    e.fillLight.intensity = sCfg.fill[1];
    e.fillLight.position.set(...sCfg.fill[2]);
  }
  e.rimLight.color.setHex(sCfg.rim[0]);
  e.rimLight.intensity = sCfg.rim[1];
  e.rimLight.position.set(...sCfg.rim[2]);
  e.accentPoint.color.setHex(sCfg.pt[0]);
  e.accentPoint.intensity = sCfg.pt[1];
  e.accentPoint.position.set(...sCfg.pt[2]);

  // Toggle & update 108-citizen 3D Roblox crowd (kept cleanly in front of camera!)
  e.crowd.group.visible = Boolean(shot.crowd);
  if (shot.crowd) {
    e.crowd.group.position.set(0, 0, activeSetId === 'plaza_dusk' ? -2.8 : 0);
    e.crowd.updateCrowd((shot.f0 / compiledEp.fps) + localT, shot.motion > 20 ? 0.8 : 0.25);
  }

  // Toggle & animate props with smooth easing
  const propList = shot.props || [];
  for (const k of Object.keys(e.props)) {
    e.props[k].visible = propList.includes(k);
  }
  const uEase = Anim ? Anim.easeInOutCubic(u) : u;
  if (e.props.gold_car.visible) {
    e.props.gold_car.position.z = -10.5 + uEase * 5.2;
  }
  if (e.props.energy_cube.visible) {
    // Angle glowing cyan top face (+Y) gently toward camera while hovering subtly
    e.props.energy_cube.children[0].rotation.set(0.56 + Math.sin(localT * 1.4) * 0.08, 0.42 + Math.sin(localT * 1.1) * 0.22, -0.18);
    e.accentPoint.color.setHex(0x00ffe4);
    e.accentPoint.intensity = 1.45;
    e.accentPoint.position.set(0.55, 2.85, 1.35);
    e.rimLight.color.setHex(0x00e8d8);
    e.rimLight.intensity = 0.68;
    e.rimLight.position.set(4.5, 4.5, -4.5);
  }
  if (e.props.shockwave.visible) {
    const swEase = Anim ? Anim.easeOutExpo(u) : u;
    const sc = 0.55 + swEase * 2.35 + impactPulse * 0.28;
    e.props.shockwave.scale.setScalar(sc);
    e.props.shockwave.rotation.z = localT * 3.8;
  }

  // Compute directional ground shadow vector opposite active keyLight XZ
  const klx = e.keyLight.position.x, klz = e.keyLight.position.z;
  const kLen = Math.hypot(klx, klz) || 1;
  const shDirX = -klx / kLen;
  const shDirZ = -klz / kLen;
  const shWorldAngle = Math.atan2(shDirX, shDirZ);

  // Position & animate actors with anticipation, easing, squash-stretch & directional cast shadows
  for (const k of Object.keys(e.actors)) e.actors[k].root.visible = false;
  let hasLaunchPose = false;
  let hasImpactPose = false;
  let launchOrigin = [0, 2.0, 0];

  for (const a of shot.actors || []) {
    const rig = e.actors[a.id];
    if (!rig) continue;
    rig.root.visible = true;
    const riseProgress = Anim ? Anim.easeOutExpo(Math.max(0, (u - 0.16) / 0.84)) : (u * u);
    const riseY = a.riseY ? riseProgress * a.riseY : 0;
    const actorY = a.pos[1] + riseY;
    const rotY = a.rotY || 0;
    rig.root.position.set(a.pos[0], actorY, a.pos[2]);
    rig.root.rotation.set(0, rotY, 0);
    rig.setFace(a.face || (a.id === 'emerald' ? 'smile_girl' : 'smile'));
    const poseName = a.pose || 'hero_hips';
    if (poseName === 'sky_launch') { hasLaunchPose = true; launchOrigin = [a.pos[0], actorY, a.pos[2]]; }
    if (poseName === 'punch_impact') hasImpactPose = true;
    applyActorPose(rig, poseName, localT + shot.i * 0.7, a.cape !== undefined ? a.cape : 1.0, u, impactPulse);

    // Keep contact AO & directional cast shadow grounded at y=0 and faded smoothly when flying/hovering
    const groundFade = Math.max(0, 1 - Math.max(0, actorY) / 7.0);
    if (rig.contactShadow) {
      rig.contactShadow.visible = groundFade > 0.04;
      rig.contactShadow.position.y = -actorY + 0.025;
      rig.contactShadow.material.opacity = 0.74 * groundFade;
    }
    if (rig.castShadowMesh) {
      rig.castShadowMesh.visible = groundFade > 0.04;
      const sc = rig.shadowScale || 1.0;
      const cosR = Math.cos(-rotY), sinR = Math.sin(-rotY);
      const localDirX = shDirX * cosR - shDirZ * sinR;
      const localDirZ = shDirX * sinR + shDirZ * cosR;
      const offsetDist = 1.45 * sc + Math.max(0, actorY) * 0.35;
      rig.castShadowMesh.position.set(localDirX * offsetDist, -actorY + 0.022, localDirZ * offsetDist);
      rig.castShadowMesh.rotation.set(-Math.PI / 2, 0, -(shWorldAngle - rotY));
      rig.castShadowMesh.material.opacity = 0.56 * groundFade;
    }
  }

  // Update deterministic 3D multi-layered particle VFX automatically per shot context
  let pMode = 'ambient';
  let pOrigin = [0, 1.5, 0];
  if (e.props.shockwave.visible) {
    pMode = 'shockwave';
    pOrigin = [e.props.shockwave.position.x, e.props.shockwave.position.y, e.props.shockwave.position.z];
  } else if (hasLaunchPose) {
    pMode = 'launch';
    pOrigin = launchOrigin;
  } else if (e.props.energy_cube.visible) {
    pMode = 'energy_cube';
    pOrigin = [e.props.energy_cube.position.x, e.props.energy_cube.position.y, e.props.energy_cube.position.z];
  } else if (e.props.ash_pile.visible) {
    pMode = 'ash_motes';
    pOrigin = [e.props.ash_pile.position.x, 0.5, e.props.ash_pile.position.z];
  } else if (activeSetId === 'rooftop_sunset') {
    pMode = 'sunset_embers';
    pOrigin = [0, 0.4, 0];
  } else if (activeSetId === 'league_stage' || activeSetId === 'avenue_crowd') {
    pMode = 'none';
  }
  e.particles.updateParticles(localT + shot.i * 1.1, u, pMode, pOrigin, impactPulse);

  // Dynamic cinematography camera evaluation (easing, orbital arcs, whip-pans, Dutch roll, FOV punch, trauma shake!)
  const camEval = Anim
    ? Anim.evaluateCameraRig(cam, uRaw, frameIdx, impactPulse)
    : {
        pos: [cam.pos[0] + (cam.panX || 0) * uRaw, cam.pos[1] + (cam.panY || 0) * uRaw, cam.pos[2] + (cam.pushZ || 0) * uRaw],
        target: cam.target,
        fov: cam.fov || 45,
        roll: 0,
        whipVelocity: 0
      };
  e.camera.fov = camEval.fov;
  e.camera.updateProjectionMatrix();
  e.camera.position.set(camEval.pos[0], camEval.pos[1], camEval.pos[2]);
  e.camera.lookAt(camEval.target[0], camEval.target[1], camEval.target[2]);
  if (Math.abs(camEval.roll) > 0.0005) {
    e.camera.rotateZ(camEval.roll);
  }

  // Render crisp 3D Reference frame
  e.renderer.render(e.scene, e.camera);

  // Blit WebGL -> 2D Reference buffer + PostFX (LUT Grade + 3-Tier Bloom) + Action Speed Lines + crisp white Caption
  e.refCtx.drawImage(e.renderer.domElement, 0, 0, RENDER_W, RENDER_H);
  applyRobloxPostFX(e, activeSetId);
  const autoSpeed = (cam.speedLines || 0) + camEval.whipVelocity * 0.85 + impactPulse * 0.65 + (hasLaunchPose ? 0.35 : 0) + (hasImpactPose ? 0.25 : 0);
  if (autoSpeed > 0.04 || impactPulse > 0.04) {
    drawSpeedLinesOverlay(e.refCtx, RENDER_W, RENDER_H, autoSpeed, frameIdx, impactPulse);
  }
  drawCaptainCaption(e.refCtx, RENDER_W, RENDER_H, cap.text);

  e.cacheKey = key;
  e.finReadyKey = '';
  e.diffReadyKey = '';
  return e;
}

function ensureFinalBuffer(e) {
  if (e.finReadyKey === e.cacheKey) return;
  const srcData = e.refCtx.getImageData(0, 0, RENDER_W, RENDER_H);
  e.refImg.data.set(srcData.data);
  posterizeToTracedFinal(e.refImg, e.finImg, RENDER_W, RENDER_H, 2, 10);
  e.finCtx.putImageData(e.finImg, 0, 0);
  e.finReadyKey = e.cacheKey;
}

function ensureDiffBuffer(e) {
  if (e.diffReadyKey === e.cacheKey) return;
  ensureFinalBuffer(e);
  e.lastLiveMae = computeDiffImageData(e.refImg, e.finImg, e.diffImg);
  e.diffCtx.putImageData(e.diffImg, 0, 0);
  e.diffReadyKey = e.cacheKey;
}

/* Public renderFrame(targetCanvas, compiledEp, frameIdx, mode) */
function renderFrame(targetCanvas, compiledEp, frameIdx, mode) {
  const e = renderRefToBuffer(compiledEp, frameIdx);
  const ctx = targetCanvas.getContext('2d');
  const w = targetCanvas.width;
  const h = targetCanvas.height;

  if (mode === 'ref') {
    ctx.drawImage(e.refBuf, 0, 0, w, h);
    return e.lastLiveMae;
  }
  if (mode === 'final') {
    ensureFinalBuffer(e);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(e.finBuf, 0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    return e.lastLiveMae;
  }
  if (mode === 'diff') {
    ensureDiffBuffer(e);
    ctx.drawImage(e.diffBuf, 0, 0, w, h);
    return e.lastLiveMae;
  }
  ctx.drawImage(e.refBuf, 0, 0, w, h);
  return e.lastLiveMae;
}

/* Extract crisp run-merged vector polygon plate JSON directly from the live 3D frame */
function buildPlateVectorJSON(compiledEp, frameIdx) {
  const e = renderRefToBuffer(compiledEp, frameIdx);
  ensureFinalBuffer(e);

  const gw = 36, gh = 64;
  const cellW = RENDER_W / gw;
  const cellH = RENDER_H / gh;
  const src = e.finImg.data;
  const byColor = new Map();

  for (let gy = 0; gy < gh; gy++) {
    const sy = Math.min(RENDER_H - 1, Math.floor((gy + 0.5) * cellH));
    let gx = 0;
    while (gx < gw) {
      const sx = Math.min(RENDER_W - 1, Math.floor((gx + 0.5) * cellW));
      const idx = (sy * RENDER_W + sx) * 4;
      const r = src[idx], g = src[idx + 1], b = src[idx + 2];
      const key = `${r},${g},${b}`;
      let endX = gx + 1;
      while (endX < gw) {
        const nsx = Math.min(RENDER_W - 1, Math.floor((endX + 0.5) * cellW));
        const nidx = (sy * RENDER_W + nsx) * 4;
        if (src[nidx] !== r || src[nidx + 1] !== g || src[nidx + 2] !== b) break;
        endX++;
      }
      if (!byColor.has(key)) byColor.set(key, { c: `rgb(${r},${g},${b})`, p: [] });
      const x0 = Math.round(gx * cellW), y0 = Math.round(gy * cellH);
      const x1 = Math.round(endX * cellW), y1 = Math.round((gy + 1) * cellH);
      byColor.get(key).p.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      gx = endX;
    }
  }

  return {
    w: RENDER_W,
    h: RENDER_H,
    episode: compiledEp.id,
    frame: frameIdx,
    layers: Array.from(byColor.values())
  };
}

/* Render a 3-panel REFERENCE | TRACED FINAL | DIFF x3 composite canvas (exact worst_00.jpg format!) */
function renderWorstComposite(targetCanvas, compiledEp, worstEntry) {
  const e = renderRefToBuffer(compiledEp, worstEntry.frame);
  ensureDiffBuffer(e);

  const W = 684, H = 428;
  targetCanvas.width = W;
  targetCanvas.height = H;
  const ctx = targetCanvas.getContext('2d');

  ctx.fillStyle = '#0d0e14';
  ctx.fillRect(0, 0, W, H);

  const pw = 216, ph = 384;
  const topY = 34;
  const xs = [12, 234, 456];
  const labels = ['REFERENCE', 'TRACED FINAL', `DIFF x3  MAE ${worstEntry.mae.toFixed(2)}`];
  const bufs = [e.refBuf, e.finBuf, e.diffBuf];

  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(labels[i], xs[i], 18);
    ctx.drawImage(bufs[i], xs[i], topY, pw, ph);
  }
  return targetCanvas;
}

window.CIWorld3D = {
  RENDER_W,
  RENDER_H,
  isSoftwareGl: () => ensureEngine().isSoftwareGl,
  renderFrame,
  buildPlateVectorJSON,
  renderWorstComposite
};

window.dispatchEvent(new CustomEvent('ci-world-3d-ready'));
