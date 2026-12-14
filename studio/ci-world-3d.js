import * as THREE from '/vendor/three/build/three.module.js';
import { RoomEnvironment } from '/vendor/three/examples/jsm/environments/RoomEnvironment.js';

/* ============================================================================
 * CAPTAIN INSTANT — 1:1 3D ROBLOX WORLD & CHARACTER ENGINE (Three.js)
 * Reproducible across every episode via declarative Episode Blueprints.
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

  /* 1. Steel-blue glass curtain skyscraper (exact shot_000 / shot_001 / shot_108) */
  lib.glassTower = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5a6e91');
    g.addColorStop(0.5, '#425374');
    g.addColorStop(1, '#2b3752');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const cols = 8, rows = 12;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = ((r * 7 + c * 13) % 5) * 6;
        ctx.fillStyle = `rgb(${64 + shade},${82 + shade},${112 + shade})`;
        ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
        // Subtle sky reflection sheen
        ctx.fillStyle = 'rgba(185,205,235,0.12)';
        ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, (rh - 6) * 0.35);
      }
    }
    ctx.strokeStyle = '#1f283c';
    ctx.lineWidth = 4;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h); ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(w, r * rh); ctx.stroke();
    }
  }, 2, 4, maxAniso);

  /* 2. Warm brownstone / stone office tower (shot_001, shot_015, shot_045, shot_095) */
  lib.brownstone = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7c655a';
    ctx.fillRect(0, 0, w, h);
    // Subtle stone courses
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 2);

    const cols = 6, rows = 8;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      // Floor cornice ledge
      ctx.fillStyle = '#5e4c44';
      ctx.fillRect(0, r * rh, w, 5);
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + 12, wy = r * rh + 12, ww = cw - 24, wh = rh - 20;
        const lit = ((r * 11 + c * 5) % 7) === 0;
        ctx.fillStyle = lit ? '#705838' : '#1b1414';
        ctx.fillRect(wx, wy, ww, wh);
        // Window frame & golden sill
        ctx.strokeStyle = '#40312c';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.fillStyle = '#b9935a';
        ctx.fillRect(wx - 2, wy + wh, ww + 4, 4);
      }
    }
  }, 2, 3, maxAniso);

  /* 3. Running-bond brick sidewalk pavers (shot_045, shot_095) */
  lib.brickPaver = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4a4a4e';
    ctx.fillRect(0, 0, w, h);
    const rows = 16, cols = 8;
    const rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 132 + ((r * 19 + c * 31) & 31);
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
        ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 6, 12, maxAniso);

  /* 4. Black asphalt road with crisp double yellow center lines (shot_003, shot_005) */
  lib.asphaltRoad = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#121318';
    ctx.fillRect(0, 0, w, h);
    // Asphalt speckle
    for (let i = 0; i < 2400; i++) {
      const x = (i * 97) % w, y = (i * 53 + (i >> 3) * 17) % h;
      const v = 22 + (i % 16);
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Crisp double yellow lines down the middle
    ctx.fillStyle = '#f2c200';
    ctx.fillRect(w * 0.468, 0, w * 0.022, h);
    ctx.fillRect(w * 0.510, 0, w * 0.022, h);
  }, 1, 8, maxAniso);

  /* 5. White zebra crosswalk stripes (shot_015) */
  lib.crosswalk = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#121318';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2f2f5';
    const stripes = 8;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillRect(i * sw + sw * 0.22, 18, sw * 0.56, h - 36);
    }
  }, 1, 1, maxAniso);

  /* 6. Exact LEAGUE OF GREATNESS stage banner (shot_065) */
  lib.leagueBanner = makeCanvasTex(512, 768, (ctx, w, h) => {
    ctx.fillStyle = '#08090c';
    ctx.fillRect(0, 0, w, h);

    // Subtle fabric fold shading
    const fg = ctx.createLinearGradient(0, 0, w, 0);
    fg.addColorStop(0, 'rgba(255,255,255,0.04)');
    fg.addColorStop(0.5, 'rgba(0,0,0,0)');
    fg.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, w, h);

    // Golden globe & laurel crest
    const cx = w / 2, cy = 220, R = 104;
    ctx.strokeStyle = '#f6b800';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.66, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.34, 0, Math.PI * 2); ctx.stroke();
    // Radial spokes
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * R * 0.34, cy + Math.sin(ang) * R * 0.34);
      ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
      ctx.stroke();
    }
    // Solid gold center with black 'I'
    ctx.fillStyle = '#f6b800';
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#08090c';
    ctx.fillRect(cx - 7, cy - 22, 14, 44);

    // Laurel leaves left & right
    ctx.fillStyle = '#f6b800';
    for (let side of [-1, 1]) {
      for (let k = 0; k < 10; k++) {
        const ang = Math.PI * 0.55 - k * 0.22;
        const lx = cx + side * Math.cos(ang) * (R + 30);
        const ly = cy + Math.sin(ang) * (R + 30);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (-ang + 0.6));
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // Top gold star
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? 18 : 7;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const sx = cx + Math.cos(a) * r, sy = cy - R - 26 + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath(); ctx.fill();

    // Bold italic gold typography: LEAGUE OF / GREATNESS
    ctx.save();
    ctx.transform(1, 0, -0.14, 1, 65, 0);
    ctx.fillStyle = '#f6be00';
    ctx.textAlign = 'center';
    ctx.font = '900 84px Impact, "Arial Black", sans-serif';
    ctx.fillText('LEAGUE OF', cx - 10, 488);
    ctx.font = '900 94px Impact, "Arial Black", sans-serif';
    ctx.fillText('GREATNESS', cx - 10, 594);
    ctx.restore();
  }, 1, 1, maxAniso);

  /* 7. Tall vertical gold street banner (shot_001 flanking towers) */
  lib.streetBanner = makeCanvasTex(256, 768, (ctx, w, h) => {
    ctx.fillStyle = '#d99e00';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(w / 2, 230, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w / 2, 230, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#141414';
    ctx.fillRect(w / 2 - 6, 206, 12, 48);
    ctx.font = '900 36px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEAGUE OF', w / 2, 450);
    ctx.fillText('GREATNESS', w / 2, 500);
  }, 1, 1, maxAniso);

  /* 8. Glowing golden-orange chest orb emblem (shot_040 / shot_055) */
  lib.chestEmblem = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.45, h * 0.42, 12, w * 0.5, h * 0.5, w * 0.5);
    g.addColorStop(0, '#fff38a');
    g.addColorStop(0.35, '#ffaa00');
    g.addColorStop(0.82, '#e07200');
    g.addColorStop(1, '#9c4300');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Subtle swirling energy bands (just like shot_040)
    ctx.strokeStyle = 'rgba(255,245,170,0.45)';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(20, 110); ctx.bezierCurveTo(95, 75, 165, 155, 240, 120); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, 175); ctx.bezierCurveTo(105, 140, 155, 200, 240, 175); ctx.stroke();
  }, 1, 1, maxAniso);

  /* 9. Orange Captain Instant merch briefcase (shot_020) */
  lib.briefcase = makeCanvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#ff8c00';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b85400';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#d91e18';
    ctx.fillRect(22, 34, w - 44, h - 68);
    ctx.fillStyle = '#ffd500';
    ctx.beginPath(); ctx.arc(w / 2, 82, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = '900 34px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', w / 2, 95);
    ctx.fillStyle = '#ffd500';
    ctx.font = '900 20px Arial Black, sans-serif';
    ctx.fillText('CAPTAIN INSTANT', w / 2, 138);
  }, 1, 1, maxAniso);

  /* 10. Striped fan shirt texture (shot_020) */
  lib.stripedShirt = makeCanvasTex(256, 256, (ctx, w, h) => {
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = ((y / 22) % 2 === 0) ? '#f2f2f5' : '#121318';
      ctx.fillRect(0, y, w, 22);
    }
  }, 1, 1, maxAniso);

  /* 11. Sky dome textures for Dusk, Golden Hour, Sunset */
  lib.skyDusk = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#1e244c');
    g.addColorStop(0.38, '#2d3566');
    g.addColorStop(0.56, '#7a83a6');
    g.addColorStop(0.66, '#a9aec4');
    g.addColorStop(1.0, '#1e2236');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Hazy distant skyscraper silhouettes on horizon (shot_000 / shot_001)
    ctx.fillStyle = 'rgba(130,138,170,0.45)';
    for (let x = 0; x < w; x += 28) {
      const bh = 30 + ((x * 37) % 68);
      ctx.fillRect(x, h * 0.62 - bh, 22, bh + 40);
    }
  }, 1, 1, maxAniso);

  lib.skyGolden = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#6a7fa2');
    g.addColorStop(0.42, '#c8a99e');
    g.addColorStop(0.60, '#f3c193');
    g.addColorStop(0.75, '#694e46');
    g.addColorStop(1.0, '#201818');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, maxAniso);

  lib.skySunset = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#2a2238');
    g.addColorStop(0.30, '#5c3044');
    g.addColorStop(0.50, '#c8343a');
    g.addColorStop(0.62, '#ff682e');
    g.addColorStop(0.72, '#3a1a22');
    g.addColorStop(1.0, '#120a10');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Soft glowing sunset cloud puffs (exact shot_075)
    for (let i = 0; i < 24; i++) {
      const cx = (i * 89) % w;
      const cy = h * 0.25 + ((i * 53) % (h * 0.30));
      const rx = 55 + (i % 4) * 28;
      const ry = 18 + (i % 3) * 10;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      cg.addColorStop(0, i % 2 === 0 ? 'rgba(255,148,112,0.52)' : 'rgba(235,66,95,0.46)');
      cg.addColorStop(1, 'rgba(60,30,50,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  }, 1, 1, maxAniso);

  /* 12. Exact Roblox 2D Face Decals (matched directly to shot_000, shot_030, shot_040, shot_045, shot_055) */
  lib.faces = {};
  const exprs = ['angry_teeth', 'smirk', 'frown', 'smile', 'shocked', 'serious'];
  for (const expr of exprs) {
    lib.faces[expr] = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const eyeL = 94, eyeR = 162, eyeY = 112;

      if (expr === 'angry_teeth') {
        // Subtle fierce red glow around brows (shot_000)
        const rg = ctx.createRadialGradient(128, 108, 10, 128, 108, 72);
        rg.addColorStop(0, 'rgba(255,60,40,0.38)');
        rg.addColorStop(1, 'rgba(255,60,40,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#141214';
        ctx.beginPath(); ctx.ellipse(eyeL, eyeY + 6, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeR, eyeY + 6, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
        // Steep angry brows
        ctx.strokeStyle = '#141214'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(74, 80); ctx.lineTo(112, 98); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(182, 80); ctx.lineTo(144, 98); ctx.stroke();
        // Gritted white teeth box (shot_000 & shot_030)
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#141214'; ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(82, 146, 92, 34, 8);
        ctx.fill(); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(85, 163); ctx.lineTo(171, 163); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(112, 148); ctx.lineTo(112, 178); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(144, 148); ctx.lineTo(144, 178); ctx.stroke();
      } else if (expr === 'smirk') {
        // Exact shot_040 iconic cocked-brow smirk!
        ctx.fillStyle = '#1c1512';
        ctx.beginPath(); ctx.ellipse(eyeL, eyeY + 4, 10, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeR, eyeY - 2, 11, 17, 0, 0, Math.PI * 2); ctx.fill();
        // Left brow lowered slightly for confident squint
        ctx.strokeStyle = '#1c1512'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(78, 86); ctx.lineTo(110, 94); ctx.stroke();
        // Confident wide curved smile
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(84, 152);
        ctx.quadraticCurveTo(128, 190, 174, 148);
        ctx.stroke();
      } else if (expr === 'smile') {
        ctx.fillStyle = '#141214';
        ctx.beginPath(); ctx.ellipse(eyeL, eyeY, 9, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeR, eyeY, 9, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#141214'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(92, 146);
        ctx.quadraticCurveTo(128, 182, 164, 146);
        ctx.stroke();
      } else if (expr === 'frown') {
        ctx.fillStyle = '#141214';
        ctx.beginPath(); ctx.ellipse(eyeL, eyeY + 4, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeR, eyeY + 4, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#141214'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(78, 86); ctx.lineTo(108, 92); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(178, 86); ctx.lineTo(148, 92); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(96, 168);
        ctx.quadraticCurveTo(128, 146, 160, 168);
        ctx.stroke();
      } else if (expr === 'shocked') {
        ctx.fillStyle = '#141214';
        ctx.beginPath(); ctx.ellipse(eyeL, eyeY, 10, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeR, eyeY, 10, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#141214'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(78, 74); ctx.quadraticCurveTo(94, 62, 110, 74); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(146, 74); ctx.quadraticCurveTo(162, 62, 178, 74); ctx.stroke();
        ctx.fillStyle = '#141214';
        ctx.beginPath(); ctx.ellipse(128, 162, 20, 24, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // serious (shot_055 / shot_080)
        ctx.fillStyle = '#141214';
        ctx.beginPath(); ctx.ellipse(eyeL, eyeY + 2, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeR, eyeY + 2, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#141214'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(80, 86); ctx.lineTo(108, 90); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(176, 86); ctx.lineTo(148, 90); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(102, 158); ctx.lineTo(154, 155); ctx.stroke();
      }
    }, 1, 1, maxAniso);
  }

  /* 13. Soft radial contact shadow */
  lib.contactShadow = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.65)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  return lib;
}

/* ============================================================================
 * COMPOSITE 3D ROBLOX R6 CHARACTER RIGS (10-14 Parts, Grounded at y = 0)
 * ============================================================================ */
function createRobloxHeadGeometry() {
  // Authentic Roblox R6 rounded cylinder head via LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.58, 0.08),
    new THREE.Vector2(0.61, 0.22),
    new THREE.Vector2(0.61, 0.96),
    new THREE.Vector2(0.58, 1.10),
    new THREE.Vector2(0.46, 1.18),
    new THREE.Vector2(0.0, 1.18)
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function buildSpikyRobloxHair(colorHex, emissiveHex, emissiveInt, style) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex || 0x000000,
    emissiveIntensity: emissiveInt || 0,
    roughness: 0.28,
    metalness: 0.08
  });

  if (style === 'long_blonde') {
    // Emerald Star long blonde Roblox hair (shot_045)
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.36, 1.30), mat);
    crown.position.set(0, 1.15, -0.04);
    group.add(crown);

    const sideGeo = new THREE.BoxGeometry(0.30, 1.44, 0.86);
    const leftSide = new THREE.Mesh(sideGeo, mat);
    leftSide.position.set(-0.64, 0.44, -0.10);
    leftSide.rotation.z = 0.14;
    const rightSide = new THREE.Mesh(sideGeo, mat);
    rightSide.position.set(0.64, 0.44, -0.10);
    rightSide.rotation.z = -0.14;
    group.add(leftSide, rightSide);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.56, 0.36), mat);
    back.position.set(0, 0.36, -0.58);
    group.add(back);

    // Front swept bangs parting cleanly above brow
    const bangL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 5), mat);
    bangL.position.set(-0.38, 1.06, 0.52);
    bangL.rotation.set(0.18, 0, -2.55);
    const bangR = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 5), mat);
    bangR.position.set(0.38, 1.06, 0.52);
    bangR.rotation.set(0.18, 0, 2.55);
    group.add(bangL, bangR);
    return group;
  }

  // Classic spiky swept Roblox hero hair sitting cleanly on crown above brows (exact shot_000 & shot_040!)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), mat);
  cap.position.set(0, 0.96, -0.05);
  cap.scale.set(1.04, 0.68, 1.06);
  group.add(cap);

  // Back nape wrap
  const backHair = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.92, 0.34), mat);
  backHair.position.set(0, 0.66, -0.54);
  group.add(backHair);

  // Sideburns framed behind cheeks
  const sbGeo = new THREE.BoxGeometry(0.16, 0.58, 0.38);
  const sbL = new THREE.Mesh(sbGeo, mat); sbL.position.set(-0.62, 0.72, -0.16);
  const sbR = new THREE.Mesh(sbGeo, mat); sbR.position.set(0.62, 0.72, -0.16);
  group.add(sbL, sbR);

  // 7 Swept sculpted hair spikes across crown
  const spikes = [
    { pos: [-0.36, 1.24, 0.28], rot: [0.36, 0.1, 0.42], s: [0.34, 0.76, 0.32] },
    { pos: [-0.08, 1.34, 0.24], rot: [0.28, 0.0, 0.14], s: [0.38, 0.90, 0.36] },
    { pos: [0.22, 1.38, 0.18],  rot: [0.24, -0.1, -0.26], s: [0.40, 0.96, 0.36] },
    { pos: [0.46, 1.24, 0.12],  rot: [0.26, -0.2, -0.55], s: [0.34, 0.78, 0.32] },
    { pos: [-0.26, 1.28, -0.10], rot: [-0.28, 0.0, 0.28], s: [0.36, 0.84, 0.34] },
    { pos: [0.16, 1.30, -0.16],  rot: [-0.32, 0.0, -0.34], s: [0.38, 0.86, 0.34] },
    { pos: [0.48, 1.08, -0.26],  rot: [-0.38, 0.0, -0.64], s: [0.30, 0.68, 0.30] }
  ];
  const spikeGeo = new THREE.ConeGeometry(0.55, 1.0, 5);
  for (const sp of spikes) {
    const m = new THREE.Mesh(spikeGeo, mat);
    m.position.set(...sp.pos);
    m.rotation.set(...sp.rot);
    m.scale.set(...sp.s);
    group.add(m);
  }
  return group;
}

