/* TRACED STUDIO — Live 9:16 Roblox Shorts Procedural Renderer for Episode 1
   ("Captain Delay"). Renders Reference, Posterized Traced Final, Real Vector
   Polygon Plates (JSON), and live pixel-wise Diff x3 at 30 fps. */
(function (root, factory) {
  const api = factory(root.Ep1Script || (typeof require === 'function' ? require('./ep1-script.js') : null));
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.Ep1Renderer = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Script) {
  'use strict';

  const W = 720;
  const H = 1280;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { const c = clamp(t, 0, 1); return 1 - Math.pow(1 - c, 3); }
  function sin(v) { return Math.sin(v); }
  function cos(v) { return Math.cos(v); }

  function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(((n >> 16) & 255) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  /* Helper: blocky 3D beveled rectangle (classic Roblox brick feel) */
  function drawBlock(ctx, x, y, w, h, color, opts) {
    opts = opts || {};
    const bevel = opts.bevel == null ? Math.max(4, Math.min(w, h) * 0.14) : opts.bevel;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    if (bevel > 0) {
      // Right shadow face
      ctx.fillStyle = shadeHex(color, -32);
      ctx.fillRect(x + w - bevel, y, bevel, h);
      // Top highlight edge
      ctx.fillStyle = shadeHex(color, 26);
      ctx.fillRect(x, y, w - bevel, Math.max(2, bevel * 0.45));
    }
    if (opts.outline !== false) {
      ctx.strokeStyle = opts.outlineColor || 'rgba(10,12,20,.72)';
      ctx.lineWidth = opts.lineWidth || 3;
      ctx.strokeRect(x, y, w, h);
    }
  }

  /* Draw blocky R6 Roblox Character with pose, hair, cape, face, and props */
  function drawRobloxChar(ctx, cfg) {
    const x = cfg.x, y = cfg.y;
    const scale = cfg.scale || 1;
    const facing = cfg.facing || 1;
    const skin = cfg.skin || '#ffd29d';
    const torso = cfg.torso || '#18244a';
    const legs = cfg.legs || '#111834';
    const arms = cfg.arms || torso;
    const hair = cfg.hair || '#00d4ff';
    const hairStyle = cfg.hairStyle || 'spiky';
    const cape = cfg.cape || null;
    const emblem = cfg.emblem || null;
    const expr = cfg.expr || 'hero';
    const armL = cfg.armL || 0;
    const armR = cfg.armR || 0;
    const legL = cfg.legL || 0;
    const legR = cfg.legR || 0;
    const tilt = cfg.tilt || 0;
    const time = cfg.time || 0;
    const alpha = cfg.alpha == null ? 1 : cfg.alpha;
    const ghostTint = cfg.ghostTint || null;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale * facing, scale);

    // Ground shadow
    if (cfg.shadow !== false) {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath();
      ctx.ellipse(0, 178, 72, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hero cape behind torso
    if (cape) {
      const wave = sin(time * 9) * 18;
      const wave2 = cos(time * 7) * 14;
      ctx.beginPath();
      ctx.moveTo(-48, -56);
      ctx.lineTo(48, -56);
      ctx.lineTo(78 + wave, 146 + wave2 * 0.4);
      ctx.lineTo(12 + wave * 0.5, 160 - wave2 * 0.3);
      ctx.lineTo(-82 + wave * 0.8, 142 + wave2 * 0.5);
      ctx.closePath();
      ctx.fillStyle = ghostTint || cape;
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,20,.68)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      // Cape inner fold shadow
      ctx.beginPath();
      ctx.moveTo(-18, -54);
      ctx.lineTo(8, -54);
      ctx.lineTo(24 + wave * 0.6, 154);
      ctx.lineTo(-34 + wave * 0.6, 148);
      ctx.closePath();
      ctx.fillStyle = shadeHex(ghostTint || cape, -28);
      ctx.globalAlpha = alpha * 0.55;
      ctx.fill();
      ctx.globalAlpha = alpha;
    }

    // Left & Right Legs
    ctx.save();
    ctx.translate(-22, 62);
    ctx.rotate(legL);
    drawBlock(ctx, -22, 0, 44, 112, ghostTint || legs);
    ctx.restore();

    ctx.save();
    ctx.translate(22, 62);
    ctx.rotate(legR);
    drawBlock(ctx, -22, 0, 44, 112, ghostTint || legs);
    ctx.restore();

    // Back Arm (Right side from viewer when facing right; negative angle = outward/upward)
    ctx.save();
    ctx.translate(64, -44);
    ctx.rotate(-armR);
    drawBlock(ctx, -18, -12, 38, 108, ghostTint || arms);
    drawBlock(ctx, -18, 72, 38, 26, ghostTint || skin, { bevel: 4 });
    ctx.restore();

    // Torso (classic Roblox R6 wide brick)
    drawBlock(ctx, -50, -58, 100, 122, ghostTint || torso);

    // Belt & Emblem
    if (!ghostTint) {
      ctx.fillStyle = cfg.belt || '#ffd60a';
      ctx.fillRect(-50, 44, 100, 14);
      ctx.fillStyle = '#0e1326';
      ctx.fillRect(-14, 42, 28, 18);
      if (emblem === 'hourglass') {
        // Golden Hourglass / Lag Lightning emblem
        ctx.fillStyle = '#ffd60a';
        ctx.beginPath();
        ctx.arc(0, -4, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0a0e1d';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#00d4ff';
        ctx.beginPath();
        ctx.moveTo(-11, -14); ctx.lineTo(11, -14); ctx.lineTo(0, -1);
        ctx.lineTo(11, 13); ctx.lineTo(-11, 13); ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
      } else if (emblem === 'bolt') {
        ctx.fillStyle = '#ff2a44';
        ctx.beginPath();
        ctx.moveTo(6, -24); ctx.lineTo(-14, 4); ctx.lineTo(2, 4);
        ctx.lineTo(-6, 28); ctx.lineTo(16, -2); ctx.lineTo(0, -2);
        ctx.closePath();
        ctx.fill();
      } else if (emblem === 'tie') {
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.moveTo(-8, -56); ctx.lineTo(8, -56); ctx.lineTo(11, 20); ctx.lineTo(0, 34); ctx.lineTo(-11, 20);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Front Arm (Left side from viewer when facing right; positive angle = outward/upward)
    ctx.save();
    ctx.translate(-64, -44);
    ctx.rotate(armL);
    drawBlock(ctx, -20, -14, 38, 108, ghostTint || arms);
    drawBlock(ctx, -20, 72, 38, 26, ghostTint || skin, { bevel: 4 });
    // Optional held prop (key, mic, sign)
    if (cfg.prop === 'mic' && !ghostTint) {
      ctx.fillStyle = '#222633';
      ctx.fillRect(-10, 92, 16, 44);
      ctx.beginPath(); ctx.arc(-2, 140, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#aeb6c8'; ctx.fill(); ctx.stroke();
    } else if (cfg.prop === 'key' && !ghostTint) {
      ctx.fillStyle = '#ffd60a';
      ctx.strokeStyle = '#6b4900';
      ctx.lineWidth = 4;
      ctx.fillRect(-6, 86, 120, 20);
      ctx.strokeRect(-6, 86, 120, 20);
      ctx.fillRect(88, 106, 14, 24);
      ctx.fillRect(66, 106, 14, 18);
      ctx.beginPath(); ctx.arc(-16, 96, 26, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-16, 96, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#1e2542'; ctx.fill();
    }
    ctx.restore();

    // Head (rounded-square classic Roblox head)
    const hx = -36, hy = -134, hw = 72, hh = 72;
    ctx.fillStyle = ghostTint || skin;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(hx, hy, hw, hh, 14);
    else ctx.rect(hx, hy, hw, hh);
    ctx.fill();
    ctx.fillStyle = shadeHex(ghostTint || skin, -20);
    ctx.fillRect(hx + hw - 12, hy + 8, 10, hh - 16);
    ctx.strokeStyle = 'rgba(10,12,20,.72)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Face expressions
    if (!ghostTint) {
      drawFace(ctx, expr, time, cfg.visor);
    }

    // Hair / Hat
    if (hairStyle === 'spiky') {
      ctx.fillStyle = ghostTint || hair;
      ctx.beginPath();
      ctx.moveTo(-42, -108);
      ctx.lineTo(-48, -142);
      ctx.lineTo(-28, -134);
      ctx.lineTo(-22, -172);
      ctx.lineTo(-2, -144);
      ctx.lineTo(14, -178);
      ctx.lineTo(26, -142);
      ctx.lineTo(48, -154);
      ctx.lineTo(42, -112);
      ctx.lineTo(32, -124);
      ctx.lineTo(10, -122);
      ctx.lineTo(-14, -126);
      ctx.lineTo(-34, -120);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,20,.78)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // Cyan hair highlight facet
      ctx.fillStyle = shadeHex(ghostTint || hair, 48);
      ctx.beginPath();
      ctx.moveTo(-18, -162); ctx.lineTo(-4, -142); ctx.lineTo(12, -168); ctx.lineTo(4, -138);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'swept') {
      ctx.fillStyle = ghostTint || hair;
      ctx.beginPath();
      ctx.moveTo(-42, -114);
      ctx.lineTo(-44, -146);
      ctx.lineTo(-8, -168);
      ctx.lineTo(48, -158);
      ctx.lineTo(38, -122);
      ctx.lineTo(-32, -124);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,20,.78)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (hairStyle === 'tophat') {
      ctx.fillStyle = '#191b24';
      ctx.fillRect(-48, -140, 96, 12);
      ctx.fillRect(-32, -184, 64, 46);
      ctx.fillStyle = '#ffd60a';
      ctx.fillRect(-32, -150, 64, 10);
      ctx.strokeStyle = '#090a10';
      ctx.lineWidth = 3;
      ctx.strokeRect(-32, -184, 64, 46);
    } else if (hairStyle === 'helmet') {
      ctx.fillStyle = '#481a7a';
      ctx.beginPath();
      ctx.moveTo(-44, -104); ctx.lineTo(-42, -154); ctx.lineTo(0, -174);
      ctx.lineTo(42, -154); ctx.lineTo(44, -104);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0a0814'; ctx.lineWidth = 3.5; ctx.stroke();
      // Glowing gold villain visor
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(-28, -122, 56, 18);
      ctx.strokeRect(-28, -122, 56, 18);
    } else if (hairStyle === 'cap') {
      ctx.fillStyle = hair;
      ctx.fillRect(-40, -144, 80, 22);
      ctx.fillRect(-40, -126, 98, 10);
    }

    ctx.restore();
  }

  function drawFace(ctx, expr, time, visor) {
    if (visor) {
      ctx.fillStyle = visor;
      ctx.fillRect(-26, -112, 52, 16);
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.fillRect(-20, -110, 18, 5);
    } else {
      const blink = (Math.floor(time * 30) % 75) === 0;
      ctx.fillStyle = '#11131d';
      if (expr === 'shock' || expr === 'wide') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-14, -102, 10, 0, Math.PI * 2); ctx.arc(14, -102, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#11131d'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#11131d';
        ctx.beginPath(); ctx.arc(-14, -102, 4, 0, Math.PI * 2); ctx.arc(14, -102, 4, 0, Math.PI * 2); ctx.fill();
      } else if (blink) {
        ctx.fillRect(-20, -102, 12, 3);
        ctx.fillRect(8, -102, 12, 3);
      } else {
        ctx.beginPath();
        ctx.ellipse(-14, -102, 5.5, 7.5, 0, 0, Math.PI * 2);
        ctx.ellipse(14, -102, 5.5, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-12, -105, 2, 0, Math.PI * 2);
        ctx.arc(16, -105, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Brows
      ctx.strokeStyle = '#11131d';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expr === 'angry' || expr === 'hero') {
        ctx.moveTo(-24, -116); ctx.lineTo(-6, -111);
        ctx.moveTo(24, -116); ctx.lineTo(6, -111);
      } else if (expr === 'sweat' || expr === 'sad') {
        ctx.moveTo(-24, -111); ctx.lineTo(-8, -117);
        ctx.moveTo(24, -111); ctx.lineTo(8, -117);
      } else {
        ctx.moveTo(-22, -115); ctx.lineTo(-8, -115);
        ctx.moveTo(22, -115); ctx.lineTo(8, -115);
      }
      ctx.stroke();
    }

    // Mouth
    ctx.strokeStyle = '#11131d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'grin' || expr === 'hero' || expr === 'smirk') {
      ctx.arc(0, -86, 13, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    } else if (expr === 'shout' || expr === 'laugh') {
      ctx.fillStyle = '#240b14';
      ctx.beginPath();
      ctx.ellipse(0, -80, 14, 11 + sin(time * 24) * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -88, 20, 5);
    } else if (expr === 'shock' || expr === 'wide') {
      ctx.fillStyle = '#240b14';
      ctx.beginPath();
      ctx.ellipse(0, -78, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'sweat' || expr === 'sad') {
      ctx.moveTo(-12, -76);
      ctx.quadraticCurveTo(0, -84, 12, -76);
      ctx.stroke();
      // Comic blue sweat drop
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(26, -124);
      ctx.quadraticCurveTo(34, -108, 26, -104);
      ctx.quadraticCurveTo(18, -108, 26, -124);
      ctx.fill();
    } else {
      ctx.moveTo(-10, -80); ctx.lineTo(10, -80);
      ctx.stroke();
    }
  }

  /* Draw towering purple/gold Chrono-Mech */
  function drawChronoMech(ctx, x, y, scale, t, opts) {
    opts = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const bob = sin(t * 5) * 6;
    ctx.translate(0, bob);

    // Legs
    drawBlock(ctx, -95, 70, 56, 130, '#3a1a5e');
    drawBlock(ctx, 39, 70, 56, 130, '#3a1a5e');
    // Pelvis
    drawBlock(ctx, -105, 25, 210, 52, '#24153c');
    // Massive Chest Hull
    drawBlock(ctx, -130, -125, 260, 158, '#53218c');
    // Shoulder pauldrons
    drawBlock(ctx, -172, -138, 62, 86, '#7b2cbf');
    drawBlock(ctx, 110, -138, 62, 86, '#7b2cbf');
    // Gold reactor core
    ctx.beginPath();
    ctx.arc(0, -48, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb703';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#180d2c';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -48, 22 + sin(t * 14) * 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3b0';
    ctx.fill();

    // Cockpit with Dr. Freeze-Frame
    drawBlock(ctx, -56, -210, 112, 88, '#2a1847');
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(-40, -182, 80, 26);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-10 + sin(t * 6) * 16, -178, 20, 18);

    // Giant Time-Lock Cannon Arm (left viewer side)
    ctx.save();
    ctx.translate(-148, -68);
    ctx.rotate(opts.cannonAngle || 0.15);
    drawBlock(ctx, -38, -24, 72, 145, '#3b1c63');
    drawBlock(ctx, -48, 108, 92, 48, '#ffb703');
    if (opts.charging) {
      const r = 28 + sin(t * 28) * 10;
      const g = ctx.createRadialGradient(0, 158, 4, 0, 158, r * 2.2);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#ffd60a');
      g.addColorStop(1, 'rgba(255,183,3,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 158, r * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Claw Arm (right viewer side)
    ctx.save();
    ctx.translate(148, -68);
    ctx.rotate(opts.clawAngle || -0.2);
    drawBlock(ctx, -34, -24, 68, 140, '#3b1c63');
    ctx.restore();

    // Energy shield dome when active
    if (opts.shield) {
      ctx.strokeStyle = 'rgba(180,90,255,.78)';
      ctx.fillStyle = 'rgba(131,56,236,.16)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -30, 225, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  /* Draw blocky crowd member with optional picket sign */
  function drawCrowdMember(ctx, x, y, scale, seed, t, signText, cheering) {
    const colors = ['#e63946', '#2a9d8f', '#457b9d', '#f4a261', '#8338ec', '#3a86ff', '#fb5607'];
    const skins = ['#ffd29d', '#f4c089', '#d89b6a', '#ffe0b5', '#b5744a'];
    const bounce = Math.abs(sin(t * (cheering ? 12 : 8) + seed * 1.9)) * (cheering ? 24 : 12);
    const torso = colors[seed % colors.length];
    const skin = skins[seed % skins.length];

    ctx.save();
    ctx.translate(x, y - bounce);
    ctx.scale(scale, scale);

    drawBlock(ctx, -34, -36, 68, 86, torso, { bevel: 6 });
    drawBlock(ctx, -26, -90, 52, 52, skin, { bevel: 5 });
    // Simple eyes
    ctx.fillStyle = '#111';
    ctx.fillRect(-13, -72, 6, 8);
    ctx.fillRect(7, -72, 6, 8);
    ctx.fillRect(-8, -56, 16, 4);

    // Raised arms
    drawBlock(ctx, -56, cheering ? -95 : -42, 22, 66, torso, { bevel: 4 });
    drawBlock(ctx, 34, cheering ? -95 : -42, 22, 66, torso, { bevel: 4 });

    if (signText) {
      ctx.fillStyle = '#7c5534';
      ctx.fillRect(42, -162, 8, 120);
      ctx.fillStyle = cheering ? '#ffd60a' : '#f8f9fa';
      ctx.strokeStyle = '#11131d';
      ctx.lineWidth = 4;
      ctx.fillRect(-22, -214, 138, 62);
      ctx.strokeRect(-22, -214, 138, 62);
      ctx.fillStyle = cheering ? '#11131d' : '#d62828';
      ctx.font = '900 22px Impact,"Arial Black",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(signText, 47, -183);
    }
    ctx.restore();
  }

  /* Backgrounds matching Captain Instant's dusk-city / neon-plaza Roblox vibe */
  function drawBackground(ctx, bg, t, camOffset) {
    const ox = camOffset || 0;
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    if (bg === 'duskRoof') {
      sky.addColorStop(0, '#13162c');
      sky.addColorStop(0.45, '#3b2454');
      sky.addColorStop(0.78, '#c8553d');
      sky.addColorStop(1, '#ff9f43');
    } else if (bg === 'duskStreet') {
      sky.addColorStop(0, '#191d36');
      sky.addColorStop(0.55, '#47335c');
      sky.addColorStop(1, '#e07a3f');
    } else if (bg === 'plazaCrowd') {
      sky.addColorStop(0, '#181c30');
      sky.addColorStop(0.5, '#3d3054');
      sky.addColorStop(1, '#d97736');
    } else if (bg === 'bankAmbush') {
      sky.addColorStop(0, '#0d0b1e');
      sky.addColorStop(0.55, '#2b1647');
      sky.addColorStop(1, '#682166');
    } else if (bg === 'climaxBoom') {
      sky.addColorStop(0, '#091026');
      sky.addColorStop(0.48, '#172859');
      sky.addColorStop(1, '#0077b6');
    } else {
      // finaleGold
      sky.addColorStop(0, '#1a274f');
      sky.addColorStop(0.55, '#3e5c9a');
      sky.addColorStop(1, '#ffb703');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Glowing dusk sun / moon disc
    if (bg === 'duskRoof' || bg === 'finaleGold') {
      const sy = bg === 'duskRoof' ? 540 : 420;
      const g = ctx.createRadialGradient(360 + ox * 0.2, sy, 20, 360 + ox * 0.2, sy, 260);
      g.addColorStop(0, 'rgba(255,232,150,.92)');
      g.addColorStop(0.45, 'rgba(255,140,66,.35)');
      g.addColorStop(1, 'rgba(255,140,66,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(360 + ox * 0.2, sy, 260, 0, Math.PI * 2); ctx.fill();
    }

    // Layered Roblox blocky skyline skyscrapers
    const blds = [
      { x: -30, w: 120, h: 490, c: '#191d33' },
      { x: 80, w: 135, h: 610, c: '#212642' },
      { x: 205, w: 110, h: 440, c: '#171b30' },
      { x: 305, w: 145, h: 660, c: '#232847' },
      { x: 440, w: 120, h: 520, c: '#1a1f38' },
      { x: 550, w: 150, h: 590, c: '#252a4a' },
      { x: 670, w: 100, h: 470, c: '#181c33' },
    ];
    const horizon = bg === 'duskRoof' ? 880 : 810;
    for (let i = 0; i < blds.length; i++) {
      const b = blds[i];
      const bx = b.x + ox * 0.45;
      const by = horizon - b.h;
      ctx.fillStyle = bg === 'bankAmbush' ? shadeHex(b.c, -8) : b.c;
      ctx.fillRect(bx, by, b.w, b.h + 80);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.fillRect(bx, by, 8, b.h);
      // Lit blocky windows
      ctx.fillStyle = bg === 'bankAmbush' ? '#c77dff' : '#ffd166';
      for (let wy = by + 26; wy < horizon - 40; wy += 42) {
        for (let wx = bx + 18; wx < bx + b.w - 24; wx += 28) {
          if (((wx * 7 + wy * 13 + i * 11) % 5) !== 0) {
            ctx.fillRect(wx, wy, 14, 22);
          }
        }
      }
    }

    // Environment ground & signature landmarks
    if (bg === 'duskRoof') {
      // Concrete skyscraper rooftop parapet
      drawBlock(ctx, -20, 880, W + 40, 420, '#2c3045', { bevel: 14, outline: false });
      drawBlock(ctx, -20, 855, W + 40, 34, '#454b68', { bevel: 6 });
    } else if (bg === 'bankAmbush') {
      // Metro Bank grand facade + glowing neon sign
      drawBlock(ctx, 70, 320, 580, 490, '#24223b', { bevel: 16 });
      // Classical blocky pillars
      for (let px = 110; px <= 570; px += 115) {
        drawBlock(ctx, px, 450, 44, 360, '#3e3a60', { bevel: 8 });
      }
      // Neon BLOX BANK marquee
      drawBlock(ctx, 130, 348, 460, 82, '#110e24', { bevel: 6, outlineColor: '#ffb703', lineWidth: 5 });
      ctx.fillStyle = '#ffb703';
      ctx.font = '900 48px Impact,"Arial Black",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BLOX BANK', 360, 390);
      // Cracked plaza floor
      ctx.fillStyle = '#252338';
      ctx.fillRect(0, 810, W, H - 810);
      drawTileGrid(ctx, 810, '#363352');
    } else {
      // Plaza / Street floor + glowing streetlamps (Captain Instant trademark!)
      ctx.fillStyle = bg === 'duskStreet' ? '#2c2e3b' : '#353445';
      ctx.fillRect(0, 810, W, H - 810);
      drawTileGrid(ctx, 810, '#46455c');

      if (bg === 'duskStreet') {
        // Bold yellow crosswalk stripes
        ctx.fillStyle = '#ffd166';
        for (let sx = 40; sx < W; sx += 120) {
          ctx.fillRect(sx, 935, 72, 118);
        }
      }
      // Warm streetlamps on left & right
      drawStreetLamp(ctx, 68 + ox * 0.6, 510, t);
      drawStreetLamp(ctx, 652 + ox * 0.6, 510, t);
    }
  }

  function drawTileGrid(ctx, yStart, lineColor) {
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    for (let y = yStart; y < H; y += 56) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let i = -4; i <= 8; i++) {
      const topX = i * 110;
      const botX = 360 + (topX - 360) * 1.9;
      ctx.beginPath(); ctx.moveTo(topX, yStart); ctx.lineTo(botX, H); ctx.stroke();
    }
  }

  function drawStreetLamp(ctx, x, y, t) {
    ctx.fillStyle = '#1b1d28';
    ctx.fillRect(x - 7, y, 14, 340);
    ctx.fillRect(x - 24, y - 10, 48, 16);
    const pulse = 1 + sin(t * 6) * 0.06;
    const g = ctx.createRadialGradient(x, y + 6, 8, x, y + 6, 120 * pulse);
    g.addColorStop(0, 'rgba(255,232,140,.95)');
    g.addColorStop(0.35, 'rgba(255,185,60,.36)');
    g.addColorStop(1, 'rgba(255,185,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y + 6, 120 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(x - 16, y + 4, 32, 14);
  }

  /* Speed lines for anime/Roblox Shorts high-energy impact frames */
  function drawSpeedLines(ctx, color, t, count) {
    ctx.save();
    ctx.translate(W / 2, H * 0.45);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    const n = count || 28;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + sin(t * 20 + i) * 0.03;
      const r0 = 200 + ((i * 73 + Math.floor(t * 45)) % 140);
      ctx.beginPath();
      ctx.moveTo(cos(ang) * r0, sin(ang) * r0);
      ctx.lineTo(cos(ang) * 900, sin(ang) * 900);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Iconic bold word-by-word Roblox Shorts captions */
  function drawCaption(ctx, text, progress) {
    if (!text) return;
    const pop = progress < 0.18 ? lerp(0.76, 1.07, easeOut(progress / 0.18)) : lerp(1.07, 1.0, clamp((progress - 0.18) / 0.14, 0, 1));
    ctx.save();
    ctx.translate(W / 2, H * 0.72);
    ctx.scale(pop, pop);
    const fontSize = text.length > 9 ? 76 : text.length > 6 ? 90 : 104;
    ctx.font = '900 ' + fontSize + 'px Impact,"Arial Black","Segoe UI Black",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    // Deep drop shadow
    ctx.fillStyle = 'rgba(0,0,0,.62)';
    ctx.fillText(text, 6, 10);

    // Thick black outline
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 22;
    ctx.strokeText(text, 0, 0);

    // Crisp bright white fill (with subtle warm gold accent on exclamation climax beats)
    ctx.fillStyle = text.includes('!!') ? '#ffe44d' : '#ffffff';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  /* Hero presets for consistency across all 30 shots */
  function captainCfg(overrides) {
    return Object.assign({
      skin: '#ffd29d', torso: '#172554', legs: '#0f172a', arms: '#1e3a8a',
      hair: '#00d4ff', hairStyle: 'spiky', cape: '#ffd60a', emblem: 'hourglass',
      belt: '#ffd60a', expr: 'hero',
    }, overrides);
  }

  function rivalCfg(overrides) {
    return Object.assign({
      skin: '#f6c89f', torso: '#f8fafc', legs: '#991b1b', arms: '#dc2626',
      hair: '#ff2a44', hairStyle: 'swept', cape: '#ef4444', emblem: 'bolt',
      belt: '#111827', visor: '#ff2a44', expr: 'smirk',
    }, overrides);
  }

  function mayorCfg(overrides) {
    return Object.assign({
      skin: '#f1c27d', torso: '#1f2937', legs: '#111827', arms: '#1f2937',
      hair: '#1f2937', hairStyle: 'tophat', emblem: 'tie', belt: '#ffd60a', expr: 'shout',
    }, overrides);
  }

  /* Main shot choreography dispatcher (all 30 shots!) */
  function renderShotScene(ctx, shot, localFrame, globalFrame) {
    const p = localFrame / Math.max(1, shot.frames - 1);
    const t = globalFrame / Script.FPS;
    const camPan = lerp(-24, 24, p);
    const shake = (shot.setup === 'hyper_ping_boom' || shot.setup === 'mech_shatter' || shot.setup === 'freeze_beam_fire')
      ? sin(globalFrame * 2.7) * 14 * (1 - p * 0.4) : 0;

    ctx.save();
    ctx.translate(shake, shake * 0.6);
    drawBackground(ctx, shot.bg, t, camPan);

    const s = shot.setup;
    if (s === 'rooftop_intro') {
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 740, scale: 1.55, armL: 0.24, armR: 0.24, time: t }));
    } else if (s === 'hero_closeup_proud') {
      drawSpeedLines(ctx, 'rgba(255,190,60,.16)', t, 20);
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 1090, scale: 3.1 + p * 0.16, armL: 0.18, armR: 0.18, expr: 'grin', time: t, shadow: false }));
    } else if (s === 'rooftop_leap') {
      drawSpeedLines(ctx, 'rgba(0,212,255,.32)', t, 30);
      const jumpX = lerp(220, 480, easeOut(p));
      const jumpY = lerp(740, 460, sin(p * Math.PI));
      // Cyan lag ghost trails behind him
      drawRobloxChar(ctx, captainCfg({ x: jumpX - 115, y: jumpY + 65, scale: 1.4, tilt: 0.28, armL: 2.3, armR: 1.1, alpha: 0.34, ghostTint: '#00d4ff', shadow: false, time: t }));
      drawRobloxChar(ctx, captainCfg({ x: jumpX - 58, y: jumpY + 32, scale: 1.45, tilt: 0.34, armL: 2.3, armR: 1.1, alpha: 0.55, ghostTint: '#00d4ff', shadow: false, time: t }));
      drawRobloxChar(ctx, captainCfg({ x: jumpX, y: jumpY, scale: 1.5, tilt: 0.38, armL: 2.4, armR: 0.9, legL: -0.5, legR: 0.6, expr: 'shout', shadow: false, time: t }));
    } else if (s === 'taxi_crosswalk') {
      // Surprised citizen safely stepping onto sidewalk
      drawRobloxChar(ctx, { x: lerp(380, 560, easeOut(p)), y: 840, scale: 1.25, torso: '#2a9d8f', legs: '#264653', hair: '#7c4d2b', hairStyle: 'cap', expr: 'shock', armL: 2.2, armR: 2.2, time: t });
      // Speeding boxy yellow Roblox Taxi zooming left->right
      const tx = lerp(-240, 960, p);
      ctx.save();
      ctx.translate(tx, 895 + sin(t * 25) * 4);
      drawBlock(ctx, -180, -90, 360, 110, '#ffd60a', { bevel: 12 });
      drawBlock(ctx, -110, -165, 210, 82, '#ffd60a', { bevel: 10 });
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-92, -150, 76, 54);
      ctx.fillRect(8, -150, 76, 54);
      ctx.fillStyle = '#111';
      ctx.fillRect(-150, -32, 300, 16);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-52, -192, 104, 28);
      ctx.fillStyle = '#111';
      ctx.font = '900 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TAXI', 0, -171);
      // Wheels
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(-108, 22, 34, 0, Math.PI * 2); ctx.arc(108, 22, 34, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (s === 'empty_crater') {
      // Impact crater rings on empty street
      const landP = clamp(p * 2.2, 0, 1);
      const hy = lerp(180, 825, easeOut(landP));
      ctx.strokeStyle = 'rgba(255,255,255,.45)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(360, 995, 190 * landP, 42 * landP, 0, 0, Math.PI * 2); ctx.stroke();
      drawRobloxChar(ctx, captainCfg({
        x: 360, y: hy, scale: 1.5,
        armL: p > 0.55 ? 1.4 : 0.7, armR: p > 0.55 ? 1.4 : 0.7,
        expr: p > 0.45 ? 'sweat' : 'hero', time: t,
      }));
    } else if (s === 'crowd_booing') {
      const signs = ['999 MS!', 'TOO SLOW', 'FIX PING', 'LAG!!'];
      for (let i = 0; i < 6; i++) {
        drawCrowdMember(ctx, 85 + i * 112, 875 + (i % 2) * 32, 1.05, i + 3, t, signs[i % signs.length], false);
      }
      for (let i = 0; i < 5; i++) {
        drawCrowdMember(ctx, 115 + i * 122, 1030, 1.25, i + 10, t, i === 2 ? '999 MS!' : null, false);
      }
    } else if (s === 'rival_arrives') {
      drawSpeedLines(ctx, 'rgba(255,42,68,.28)', t, 24);
      const rx = lerp(860, 390, easeOut(clamp(p * 1.5, 0, 1)));
      drawRobloxChar(ctx, captainCfg({ x: 180, y: 840, scale: 1.32, armL: 0.4, armR: 0.4, expr: 'shock', time: t }));
      drawRobloxChar(ctx, rivalCfg({ x: rx, y: 825, scale: 1.55, facing: -1, armL: 1.1, armR: 0.5, time: t }));
    } else if (s === 'hero_sweat') {
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 1110, scale: 3.15, expr: 'sweat', armL: 0.5, armR: 0.5, time: t, shadow: false }));
    } else if (s === 'mayor_fired') {
      drawCrowdMember(ctx, 115, 925, 1.0, 2, t, 'BOO!', false);
      drawCrowdMember(ctx, 610, 925, 1.0, 5, t, '999 MS', false);
      drawRobloxChar(ctx, mayorCfg({ x: 355, y: 810, scale: 1.65, prop: 'mic', armL: 1.0, armR: 0.6, time: t }));
      // Dramatic red FIRED stamp banner
      if (p > 0.35) {
        ctx.save();
        ctx.translate(360, 440);
        ctx.rotate(-0.14);
        const sc = easeOut(clamp((p - 0.35) * 4, 0, 1));
        ctx.scale(sc, sc);
        ctx.strokeStyle = '#ff2a44';
        ctx.fillStyle = 'rgba(255,42,68,.18)';
        ctx.lineWidth = 10;
        ctx.fillRect(-195, -58, 390, 116);
        ctx.strokeRect(-195, -58, 390, 116);
        ctx.fillStyle = '#ff2a44';
        ctx.font = '900 72px Impact,"Arial Black",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('FIRED', 0, 4);
        ctx.restore();
      }
    } else if (s === 'slumped_walk') {
      const wx = lerp(220, 410, p);
      drawRobloxChar(ctx, captainCfg({
        x: wx, y: 840, scale: 1.35, tilt: p > 0.65 ? -0.05 : 0.12,
        armL: 0.12, armR: 0.12,
        legL: sin(t * 7) * 0.35, legR: -sin(t * 7) * 0.35,
        expr: p > 0.65 ? 'shock' : 'sad', time: t,
      }));
      if (p > 0.62) {
        // Distant purple explosion glow behind skyscrapers
        const g = ctx.createRadialGradient(580, 480, 15, 580, 480, 220 * (p - 0.6) * 2.8);
        g.addColorStop(0, '#ffd60a');
        g.addColorStop(0.5, 'rgba(131,56,236,.65)');
        g.addColorStop(1, 'rgba(131,56,236,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(580, 480, 260, 0, Math.PI * 2); ctx.fill();
      }
    } else if (s === 'mech_reveal') {
      const my = lerp(380, 740, easeOut(clamp(p * 1.4, 0, 1)));
      drawChronoMech(ctx, 360, my, 1.32, t, { charging: true, shield: true });
    } else if (s === 'crowd_scatter') {
      drawChronoMech(ctx, 360, 620, 0.85, t, { charging: true });
      for (let i = 0; i < 6; i++) {
        const dir = i < 3 ? -1 : 1;
        drawCrowdMember(ctx, 360 + dir * (90 + i * 35 + p * 180), 955 + (i % 2) * 55, 1.1, i + 4, t, null, true);
      }
    } else if (s === 'rival_charge') {
      drawSpeedLines(ctx, 'rgba(255,42,68,.38)', t, 32);
      drawChronoMech(ctx, 540, 670, 0.92, t, { shield: true });
      const rx = lerp(80, 390, easeOut(p));
      drawRobloxChar(ctx, rivalCfg({ x: rx, y: 760, scale: 1.42, tilt: 0.36, armL: 1.8, armR: 1.2, expr: 'shout', time: t }));
    } else if (s === 'freeze_beam_fire') {
      drawChronoMech(ctx, 510, 700, 1.05, t, { charging: true, cannonAngle: 1.15 });
      // Blinding golden Time-Lock Beam shooting left
      const bw = lerp(60, 620, easeOut(clamp(p * 1.8, 0, 1)));
      ctx.save();
      ctx.fillStyle = 'rgba(255,183,3,.32)';
      ctx.fillRect(360 - bw, 610, bw, 130);
      ctx.fillStyle = '#ffd60a';
      ctx.fillRect(360 - bw, 642, bw, 66);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(360 - bw, 660, bw, 30);
      ctx.restore();
    } else if (s === 'rival_frozen') {
      drawRobloxChar(ctx, rivalCfg({ x: 360, y: 740, scale: 1.6, tilt: -0.22, armL: 1.6, armR: 1.5, expr: 'shock', shadow: false, time: 0 }));
      // Translucent ice-gold crystal block encasing Flashframe
      ctx.save();
      ctx.translate(360, 730);
      ctx.rotate(-0.08);
      ctx.fillStyle = 'rgba(255,214,10,.36)';
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 7;
      ctx.fillRect(-165, -240, 330, 470);
      ctx.strokeRect(-165, -240, 330, 470);
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.moveTo(-140, -220); ctx.lineTo(-40, -220); ctx.lineTo(-140, 60); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (s === 'villain_laugh') {
      drawChronoMech(ctx, 360, 1020, 2.25, t, { charging: true });
    } else if (s === 'hero_silhouette') {
      // Epic backlit silhouette entrance
      const g = ctx.createRadialGradient(360, 760, 30, 360, 760, 330);
      g.addColorStop(0, 'rgba(0,212,255,.75)');
      g.addColorStop(0.55, 'rgba(255,123,57,.32)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(360, 760, 330, 0, Math.PI * 2); ctx.fill();
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 810, scale: 1.65 + p * 0.14, armL: 0.25, armR: 0.25, time: t }));
    } else if (s === 'hero_point_aura') {
      drawSpeedLines(ctx, 'rgba(0,229,255,.34)', t, 26);
      // Glowing cyan aura
      const g = ctx.createRadialGradient(360, 780, 40, 360, 780, 300);
      g.addColorStop(0, 'rgba(0,229,255,.55)');
      g.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 420, W, 720);
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 1020, scale: 2.75, armL: 1.65, armR: 0.35, expr: 'shout', shadow: false, time: t }));
    } else if (s === 'beam_at_hero') {
      drawChronoMech(ctx, 540, 680, 0.96, t, { charging: true, cannonAngle: 1.1 });
      drawRobloxChar(ctx, captainCfg({ x: 185, y: 810, scale: 1.35, armL: 0.5, armR: 0.5, expr: 'shock', time: t }));
      // Huge beam rushing toward Captain Delay
      const bw = lerp(40, 480, easeOut(p));
      ctx.fillStyle = '#ffd60a';
      ctx.fillRect(420 - bw, 650, bw, 76);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(420 - bw, 670, bw, 36);
    } else if (s === 'delayed_dodge') {
      drawSpeedLines(ctx, 'rgba(0,229,255,.36)', t, 30);
      // Cyan afterimage stays in the beam while Captain Delay blinks right!
      drawRobloxChar(ctx, captainCfg({ x: 195, y: 815, scale: 1.4, armL: 0.3, armR: 0.3, alpha: 0.55, ghostTint: '#00e5ff', time: t }));
      // Golden beam slices right through the empty afterimage
      ctx.fillStyle = 'rgba(255,214,10,.88)';
      ctx.fillRect(0, 665, W, 62);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 682, W, 28);
      // Real Captain Delay teleports cleanly above/right
      const dx = lerp(220, 520, easeOut(p));
      const dy = lerp(780, 520, easeOut(p));
      drawRobloxChar(ctx, captainCfg({ x: dx, y: dy, scale: 1.45, tilt: 0.2, armL: 2.0, armR: 1.1, expr: 'grin', shadow: false, time: t }));
    } else if (s === 'timer_grin') {
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 1060, scale: 2.9, armL: 0.2, armR: 0.2, expr: 'grin', shadow: false, time: t }));
      // Glowing holographic 3..2..1 countdown badge
      const count = p < 0.34 ? '3' : p < 0.68 ? '2' : '1';
      ctx.save();
      ctx.translate(360, 415);
      ctx.fillStyle = 'rgba(0,229,255,.22)';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd60a';
      ctx.font = '900 132px Impact,"Arial Black",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(count, 0, 8);
      ctx.restore();
    } else if (s === 'villain_confused') {
      // Shield lowered! Mech leaning curiously
      drawChronoMech(ctx, 370, 730, 1.24, t, { shield: false, cannonAngle: -0.25, clawAngle: 0.4 });
      ctx.fillStyle = '#ffd60a';
      ctx.font = '900 112px Impact,"Arial Black",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('???', 360, 390 + sin(t * 9) * 14);
    } else if (s === 'hyper_ping_boom') {
      drawSpeedLines(ctx, 'rgba(255,214,10,.45)', t, 36);
      drawChronoMech(ctx, 410, 710, 1.15, t, { shield: false });
      // Giant expanding cyan + gold shockwave detonation
      const r = lerp(45, 560, easeOut(p));
      const g = ctx.createRadialGradient(360, 680, 15, 360, 680, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, '#00e5ff');
      g.addColorStop(0.68, '#ffbe0b');
      g.addColorStop(1, 'rgba(251,86,7,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(360, 680, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(360, 680, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    } else if (s === 'mech_shatter') {
      drawSpeedLines(ctx, 'rgba(251,86,7,.32)', t, 28);
      // Flying blocky purple/gold mech plates & gears
      const pieces = [
        [-1, -1.2, '#53218c', 90, 70], [1.1, -1.0, '#7b2cbf', 84, 84],
        [-1.3, 0.2, '#ffb703', 68, 68], [1.2, 0.4, '#3a1a5e', 95, 56],
        [-0.4, -1.5, '#00e5ff', 58, 58], [0.6, -1.4, '#ffbe0b', 64, 64],
        [-0.9, 0.9, '#53218c', 74, 62], [0.9, 0.85, '#7b2cbf', 76, 60],
      ];
      for (let i = 0; i < pieces.length; i++) {
        const [vx, vy, col, pw, ph] = pieces[i];
        ctx.save();
        ctx.translate(360 + vx * p * 340, 680 + vy * p * 340);
        ctx.rotate(p * (i % 2 ? 4.5 : -4.2));
        drawBlock(ctx, -pw / 2, -ph / 2, pw, ph, col);
        ctx.restore();
      }
    } else if (s === 'rival_thawed') {
      // Shattered gold crystal shards
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = 'rgba(255,214,10,.78)';
        ctx.beginPath();
        const sx = 220 + i * 42 + sin(i * 4) * 35;
        const sy = 880 + (i % 3) * 45;
        ctx.moveTo(sx, sy); ctx.lineTo(sx + 26, sy - 30); ctx.lineTo(sx + 44, sy + 14); ctx.closePath();
        ctx.fill();
      }
      drawRobloxChar(ctx, rivalCfg({ x: 360, y: 880, scale: 1.42, tilt: 1.18, armL: 1.1, armR: 0.9, expr: 'shock', time: t }));
    } else if (s === 'hero_triumph') {
      const g = ctx.createRadialGradient(360, 620, 30, 360, 620, 380);
      g.addColorStop(0, 'rgba(0,229,255,.72)');
      g.addColorStop(0.55, 'rgba(255,190,11,.32)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 220, W, 820);
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 780, scale: 1.85, armL: 2.4, armR: 2.3, expr: 'grin', time: t }));
    } else if (s === 'crowd_cheering') {
      const signs = ['LEGEND!', 'BEST PING', '999 IQ!', 'HERO!'];
      for (let i = 0; i < 6; i++) {
        drawCrowdMember(ctx, 85 + i * 112, 875 + (i % 2) * 32, 1.06, i + 1, t, signs[i % signs.length], true);
      }
      for (let i = 0; i < 5; i++) {
        drawCrowdMember(ctx, 115 + i * 122, 1045, 1.24, i + 9, t, i === 2 ? 'HERO!' : null, true);
      }
      drawConfetti(ctx, t, 34);
    } else if (s === 'key_ceremony') {
      // Red carpet
      ctx.fillStyle = '#c1121f';
      ctx.beginPath(); ctx.moveTo(240, 810); ctx.lineTo(480, 810); ctx.lineTo(640, H); ctx.lineTo(80, H); ctx.closePath(); ctx.fill();
      drawRobloxChar(ctx, rivalCfg({ x: 575, y: 810, scale: 1.08, facing: -1, armL: 0.25, armR: 0.25, expr: 'sweat', time: t }));
      drawRobloxChar(ctx, mayorCfg({ x: 245, y: 825, scale: 1.42, prop: 'key', armL: -1.0, armR: 0.2, expr: 'grin', time: t }));
      drawRobloxChar(ctx, captainCfg({ x: 445, y: 825, scale: 1.46, facing: -1, expr: 'grin', armL: 0.7, armR: 0.2, time: t }));
      drawConfetti(ctx, t, 22);
    } else if (s === 'hero_eyes_wide') {
      drawRobloxChar(ctx, captainCfg({ x: 360, y: 1090, scale: 3.15 + p * 0.14, armL: 0.3, armR: 0.3, expr: 'wide', shadow: false, time: t }));
    } else if (s === 'red_carpet_dive') {
      // Empty red carpet + confetti pop already drifting down
      ctx.fillStyle = '#c1121f';
      ctx.beginPath(); ctx.moveTo(240, 810); ctx.lineTo(480, 810); ctx.lineTo(640, H); ctx.lineTo(80, H); ctx.closePath(); ctx.fill();
      drawConfetti(ctx, t, 42);
      // Captain Delay heroically diving across the empty carpet 3 seconds late!
      const dx = lerp(110, 440, easeOut(p));
      const dy = lerp(740, 895, easeOut(p));
      drawRobloxChar(ctx, captainCfg({ x: dx - 68, y: dy - 26, scale: 1.35, tilt: 1.02, armL: 2.3, armR: 2.1, alpha: 0.38, ghostTint: '#00d4ff', shadow: false, time: t }));
      drawRobloxChar(ctx, captainCfg({ x: dx, y: dy, scale: 1.44, tilt: 1.15, armL: 2.4, armR: 2.1, expr: 'shout', time: t }));
      // Sleek end-card tag on final beat
      if (p > 0.6) {
        ctx.fillStyle = 'rgba(10,12,24,.78)';
        ctx.fillRect(140, 210, 440, 88);
        ctx.strokeStyle = '#00d4ff'; ctx.lineWidth = 4;
        ctx.strokeRect(140, 210, 440, 88);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 34px Impact,"Arial Black",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('CAPTAIN DELAY · EP 1', 360, 254);
      }
    }

    ctx.restore();

    // Burned-in Roblox Shorts word-by-word caption
    const cap = Script.captionAtFrame(globalFrame);
    drawCaption(ctx, cap.text, cap.progress);
  }

  function drawConfetti(ctx, t, count) {
    const cols = ['#ffd60a', '#00d4ff', '#ff4d6d', '#38b000', '#ffffff', '#8338ec'];
    for (let i = 0; i < count; i++) {
      const cx = (i * 97 + sin(t * 2 + i) * 40) % W;
      const cy = ((i * 131 + t * 180) % (H * 0.85));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 4 + i);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(-10, -5, 20, 10);
      ctx.restore();
    }
  }

  /* Render crisp Reference frame to any target canvas (1080x1920 or 720x1280) */
  function renderRefFrame(ctx, frame, width, height) {
    const f = clamp(Math.round(frame), 0, Script.TOTAL_FRAMES - 1);
    const shot = Script.shotAtFrame(f);
    const local = f - shot.startFrame;
    ctx.save();
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    renderShotScene(ctx, shot, local, f);
    ctx.restore();
  }

  /* Scratch buffers for real posterization + live pixel-wise Diff x3 */
  let scratchRef = null, scratchFin = null, scratchDiff = null;
  function ensureScratch() {
    if (typeof document === 'undefined') return null;
    if (!scratchRef) {
      scratchRef = document.createElement('canvas');
      scratchRef.width = 270; scratchRef.height = 480;
      scratchFin = document.createElement('canvas');
      scratchFin.width = 270; scratchFin.height = 480;
      scratchDiff = document.createElement('canvas');
      scratchDiff.width = 270; scratchDiff.height = 480;
    }
    return { ref: scratchRef, fin: scratchFin, diff: scratchDiff };
  }

  /* Authentic posterized traced-vector final frame (quantized color bands + anchor stepping) */
  function renderTracedFrame(ctx, frame, anchorFrame, width, height) {
    const af = clamp(Math.round(anchorFrame == null ? frame : anchorFrame), 0, Script.TOTAL_FRAMES - 1);
    const sc = ensureScratch();
    if (!sc) {
      renderRefFrame(ctx, af, width, height);
      return;
    }
    const fctx = sc.fin.getContext('2d', { willReadFrequently: true });
    renderRefFrame(fctx, af, sc.fin.width, sc.fin.height);
    const img = fctx.getImageData(0, 0, sc.fin.width, sc.fin.height);
    const d = img.data;
    // Posterize to crisp traced-vector K-level bands (step 24)
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.round(d[i] / 24) * 24);
      d[i + 1] = Math.min(255, Math.round(d[i + 1] / 24) * 24);
      d[i + 2] = Math.min(255, Math.round(d[i + 2] / 24) * 24);
    }
    fctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sc.fin, 0, 0, width, height);
    ctx.restore();
  }

  /* Live pixel-wise Diff x3 (|ref - final| * 3) */
  function renderDiffFrame(ctx, frame, anchorFrame, width, height) {
    const sc = ensureScratch();
    if (!sc) return 0;
    const sw = sc.ref.width, sh = sc.ref.height;
    const rctx = sc.ref.getContext('2d', { willReadFrequently: true });
    const fctx = sc.fin.getContext('2d', { willReadFrequently: true });
    const dctx = sc.diff.getContext('2d');

    renderRefFrame(rctx, frame, sw, sh);
    renderTracedFrame(fctx, frame, anchorFrame, sw, sh);

    const rImg = rctx.getImageData(0, 0, sw, sh).data;
    const fImg = fctx.getImageData(0, 0, sw, sh).data;
    const out = dctx.createImageData(sw, sh);
    const od = out.data;

    let sum = 0;
    const n = sw * sh * 3;
    for (let i = 0; i < od.length; i += 4) {
      const dr = Math.abs(rImg[i] - fImg[i]);
      const dg = Math.abs(rImg[i + 1] - fImg[i + 1]);
      const db = Math.abs(rImg[i + 2] - fImg[i + 2]);
      sum += dr + dg + db;
      od[i] = Math.min(255, dr * 3);
      od[i + 1] = Math.min(255, dg * 3);
      od[i + 2] = Math.min(255, db * 3);
      od[i + 3] = 255;
    }
    dctx.putImageData(out, 0, 0);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sc.diff, 0, 0, width, height);
    ctx.restore();
    return +(sum / n).toFixed(2);
  }

  /* Real Vector Plate JSON generator: { w: 720, h: 1280, layers: [{ c, p }] }
     Used by "Render vector" and "Open JSON" in Traced Plate mode! */
  function rectPoly(x, y, w, h) {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }

  function buildPlateVectorJSON(frame) {
    const f = clamp(Math.round(frame), 0, Script.TOTAL_FRAMES - 1);
    const shot = Script.shotAtFrame(f);
    const pal = shot.palette;
    const layers = [];

    // Sky posterized bands
    const bandColors = [pal[0], pal[4] || '#2b3054', pal[1], shadeHex(pal[1], 24)];
    for (let i = 0; i < bandColors.length; i++) {
      layers.push({ c: bandColors[i], p: [rectPoly(0, i * 205, W, 210)] });
    }

    // Skyline building silhouettes
    const skyPolys = [
      rectPoly(0, 390, 118, 430),
      rectPoly(105, 290, 132, 530),
      rectPoly(228, 430, 108, 390),
      rectPoly(328, 250, 140, 570),
      rectPoly(460, 370, 122, 450),
      rectPoly(574, 310, 146, 510),
    ];
    layers.push({ c: shadeHex(pal[0], -10), p: skyPolys });

    // Lit window polygon grid
    const winPolys = [];
    for (let b = 0; b < skyPolys.length; b++) {
      const bx = skyPolys[b][0][0], by = skyPolys[b][0][1], bw = skyPolys[b][1][0] - bx;
      for (let wy = by + 28; wy < 780; wy += 48) {
        for (let wx = bx + 18; wx < bx + bw - 22; wx += 30) {
          if (((wx + wy + b * 7) % 3) !== 0) winPolys.push(rectPoly(wx, wy, 14, 22));
        }
      }
    }
    layers.push({ c: pal[3] || '#ffd60a', p: winPolys });

    // Ground plane
    layers.push({ c: '#292c3e', p: [rectPoly(0, 810, W, 470)] });

    // Hero / subject vector silhouette polygons
    const local = f - shot.startFrame;
    const p = local / Math.max(1, shot.frames - 1);
    const wave = Math.round(sin(f * 0.25) * 18);
    // Cape polygon
    layers.push({
      c: pal[3] || '#ffd60a',
      p: [[[275, 650], [445, 650], [495 + wave, 940], [360 + Math.round(wave * 0.5), 968], [220 + wave, 935]]],
    });
    // Legs + Torso + Arms
    layers.push({
      c: '#121b38',
      p: [rectPoly(300, 820, 52, 165), rectPoly(368, 820, 52, 165)],
    });
    layers.push({
      c: '#1a2b5e',
      p: [rectPoly(288, 645, 144, 178), rectPoly(232, 652, 52, 152), rectPoly(436, 652, 52, 152)],
    });
    // Head
    layers.push({
      c: '#ffd29d',
      p: [rectPoly(308, 525, 104, 106)],
    });
    // Cyan spiky hair polygon
    layers.push({
      c: pal[2] || '#00d4ff',
      p: [[[296, 560], [286, 512], [320, 522], [332, 468], [360, 506], [386, 462], [404, 514], [434, 498], [424, 558]]],
    });
    // Hourglass chest badge polygon
    layers.push({
      c: '#ffd60a',
      p: [[[330, 705], [390, 705], [360, 742], [390, 778], [330, 778], [360, 742]]],
    });

    // Dynamic accent burst polygon (changes per frame for authentic vector motion)
    const bx = Math.round(lerp(180, 540, p));
    layers.push({
      c: pal[1] || '#ff7b39',
      p: [
        [[bx - 60, 320], [bx, 270], [bx + 60, 320], [bx, 370]],
        rectPoly(130, 892, 460, 78),
      ],
    });
    // Caption plate backing band
    layers.push({
      c: '#ffffff',
      p: [rectPoly(155, 906, 410, 50)],
    });

    return { w: W, h: H, frame: f, shot: shot.i + 1, layers };
  }

  return {
    W,
    H,
    renderRefFrame,
    renderTracedFrame,
    renderDiffFrame,
    buildPlateVectorJSON,
  };
});