function buildCurvedCape(colorHex, emissiveHex, emissiveInt) {
  const geo = new THREE.PlaneGeometry(1.94, 2.75, 4, 7);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // +1.375 at top, -1.375 at bottom
    const t = (1.375 - y) / 2.75; // 0 at shoulders -> 1 at hem
    // Flare wider toward hem & sweep backward naturally
    pos.setX(i, x * (0.94 + t * 0.24));
    pos.setZ(i, -t * 0.65 - t * t * 0.35 + Math.cos(x * 1.8) * 0.06 * t);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex || 0x000000,
    emissiveIntensity: emissiveInt || 0,
    roughness: 0.45,
    metalness: 0.08,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -1.36, -0.05);
  const pivot = new THREE.Group();
  pivot.position.set(0, 3.92, -0.52);
  pivot.add(mesh);
  return { pivot, mesh, baseGeoPos: Float32Array.from(pos.array) };
}

function createRobloxHeroRig(texLib, headGeo, cfg) {
  const root = new THREE.Group();

  // Contact shadow disc grounded at y = 0.02
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 20),
    new THREE.MeshBasicMaterial({ map: texLib.contactShadow, transparent: true, opacity: 0.55, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  const suitMat = cfg.torsoTex
    ? new THREE.MeshStandardMaterial({ map: cfg.torsoTex, color: 0xffffff, roughness: 0.62, metalness: 0.05 })
    : new THREE.MeshStandardMaterial({ color: cfg.suitColor, roughness: 0.55, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: cfg.trimColor,
    emissive: cfg.trimEmissive || 0x000000,
    emissiveIntensity: cfg.trimEmissiveInt || 0,
    roughness: 0.30,
    metalness: 0.25
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor || 0xf5c49e, roughness: 0.48, metalness: 0.02 });
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x241608, roughness: 0.7, metalness: 0.1 });

  /* --- LEGS (y = 0..2.0, hip-pivoted at y = 2.0) --- */
  function makeLeg(sideX) {
    const hip = new THREE.Group();
    hip.position.set(sideX * 0.50, 2.0, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.15, 0.96), suitMat);
    upper.position.y = -0.575;
    hip.add(upper);
    // Boot cuff + segmented armor boot (exact shot_000 orange-gold boots)
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.85, 0.99), trimMat);
    boot.position.y = -1.575;
    hip.add(boot);
    // Subtle dark armor seam ring on boot
    const seam = new THREE.Mesh(new THREE.BoxGeometry(1.01, 0.04, 1.01), seamMat);
    seam.position.y = -1.42;
    hip.add(seam);
    return hip;
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  body.add(legL, legR);

  /* --- TORSO (y = 2.0..4.0) --- */
  const torso = new THREE.Group();
  torso.position.set(0, 2.0, 0);
  const torsoBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 1.02), suitMat);
  torsoBox.position.y = 1.0;
  torso.add(torsoBox);

  // Glowing chest emblem disc (exact shot_040 / shot_055 / shot_045!)
  if (cfg.emblem === 'orange_orb') {
    const orb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.10, 24),
      new THREE.MeshStandardMaterial({
        map: texLib.chestEmblem,
        color: 0xffffff,
        emissive: 0xff8800,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.35
      })
    );
    orb.rotation.x = Math.PI / 2;
    orb.position.set(0, 1.12, 0.49);
    torso.add(orb);
  } else if (cfg.emblem === 'emerald_ring') {
    // Emerald Star white chest emblem & stripe (shot_045)
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4, metalness: 0.05 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 24), whiteMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.18, 0.49);
    torso.add(ring);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.11), suitMat);
    bar.position.set(0, 1.18, 0.50);
    torso.add(bar);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 1.05), whiteMat);
    belt.position.set(0, 0.16, 0);
    torso.add(belt);
  } else if (cfg.emblem === 'volt_stripes') {
    // Volt navy-and-gold chest trim (shot_015)
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd000, emissive: 0xdd9900, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.6 });
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.98, 1.05), goldMat);
    stripeL.position.set(-0.56, 1.0, 0);
    const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.98, 1.05), goldMat);
    stripeR.position.set(0.56, 1.0, 0);
    torso.add(stripeL, stripeR);
  }

  // Collar / shoulder gold trim (subtle highlight on Captain Instant)
  if (cfg.hasCollar) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.06), trimMat);
    collar.position.set(0, 1.98, -0.02);
    torso.add(collar);
  }

  /* --- ARMS (shoulder-pivoted at x = ±1.50, y = 1.85 inside torso) --- */
  function makeArm(sideX) {
    const sh = new THREE.Group();
    sh.position.set(sideX * 1.50, 1.86, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.05, 0.96), suitMat);
    upper.position.y = -0.38;
    sh.add(upper);

    if (cfg.hasGauntlets) {
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(1.01, 0.72, 1.01), trimMat);
      cuff.position.y = -1.24;
      sh.add(cuff);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.92), skinMat);
      hand.position.y = -1.72;
      sh.add(hand);
    } else {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.95, 0.96), cfg.bareForearms ? skinMat : trimMat);
      lower.position.y = -1.36;
      sh.add(lower);
    }
    return sh;
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);
  torso.add(armL, armR);

  /* --- HEAD (neck-pivoted at y = 2.02 inside torso) --- */
  const neck = new THREE.Group();
  neck.position.set(0, 2.02, 0);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  neck.add(headMesh);

  // Curved face decal plane flush to front of cylinder head
  const faceMat = new THREE.MeshBasicMaterial({
    map: texLib.faces.smile,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const faceGeo = new THREE.CylinderGeometry(0.625, 0.625, 0.96, 16, 1, true, -0.72, 1.44);
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.y = 0.58;
  neck.add(faceMesh);

  // Sculpted 3D Roblox Hair
  const hair = buildSpikyRobloxHair(cfg.hairColor, cfg.hairEmissive, cfg.hairEmissiveInt, cfg.hairStyle);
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
    setFace(expr) {
      faceMat.map = texLib.faces[expr] || texLib.faces.smile;
      faceMat.needsUpdate = true;
    }
  };
}

/* Giant Red Mech Suit Villain (exact shot_030: towering crimson armor + snarling giant head) */
function createGiantMechRig(texLib, headGeo) {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 24),
    new THREE.MeshBasicMaterial({ map: texLib.contactShadow, transparent: true, opacity: 0.6, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  const redArmor = new THREE.MeshStandardMaterial({ color: 0xa80c0c, roughness: 0.34, metalness: 0.42 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x261214, roughness: 0.45, metalness: 0.58 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4bf98, roughness: 0.46, metalness: 0.02 });

  // Massive mech legs
  const legL = new THREE.Group(); legL.position.set(-1.55, 3.2, 0);
  const legR = new THREE.Group(); legR.position.set(1.55, 3.2, 0);
  for (const lg of [legL, legR]) {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.2, 2.0), redArmor);
    thigh.position.y = -1.6;
    const knee = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.2), darkMetal);
    knee.position.y = -1.5;
    lg.add(thigh, knee);
  }
  body.add(legL, legR);

  // Towering crimson armored torso (shot_030)
  const torso = new THREE.Group();
  torso.position.set(0, 3.2, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.4, 3.2), redArmor);
  chest.position.y = 2.2;
  torso.add(chest);

  // Raised armored collar framing the giant head
  const collarBack = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 1.2), redArmor);
  collarBack.position.set(0, 4.8, -1.0);
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 2.8), redArmor);
  collarL.position.set(-2.2, 4.6, 0);
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 2.8), redArmor);
  collarR.position.set(2.2, 4.6, 0);
  torso.add(collarBack, collarL, collarR);

  // Front angled armor chest vents
  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(2.6 - i * 0.4, 0.28, 0.28), darkMetal);
    vent.position.set(0, 1.2 + i * 0.65, 1.64);
    torso.add(vent);
  }

  // Huge shoulder pauldrons & arms
  function makeMechArm(sideX) {
    const sh = new THREE.Group();
    sh.position.set(sideX * 3.45, 3.6, 0);
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.8, 2.4), redArmor);
    pauldron.position.y = 0.2;
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.6, 1.85), redArmor);
    forearm.position.y = -2.0;
    const fist = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.9), darkMetal);
    fist.position.y = -3.9;
    sh.add(pauldron, forearm, fist);
    return sh;
  }
  const armL = makeMechArm(-1);
  const armR = makeMechArm(1);
  torso.add(armL, armR);

  // Giant snarling dark-brown-haired Roblox head sticking out of mech collar (exact shot_030!)
  const neck = new THREE.Group();
  neck.position.set(0, 4.15, 0.25);
  neck.scale.setScalar(2.15);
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
    new THREE.CylinderGeometry(0.625, 0.625, 0.96, 16, 1, true, -0.72, 1.44),
    faceMat
  );
  faceMesh.position.y = 0.58;
  neck.add(faceMesh);
  const hair = buildSpikyRobloxHair(0x2e160c, 0x000000, 0, 'spiky');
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
    isMech: true,
    setFace(expr) {
      faceMat.map = texLib.faces[expr] || texLib.faces.angry_teeth;
      faceMat.needsUpdate = true;
    }
  };
}

/* ============================================================================
 * 72-CITIZEN INSTANCED 3D ROBLOX CROWD (shot_001, shot_003, shot_095, shot_108)
 * ============================================================================ */
function createRobloxCrowd(count = 72) {
  const group = new THREE.Group();
  const torsoGeo = new THREE.BoxGeometry(1.75, 1.85, 0.92);
  const headGeo = new THREE.CylinderGeometry(0.54, 0.54, 1.02, 10);
  const hairGeo = new THREE.BoxGeometry(1.16, 0.52, 1.14);
  const armGeo = new THREE.BoxGeometry(0.75, 1.65, 0.78);

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.04 });

  const torsos = new THREE.InstancedMesh(torsoGeo, mat, count);
  const heads = new THREE.InstancedMesh(headGeo, mat, count);
  const hairs = new THREE.InstancedMesh(hairGeo, mat, count);
  const armsL = new THREE.InstancedMesh(armGeo, mat, count);
  const armsR = new THREE.InstancedMesh(armGeo, mat, count);

  const shirtColors = [0x1c2233, 0xe8e8ee, 0x991b1b, 0x2a5496, 0x2f343d, 0xb83227, 0xd4a017, 0x3b4d3b, 0x5c3a21, 0x6b21a8];
  const skinColors = [0xf5c49e, 0xe8ad82, 0xc98a5b, 0x8d5524, 0xf8d4b4];
  const hairColors = [0x1a1412, 0x6b3b1e, 0xd9a226, 0xb91c1c, 0xd4d8e2, 0x362216, 0xe05d19];

  const meta = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const cols = 9;
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const jx = (Math.sin(i * 19.3) * 0.42);
    const jz = (Math.cos(i * 11.7) * 0.45);
    const x = (c - (cols - 1) / 2) * 2.15 + jx;
    const z = -6.5 + r * 2.15 + jz;
    const sc = 0.90 + ((i * 7) % 5) * 0.045;
    const rotY = Math.PI + (Math.sin(i * 3.1) * 0.35);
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
      const hop = Math.abs(Math.sin(timeSec * 3.8 + p.phase)) * (0.14 + cheerBoost * 0.25);
      const yBase = 1.6 * p.sc + hop;

      dummy.position.set(p.x, yBase + 0.92 * p.sc, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.sc);
      dummy.updateMatrix();
      torsos.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, yBase + 2.38 * p.sc, p.z);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, yBase + 2.86 * p.sc, p.z);
      dummy.updateMatrix();
      hairs.setMatrixAt(i, dummy.matrix);

      const armLift = (i % 3 === 0 || cheerBoost > 0.3) ? (2.3 + Math.sin(timeSec * 6 + p.phase) * 0.3) : 0.15;
      const cosY = Math.cos(p.rotY), sinY = Math.sin(p.rotY);

      dummy.position.set(p.x - cosY * 1.25 * p.sc, yBase + (armLift > 1 ? 1.8 : 0.95) * p.sc, p.z + sinY * 1.25 * p.sc);
      dummy.rotation.set(armLift, p.rotY, 0.15);
      dummy.updateMatrix();
      armsL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + cosY * 1.25 * p.sc, yBase + (armLift > 1 ? 1.8 : 0.95) * p.sc, p.z - sinY * 1.25 * p.sc);
      dummy.rotation.set(armLift, p.rotY, -0.15);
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
 * COMPOSITE 3D CITY PROPS (Streetlamps, Trees, Bollards, Cars, Merch Table)
 * ============================================================================ */
function createStreetlamp(glowMat, poolTex) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.42, metalness: 0.72 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.85, 8), iron);
  base.position.y = 0.425;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), iron);
  pole.position.y = 3.5;
  const lanternFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.16, 6), iron);
  lanternFrame.position.y = 6.2;
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.22, 0.76, 6), glowMat);
  lanternGlass.position.y = 6.62;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.32, 6), iron);
  cap.position.y = 7.15;
  g.add(base, pole, lanternFrame, lanternGlass, cap);

  // Warm yellow light pool projected onto sidewalk beneath streetlamp (exact shot_000 & shot_045!)
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(3.8, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      alphaMap: poolTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.04;
  g.add(pool);
  return g;
}

function createRobloxTree() {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.88, metalness: 0.0 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x1e3b1c, roughness: 0.78, metalness: 0.0 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x2c5224, roughness: 0.74, metalness: 0.0 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.42, 3.2, 7), bark);
  trunk.position.y = 1.6;
  g.add(trunk);

  const puffs = [
    [0, 4.4, 0, 1.95, leafDark],
    [-1.1, 3.7, 0.5, 1.45, leafMid],
    [1.15, 3.9, -0.4, 1.50, leafDark],
    [0.2, 5.4, 0.2, 1.35, leafMid],
    [-0.5, 4.2, -1.0, 1.40, leafDark]
  ];
  for (const [x, y, z, r, m] of puffs) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
    s.position.set(x, y, z);
    g.add(s);
  }
  return g;
}

function createBollard() {
  const g = new THREE.Group();
  const blk = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.45, metalness: 0.5 });
  const yel = new THREE.MeshStandardMaterial({ color: 0xf4be00, emissive: 0x443200, roughness: 0.35, metalness: 0.2 });
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 1.15, 10), blk); p1.position.y = 0.575;
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.22, 10), yel); b1.position.y = 0.28;
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.22, 10), yel); b2.position.y = 0.85;
  g.add(p1, b1, b2);
  return g;
}

function createGoldenCar() {
  // Glowing golden SUV from shot_015!
  const g = new THREE.Group();
  const goldGlow = new THREE.MeshStandardMaterial({
    color: 0xffdf00,
    emissive: 0xffb800,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.65
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.8, metalness: 0.1 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 6.4), goldGlow);
  hull.position.y = 1.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.15, 3.4), goldGlow);
  cabin.position.set(0, 2.25, -0.3);
  g.add(hull, cabin);

  const wGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.45, 12);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.65, 2.0], [1.65, 2.0], [-1.65, -2.0], [1.65, -2.0]]) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.55, wz);
    g.add(w);
  }
  return g;
}

function createMerchTable(texLib) {
  // Exact shot_020 folding grey table stacked with bright orange Captain Instant briefcases!
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: 0xb6b8c0, roughness: 0.55, metalness: 0.12 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x525660, roughness: 0.4, metalness: 0.6 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 2.0), topMat);
  top.position.y = 2.05;
  g.add(top);
  for (const [lx, lz] of [[-2.4, -0.75], [2.4, -0.75], [-2.4, 0.75], [2.4, 0.75]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.05, 8), legMat);
    leg.position.set(lx, 1.025, lz);
    g.add(leg);
  }
  const caseMat = new THREE.MeshStandardMaterial({ map: texLib.briefcase, color: 0xffffff, roughness: 0.35, metalness: 0.15 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xdd6b00, roughness: 0.4 });
  const positions = [[-2.0, 2.55, 0.35], [-1.05, 2.55, 0.35], [-1.5, 2.55, -0.35], [1.25, 2.55, 0.3], [2.15, 2.55, 0.25]];
  for (const [bx, by, bz] of positions) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.82, 0.42), caseMat);
    box.position.set(bx, by, bz);
    const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), handleMat);
    hnd.position.set(bx, by + 0.46, bz);
    g.add(box, hnd);
  }
  return g;
}

function createAshPile() {
  // Exact shot_005 / shot_055 conical grey ash mound!
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a8376, roughness: 0.95, metalness: 0.0 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.15, 18), mat);
  cone.position.y = 0.56;
  return cone;
}

function createOfficeChair() {
  // Exact shot_055 blocky Roblox grey swivel chair!
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x9ea2ad, roughness: 0.65, metalness: 0.1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.45, metalness: 0.5 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), darkMat); stem.position.y = 0.7;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.26, 1.6), seatMat); seat.position.y = 1.4;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.85, 0.24), seatMat); back.position.set(0, 2.35, -0.7);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 1.2), darkMat); armL.position.set(-0.82, 1.8, -0.05);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 1.2), darkMat); armR.position.set(0.82, 1.8, -0.05);
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.22), darkMat); base1.position.y = 0.18;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.5), darkMat); base2.position.y = 0.18;
  g.add(stem, seat, back, armL, armR, base1, base2);
  return g;
}

function createEnergyCube() {
  // Glowing cyan-white energy cube held in shot_080!
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe6ffff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.45,
    roughness: 0.12,
    metalness: 0.1
  });
  return new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), mat);
}

function createShockwaveProp() {
  const g = new THREE.Group();
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.18, 12, 36),
    new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.75, depthWrite: false })
  );
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(4.0, 0.12, 12, 36),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.62, depthWrite: false })
  );
  const core = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 1.65, 24),
    new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
  );
  g.add(ring1, ring2, core);
  return g;
}

/* ============================================================================
 * THE 6 EXACT CAPTAIN INSTANT 3D SETS
 * ============================================================================ */
function buildAllSets(texLib) {
  const sets = {};
  const lampGlow = new THREE.MeshStandardMaterial({ color: 0xffffcc, emissive: 0xffe44d, emissiveIntensity: 2.2, roughness: 0.2 });

  // Soft radial light pool alpha texture
  const poolTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#888888');
    g.addColorStop(1, '#000000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, 1);

  const glassMat = new THREE.MeshStandardMaterial({ map: texLib.glassTower, color: 0xffffff, roughness: 0.28, metalness: 0.35 });
  const paleGlassMat = new THREE.MeshStandardMaterial({ map: texLib.glassTower, color: 0xc2cde0, roughness: 0.35, metalness: 0.25 });
  const brickWallMat = new THREE.MeshStandardMaterial({ map: texLib.brownstone, color: 0xffffff, roughness: 0.72, metalness: 0.04 });
  const paverMat = new THREE.MeshStandardMaterial({ map: texLib.brickPaver, color: 0xffffff, roughness: 0.78, metalness: 0.05 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: texLib.asphaltRoad, color: 0xffffff, roughness: 0.88, metalness: 0.02 });

  /* ---------- SET 1: plaza_dusk (exact shot_000, shot_001, shot_020, shot_108) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyDusk, side: THREE.BackSide }));
    g.add(sky);

    // Asphalt avenue + flanking brick sidewalks
    const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 140), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.0, -10);
    g.add(road);

    const swGeo = new THREE.BoxGeometry(16, 0.24, 140);
    const swL = new THREE.Mesh(swGeo, paverMat); swL.position.set(-16.5, -0.06, -10);
    const swR = new THREE.Mesh(swGeo, paverMat); swR.position.set(16.5, -0.06, -10);
    g.add(swL, swR);

    // Towering hero steel-blue glass skyscraper directly behind plaza (exact shot_000 & shot_001)
    const mainTower = new THREE.Mesh(new THREE.BoxGeometry(18, 68, 16), glassMat);
    mainTower.position.set(-2.2, 34, -36);
    g.add(mainTower);
    const stepTop = new THREE.Mesh(new THREE.BoxGeometry(14, 16, 12), glassMat);
    stepTop.position.set(-2.2, 74, -36);
    g.add(stepTop);

    // Secondary pale tower right-behind (shot_001)
    const secTower = new THREE.Mesh(new THREE.BoxGeometry(13, 46, 13), paleGlassMat);
    secTower.position.set(13, 23, -44);
    g.add(secTower);

    // Flanking brownstone apartment buildings with tall vertical GOLD League banners (exact shot_001!)
    const bLeft = new THREE.Mesh(new THREE.BoxGeometry(12, 42, 60), brickWallMat);
    bLeft.position.set(-18.5, 21, -2);
    const bRight = new THREE.Mesh(new THREE.BoxGeometry(12, 42, 60), brickWallMat);
    bRight.position.set(18.5, 21, -2);
    g.add(bLeft, bRight);

    const bannerMat = new THREE.MeshStandardMaterial({ map: texLib.streetBanner, color: 0xffffff, roughness: 0.45, metalness: 0.1 });
    const banL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 15, 3.6), bannerMat);
    banL.position.set(-12.3, 14.5, 4);
    const banR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 15, 3.6), bannerMat);
    banR.position.set(12.3, 14.5, 4);
    g.add(banL, banR);

    // Leafy 3D trees & glowing streetlamps + yellow-striped bollards (shot_000 / shot_001)
    for (const [tx, tz, sc] of [[6.2, -7.5, 1.15], [9.5, -14, 1.3], [-9.2, -13, 1.25], [8.5, -22, 1.1]]) {
      const t = createRobloxTree();
      t.position.set(tx, 0, tz);
      t.scale.setScalar(sc);
      g.add(t);
    }
    for (const [lx, lz] of [[5.6, -4.5], [-8.8, -5.0], [8.8, -12.0], [-8.8, -14.0], [8.8, 3.5], [-8.8, 3.5]]) {
      const lp = createStreetlamp(lampGlow, poolTex);
      lp.position.set(lx, 0, lz);
      g.add(lp);
    }
    for (const bz of [-8, -2, 4, 10]) {
      const bl = createBollard(); bl.position.set(-8.6, 0, bz);
      const br = createBollard(); br.position.set(8.6, 0, bz);
      g.add(bl, br);
    }

    sets.plaza_dusk = {
      group: g,
      fogColor: 0x262d50,
      fogDensity: 0.008,
      hemi: [0x6e7fb8, 0x3b3022, 0.95],
      key: [0xffe0a6, 1.45, [14, 24, 18]],
      rim: [0x4c7cff, 0.75, [-14, 14, -18]],
      pt: [0xffd84d, 2.2, [5.6, 5.2, -3.0]]
    };
  }

  /* ---------- SET 2: avenue_crowd (exact shot_003 & shot_095) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyDusk, side: THREE.BackSide }));
    g.add(sky);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(20, 140), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    g.add(road);

    const swL = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), paverMat); swL.position.set(-18, -0.06, 0);
    const swR = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), paverMat); swR.position.set(18, -0.06, 0);
    g.add(swL, swR);

    // Tall windowed stone office wall right across plaza (exact shot_095!)
    const backFacade = new THREE.Mesh(new THREE.BoxGeometry(56, 36, 10), brickWallMat);
    backFacade.position.set(0, 18, -24);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(12, 40, 70), brickWallMat); sideL.position.set(-22, 20, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(12, 40, 70), brickWallMat); sideR.position.set(22, 20, 0);
    g.add(backFacade, sideL, sideR);

    for (const [lx, lz] of [[-10.2, -10], [10.2, -10], [-10.2, 4], [10.2, 4]]) {
      const lp = createStreetlamp(lampGlow, poolTex);
      lp.position.set(lx, 0, lz);
      g.add(lp);
    }

    sets.avenue_crowd = {
      group: g,
      fogColor: 0x1c1c28,
      fogDensity: 0.007,
      hemi: [0x7e85a8, 0x3b2c1d, 0.92],
      key: [0xffd996, 1.5, [12, 26, 16]],
      rim: [0x88a4ff, 0.6, [-16, 12, -14]],
      pt: [0xffd040, 2.0, [0, 7.5, -2]]
    };
  }

  /* ---------- SET 3: intersection_golden (exact shot_015 & shot_045) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyGolden, side: THREE.BackSide }));
    g.add(sky);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 140), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    g.add(road);

    // Crisp white zebra crosswalk stripes (exact shot_015!)
    const cwMat = new THREE.MeshStandardMaterial({ map: texLib.crosswalk, color: 0xffffff, roughness: 0.82 });
    const cw1 = new THREE.Mesh(new THREE.PlaneGeometry(17, 5.2), cwMat);
    cw1.rotation.x = -Math.PI / 2; cw1.position.set(0, 0.03, 4.2);
    const cw2 = new THREE.Mesh(new THREE.PlaneGeometry(17, 5.2), cwMat);
    cw2.rotation.x = -Math.PI / 2; cw2.position.set(0, 0.03, -8.2);
    g.add(cw1, cw2);

    // Yellow-lit brick sidewalk plaza (exact shot_045!)
    const goldBrickMat = new THREE.MeshStandardMaterial({ map: texLib.brickPaver, color: 0xffe878, roughness: 0.65 });
    const swL = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), goldBrickMat); swL.position.set(-16.5, -0.05, 0);
    const swR = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 140), goldBrickMat); swR.position.set(16.5, -0.05, 0);
    g.add(swL, swR);

    // Warm sandstone & brownstone downtown skyscrapers flanking the street
    const warmStone = new THREE.MeshStandardMaterial({ map: texLib.brownstone, color: 0xebd3c0, roughness: 0.65 });
    for (let i = 0; i < 4; i++) {
      const z = -6 - i * 20;
      const bL = new THREE.Mesh(new THREE.BoxGeometry(12, 36 + (i % 2) * 14, 17), warmStone);
      bL.position.set(-16.5, 18 + (i % 2) * 7, z);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(12, 34 + ((i + 1) % 2) * 16, 17), warmStone);
      bR.position.set(16.5, 17 + ((i + 1) % 2) * 8, z);
      g.add(bL, bR);
    }

    // Neoclassical bank colonnade on right with flags (exact shot_015!)
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xdec8b4, roughness: 0.6 });
    const pediment = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 16), marbleMat);
    pediment.position.set(11.5, 11.5, -10);
    g.add(pediment);
    for (let cz = -16; cz <= -4; cz += 3) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 10, 10), marbleMat);
      col.position.set(10.2, 5.0, cz);
      g.add(col);
    }

    // Overhead silver traffic signal gantry with glowing red light (shot_015)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.7 });
    const gantryPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 11.5, 8), poleMat);
    gantryPost.position.set(-8.6, 5.75, -5.5);
    const gantryArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 17, 8), poleMat);
    gantryArm.rotation.z = Math.PI / 2;
    gantryArm.position.set(0, 10.6, -5.5);
    const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.7), new THREE.MeshStandardMaterial({ color: 0x26282e }));
    sigBox.position.set(3.2, 9.8, -5.5);
    const redLight = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
    redLight.position.set(3.2, 10.4, -5.12);
    g.add(gantryPost, gantryArm, sigBox, redLight);

    // Vintage streetlamps + tree (exact shot_045)
    const lp1 = createStreetlamp(lampGlow, poolTex); lp1.position.set(4.5, 0, -2.5);
    const lp2 = createStreetlamp(lampGlow, poolTex); lp2.position.set(-8.5, 0, -12);
    const tr = createRobloxTree(); tr.position.set(6.2, 0, -4.5); tr.scale.setScalar(1.2);
    g.add(lp1, lp2, tr);

    sets.intersection_golden = {
      group: g,
      fogColor: 0xc2917b,
      fogDensity: 0.006,
      hemi: [0xffdfb8, 0x6b4c32, 1.05],
      key: [0xffcf88, 1.75, [18, 22, 16]],
      rim: [0xff9d5c, 0.7, [-16, 10, -18]],
      pt: [0xffe04d, 2.4, [4.2, 5.8, -2.0]]
    };
  }

  /* ---------- SET 4: league_stage (exact shot_065 LEAGUE OF GREATNESS banner + podium) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skyDusk, side: THREE.BackSide }));
    g.add(sky);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), paverMat);
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);

    // Background glass tower
    const bgTower = new THREE.Mesh(new THREE.BoxGeometry(28, 60, 14), glassMat);
    bgTower.position.set(0, 30, -22);
    g.add(bgTower);

    // Exact giant black-and-gold LEAGUE OF GREATNESS hanging banner (shot_065!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.35, metalness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b200, roughness: 0.25, metalness: 0.65 });
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 14.5, 10), poleMat); poleL.position.set(-4.3, 7.25, -2.6);
    const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 14.5, 10), poleMat); poleR.position.set(4.3, 7.25, -2.6);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 9.2, 10), goldMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 13.8, -2.6);

    const bannerPlane = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 10.6, 0.16),
      new THREE.MeshStandardMaterial({ map: texLib.leagueBanner, color: 0xffffff, roughness: 0.55, metalness: 0.08 })
    );
    bannerPlane.position.set(0, 8.3, -2.6);
    g.add(poleL, poleR, crossbar, bannerPlane);

    // Red-wood speaker podium in front (exact shot_065!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f1e18, roughness: 0.52, metalness: 0.08 });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.5, 1.05), woodMat);
    podium.position.set(0, 1.25, 1.45);
    const podiumTop = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 1.25), woodMat);
    podiumTop.position.set(0, 2.55, 1.45);
    podiumTop.rotation.x = 0.15;
    g.add(podium, podiumTop);

    sets.league_stage = {
      group: g,
      fogColor: 0x1b223e,
      fogDensity: 0.008,
      hemi: [0x8899cc, 0x2c2420, 0.95],
      key: [0xffdf99, 1.65, [8, 18, 16]],
      rim: [0xffaa00, 0.7, [-10, 12, -8]],
      pt: [0xffe07d, 1.8, [0, 8.0, 4.5]]
    };
  }

  /* ---------- SET 5: rooftop_sunset (exact shot_075 glowing orange helipad + sunset clouds) ---------- */
  {
    const g = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), new THREE.MeshBasicMaterial({ map: texLib.skySunset, side: THREE.BackSide }));
    g.add(sky);

    // Pitch-black rooftop deck (exact shot_075)
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(28, 2.0, 28),
      new THREE.MeshStandardMaterial({ color: 0x09090d, roughness: 0.75, metalness: 0.15 })
    );
    roof.position.y = -1.0;
    g.add(roof);

    // Bright glowing orange-red circular helipad ring (exact shot_075!)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.15, 40),
      new THREE.MeshBasicMaterial({ color: 0xff5a00, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 7.45, 44),
      new THREE.MeshBasicMaterial({ color: 0xff7700, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    g.add(outerRing);

    // Distant silhouetted skyscraper tops rising from below
    const distTower = new THREE.Mesh(new THREE.BoxGeometry(14, 34, 14), glassMat);
    distTower.position.set(-16, -6, -24);
    const distTower2 = new THREE.Mesh(new THREE.BoxGeometry(12, 28, 12), paleGlassMat);
    distTower2.position.set(18, -8, -28);
    g.add(distTower, distTower2);

    sets.rooftop_sunset = {
      group: g,
      fogColor: 0x5c242c,
      fogDensity: 0.007,
      hemi: [0xff8a7a, 0x261016, 0.95],
      key: [0xff8e42, 1.85, [16, 12, 14]],
      rim: [0xff3b52, 0.95, [-14, 14, -16]],
      pt: [0xff6a00, 2.4, [0, 2.2, 2.5]]
    };
  }

  /* ---------- SET 6: hq_interior (exact shot_055 & shot_080 dark League HQ office) ---------- */
  {
    const g = new THREE.Group();
    const darkWall = new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.85, metalness: 0.08 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x4b464a, roughness: 0.72, metalness: 0.06 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), floorMat);
    floor.rotation.x = -Math.PI / 2;
    g.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(32, 18, 0.6), darkWall);
    backWall.position.set(0, 9, -8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 18, 32), darkWall);
    leftWall.position.set(-12, 9, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 18, 32), darkWall);
    rightWall.position.set(12, 9, 0);
    g.add(backWall, leftWall, rightWall);

    // Bright glowing white wall sconce light behind hero (exact shot_055!)
    const sconce = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sconce.position.set(1.6, 4.6, -7.2);
    g.add(sconce);

    sets.hq_interior = {
      group: g,
      fogColor: 0x090a0f,
      fogDensity: 0.015,
      hemi: [0x505a78, 0x262228, 0.75],
      key: [0xffeedd, 1.5, [6, 10, 12]],
      rim: [0x00e5ff, 0.65, [-8, 8, -4]],
      pt: [0xfff4d4, 2.8, [1.6, 4.6, -5.5]]
    };
  }

  return sets;
}

/* ============================================================================
 * CHARACTER POSE LIBRARY (3D Articulated Roblox R6 Poses)
 * ============================================================================ */
function applyActorPose(rig, poseName, t, capeBoost = 1.0) {
  const breathe = Math.sin(t * 2.8) * 0.04;
  rig.body.position.set(0, 0, 0);
  rig.body.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  rig.armL.rotation.set(0, 0, 0.08);
  rig.armR.rotation.set(0, 0, -0.08);
  rig.legL.rotation.set(0, 0, 0);
  rig.legR.rotation.set(0, 0, 0);

  if (rig.isMech) {
    if (poseName === 'mech_roar') {
      rig.armL.rotation.set(-0.9 - Math.sin(t * 4) * 0.15, 0, 0.55);
      rig.armR.rotation.set(-0.9 + Math.sin(t * 4) * 0.15, 0, -0.55);
      rig.neck.rotation.x = -0.08 + Math.sin(t * 6) * 0.05;
    } else if (poseName === 'mech_slam') {
      const slam = Math.sin(t * 5.2);
      rig.armL.rotation.set(-1.7 + slam * 0.8, 0, 0.3);
      rig.armR.rotation.set(-1.7 + slam * 0.8, 0, -0.3);
      rig.torso.rotation.x = 0.15 + slam * 0.1;
    } else if (poseName === 'mech_hit') {
      rig.torso.rotation.x = -0.35;
      rig.torso.rotation.z = -0.18;
      rig.armL.rotation.set(-1.2, 0, 0.9);
      rig.armR.rotation.set(-0.8, 0, -0.95);
    }
    return;
  }

  switch (poseName) {
    case 'fist_clasp':
      // Exact shot_000 iconic hands-clasped-in-front superhero power stance!
      rig.armL.rotation.set(-1.12, 0.48, -0.42);
      rig.armR.rotation.set(-1.12, -0.48, 0.42);
      rig.neck.rotation.x = 0.05 + breathe;
      break;
    case 'hero_hips':
      rig.armL.rotation.set(-0.22, 0.15, 0.36);
      rig.armR.rotation.set(-0.22, -0.15, -0.36);
      rig.neck.rotation.y = Math.sin(t * 1.4) * 0.08;
      break;
    case 'arms_crossed':
      rig.armL.rotation.set(-0.95, 0.55, -0.35);
      rig.armR.rotation.set(-0.88, -0.55, 0.35);
      break;
    case 'hover_idle':
      rig.body.position.y = Math.sin(t * 3.0) * 0.25;
      rig.armL.rotation.set(-0.2, 0, 0.42);
      rig.armR.rotation.set(-0.2, 0, -0.42);
      rig.legL.rotation.x = 0.22;
      rig.legR.rotation.x = -0.10;
      break;
    case 'hover_punch':
      rig.body.position.y = Math.sin(t * 3.8) * 0.2;
      rig.torso.rotation.x = 0.22;
      rig.armL.rotation.set(-0.6, 0, 0.5);
      rig.armR.rotation.set(-1.65, 0, -0.12);
      rig.legL.rotation.x = 0.35;
      break;
    case 'punch_impact':
      rig.torso.rotation.x = 0.32;
      rig.torso.rotation.y = -0.35;
      rig.armR.rotation.set(-1.72, 0.1, -0.05);
      rig.armL.rotation.set(0.65, 0, 0.45);
      rig.legL.rotation.x = -0.35;
      rig.legR.rotation.x = 0.4;
      break;
    case 'sky_launch':
      rig.torso.rotation.x = 0.14;
      rig.armL.rotation.set(-2.75, 0, 0.18);
      rig.armR.rotation.set(-2.65, 0, -0.18);
      rig.legL.rotation.x = 0.25;
      rig.legR.rotation.x = 0.1;
      break;
    case 'wave_cheer':
      rig.armL.rotation.set(-2.2 + Math.sin(t * 6) * 0.28, 0, 0.38);
      rig.armR.rotation.set(-0.35, 0, -0.32);
      break;
    case 'victory_arms':
      rig.armL.rotation.set(-2.55, 0, 0.45);
      rig.armR.rotation.set(-2.55, 0, -0.45);
      break;
    case 'podium_speech':
      rig.armL.rotation.set(-0.85 + Math.sin(t * 4.5) * 0.14, 0, 0.28);
      rig.armR.rotation.set(-0.92 - Math.sin(t * 4.5) * 0.14, 0, -0.28);
      break;
    case 'desk_hands':
      rig.armL.rotation.set(-0.95, 0.1, 0.15);
      rig.armR.rotation.set(-0.95, -0.1, -0.15);
      break;
    case 'shrug':
      rig.armL.rotation.set(-0.85, 0, 0.72);
      rig.armR.rotation.set(-0.85, 0, -0.72);
      rig.neck.rotation.z = 0.12;
      break;
    case 'point_right':
      rig.armL.rotation.set(-0.15, 0, 0.22);
      rig.armR.rotation.set(-1.42, 0.15, -0.22);
      break;
    case 'cube_charge':
      rig.armL.rotation.set(-1.05, 0.3, -0.18);
      rig.armR.rotation.set(-1.18, -0.25, 0.15);
      break;
    case 'fly_brace':
      rig.body.position.y = Math.sin(t * 5) * 0.22;
      rig.armL.rotation.set(-1.35, 0.2, 0.45);
      rig.armR.rotation.set(-1.35, -0.2, -0.45);
      rig.legL.rotation.x = 0.4;
      rig.legR.rotation.x = 0.2;
      break;
    case 'run_flee': {
      const cyc = Math.sin(t * 11);
      rig.torso.rotation.x = 0.22;
      rig.armL.rotation.set(-1.4 + cyc * 0.6, 0, 0.35);
      rig.armR.rotation.set(-1.4 - cyc * 0.6, 0, -0.35);
      rig.legL.rotation.x = cyc * 0.75;
      rig.legR.rotation.x = -cyc * 0.75;
      break;
    }
    default:
      rig.armL.rotation.z = 0.14 + breathe;
      rig.armR.rotation.z = -0.14 - breathe;
  }

  // Animated cape billow
  if (rig.cape) {
    rig.cape.pivot.rotation.x = 0.12 + capeBoost * 0.12 + Math.sin(t * 4.2) * 0.05 * capeBoost;
    const pos = rig.cape.mesh.geometry.attributes.position;
    const base = rig.cape.baseGeoPos;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const factor = Math.max(0, (1.375 - by) / 2.75);
      pos.setZ(i, bz + Math.sin(t * 5.0 + bx * 2.2 + by * 1.4) * 0.12 * factor * capeBoost);
    }
    pos.needsUpdate = true;
  }
}

/* ============================================================================
 * CAPTAIN INSTANT BOLD CAPTION OVERLAY + TRACED POSTERIZER + DIFF x3
 * ============================================================================ */
function drawCaptainCaption(ctx, w, h, text) {
  if (!text) return;
  ctx.save();
  const fs = text.length > 10 ? Math.round(w * 0.090) : text.length > 7 ? Math.round(w * 0.105) : Math.round(w * 0.120);
  ctx.font = `900 ${fs}px "Montserrat", "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = w * 0.5;
  const cy = h * 0.675; // Exact Captain Instant vertical caption position (shot_000 / shot_020 / shot_045)
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(10, Math.round(fs * 0.24));
  ctx.strokeStyle = '#000000';
  ctx.strokeText(text, cx, cy);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

/* Real K-level block-posterized Traced Final (matches worst_00.jpg TRACED FINAL!) */
function posterizeToTracedFinal(refImgData, outImgData, w, h, blockSize = 4, levels = 7) {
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
      // Quantize averaged block into flat posterized color patch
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = false; // Contact shadows + clean stylized Roblox lighting keeps software WebGL fast!

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(45, RENDER_W / RENDER_H, 0.1, 300);

  // Shared 3-point + point lighting rig re-themed per set
  const hemiLight = new THREE.HemisphereLight(0x8899cc, 0x332b24, 0.95);
  const keyLight = new THREE.DirectionalLight(0xffe0a6, 1.5);
  keyLight.position.set(14, 24, 18);
  const rimLight = new THREE.DirectionalLight(0x4c7cff, 0.75);
  rimLight.position.set(-14, 14, -18);
  const accentPoint = new THREE.PointLight(0xffd84d, 2.2, 42, 1.4);
  scene.add(hemiLight, keyLight, rimLight, accentPoint);

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texLib = createTextureLibrary(maxAniso);
  const headGeo = createRobloxHeadGeometry();

  // All 6 exact Captain Instant sets
  const sets = buildAllSets(texLib);
  for (const k of Object.keys(sets)) {
    sets[k].group.visible = false;
    scene.add(sets[k].group);
  }

  // Exact Captain Instant character cast (shared & reusable across EVERY episode!)
  const actors = {
    captain: createRobloxHeroRig(texLib, headGeo, {
      suitColor: 0x0b0c10,
      trimColor: 0xe58600,
      trimEmissive: 0x552200,
      trimEmissiveInt: 0.22,
      hairColor: 0xf51200,
      hairEmissive: 0x440000,
      hairEmissiveInt: 0.25,
      hairStyle: 'spiky',
      emblem: 'orange_orb',
      hasCollar: true,
      hasGauntlets: true,
      capeColor: 0xff9800,
      capeEmissive: 0x662e00,
      capeEmissiveInt: 0.18
    }),
    volt: createRobloxHeroRig(texLib, headGeo, {
      suitColor: 0x162244,
      trimColor: 0xffd000,
      trimEmissive: 0x886200,
      trimEmissiveInt: 0.25,
      hairColor: 0x00c2ff,
      hairEmissive: 0x0088ff,
      hairEmissiveInt: 0.75,
      hairStyle: 'spiky',
      emblem: 'volt_stripes',
      hasCollar: false,
      hasGauntlets: true,
      capeColor: 0xffe000,
      capeEmissive: 0xffaa00,
      capeEmissiveInt: 0.65
    }),
    emerald: createRobloxHeroRig(texLib, headGeo, {
      suitColor: 0x0d8a3e,
      trimColor: 0xf2f4f8,
      hairColor: 0xf7d060,
      hairStyle: 'long_blonde',
      emblem: 'emerald_ring',
      hasCollar: false,
      hasGauntlets: true,
      capeColor: 0xf4f5f8
    }),
    fan: createRobloxHeroRig(texLib, headGeo, {
      torsoTex: texLib.stripedShirt,
      suitColor: 0xffffff,
      trimColor: 0x222632,
      hairColor: 0xff7a12,
      hairStyle: 'spiky',
      emblem: null,
      hasCollar: false,
      hasGauntlets: false,
      bareForearms: true,
      capeColor: null
    }),
    mech: createGiantMechRig(texLib, headGeo)
  };
  for (const k of Object.keys(actors)) {
    actors[k].root.visible = false;
    scene.add(actors[k].root);
  }

  // Shared 72-citizen 3D Roblox crowd
  const crowd = createRobloxCrowd(72);
  crowd.group.visible = false;
  scene.add(crowd.group);

  // Reusable scene props
  const props = {
    gold_car: createGoldenCar(),
    merch_table: createMerchTable(texLib),
    ash_pile: createAshPile(),
    office_chair: createOfficeChair(),
    energy_cube: createEnergyCube(),
    shockwave: createShockwaveProp()
  };
  props.gold_car.position.set(-0.6, 0, -5.8);
  props.merch_table.position.set(0, 0, 0.35);
  props.ash_pile.position.set(0.65, 0, 1.35);
  props.office_chair.position.set(1.9, 0, -1.6);
  props.office_chair.rotation.y = -0.65;
  props.energy_cube.position.set(0.25, 3.05, 0.95);
  props.shockwave.position.set(-0.6, 4.4, -1.6);
  for (const k of Object.keys(props)) {
    props[k].visible = false;
    scene.add(props[k]);
  }

  // Internal 2D pixel buffers for fast Ref / Traced Final / Diff x3 derivation
  const refBuf = document.createElement('canvas'); refBuf.width = RENDER_W; refBuf.height = RENDER_H;
  const refCtx = refBuf.getContext('2d', { willReadFrequently: true });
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
    rimLight,
    accentPoint,
    sets,
    actors,
    crowd,
    props,
    refBuf,
    refCtx,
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
  const localT = (frameIdx - shot.f0) / compiledEp.fps;
  const u = shot.nframes > 1 ? (frameIdx - shot.f0) / (shot.nframes - 1) : 0;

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
  e.rimLight.color.setHex(sCfg.rim[0]);
  e.rimLight.intensity = sCfg.rim[1];
  e.rimLight.position.set(...sCfg.rim[2]);
  e.accentPoint.color.setHex(sCfg.pt[0]);
  e.accentPoint.intensity = sCfg.pt[1];
  e.accentPoint.position.set(...sCfg.pt[2]);

  // Toggle & update 72-citizen 3D Roblox crowd
  e.crowd.group.visible = Boolean(shot.crowd);
  if (shot.crowd) {
    e.crowd.group.position.set(0, 0, activeSetId === 'plaza_dusk' ? 1.5 : 0);
    e.crowd.updateCrowd(frameIdx / compiledEp.fps, shot.motion > 20 ? 0.8 : 0.25);
  }

  // Toggle & animate props
  const propList = shot.props || [];
  for (const k of Object.keys(e.props)) {
    e.props[k].visible = propList.includes(k);
  }
  if (e.props.gold_car.visible) {
    e.props.gold_car.position.z = -12.0 + u * 8.2;
  }
  if (e.props.energy_cube.visible) {
    e.props.energy_cube.rotation.set(localT * 1.6, localT * 2.2, 0);
    e.accentPoint.color.setHex(0x00f0ff);
    e.accentPoint.intensity = 3.2;
    e.accentPoint.position.set(0.25, 3.2, 1.4);
  }
  if (e.props.shockwave.visible) {
    const sc = 0.65 + u * 2.1;
    e.props.shockwave.scale.setScalar(sc);
    e.props.shockwave.rotation.z = localT * 3.5;
  }

  // Position & animate actors
  for (const k of Object.keys(e.actors)) e.actors[k].root.visible = false;
  for (const a of shot.actors || []) {
    const rig = e.actors[a.id];
    if (!rig) continue;
    rig.root.visible = true;
    const riseY = a.riseY ? u * u * a.riseY : 0;
    rig.root.position.set(a.pos[0], a.pos[1] + riseY, a.pos[2]);
    rig.root.rotation.set(0, a.rotY || 0, 0);
    rig.setFace(a.face || 'smile');
    applyActorPose(rig, a.pose || 'hero_hips', localT + shot.i * 0.7, a.cape !== undefined ? a.cape : 1.0);
  }

  // Camera framing + smooth motion push/pan/shake
  const cam = shot.cam || { pos: [0, 3.2, 7.6], target: [0, 2.7, 0], fov: 45 };
  e.camera.fov = cam.fov || 45;
  e.camera.updateProjectionMatrix();
  const shakeX = cam.shake ? Math.sin(frameIdx * 2.7) * cam.shake : 0;
  const shakeY = cam.shake ? Math.cos(frameIdx * 3.3) * cam.shake : 0;
  e.camera.position.set(
    cam.pos[0] + (cam.panX || 0) * u + shakeX,
    cam.pos[1] + (cam.panY || 0) * u + shakeY,
    cam.pos[2] + (cam.pushZ || 0) * u
  );
  e.camera.lookAt(cam.target[0] + shakeX * 0.5, cam.target[1] + shakeY * 0.5, cam.target[2]);

  // Render crisp 3D Reference frame
  e.renderer.render(e.scene, e.camera);

  // Blit WebGL -> 2D Reference buffer + composite exact Captain Instant word caption
  e.refCtx.drawImage(e.renderer.domElement, 0, 0, RENDER_W, RENDER_H);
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
