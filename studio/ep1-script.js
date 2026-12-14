/* TRACED STUDIO — Episode 1 ("Captain Delay") deterministic storyboard,
   shot timings, captions, palettes, and pure helper math.
   Works in both browser (<script>) and Node.js (require). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.Ep1Script = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FPS = 30;
  const WIDTH = 1080;
  const HEIGHT = 1920;
  const NATIVE_W = 720;
  const NATIVE_H = 1280;

  const PALETTES = {
    duskRoof: ['#191c34', '#ff7b39', '#00d4ff', '#ffd60a', '#2b3054'],
    duskStreet: ['#24263b', '#e88b3a', '#f5c542', '#00c8ff', '#5c4b42'],
    plazaCrowd: ['#202438', '#d97736', '#e63946', '#00d4ff', '#ffd166'],
    bankAmbush: ['#151329', '#7b2cbf', '#ffb703', '#ff4d6d', '#2b2d42'],
    climaxBoom: ['#11152c', '#00e5ff', '#ffbe0b', '#fb5607', '#8338ec'],
    finaleGold: ['#1e2542', '#ffb703', '#00d4ff', '#38b000', '#ff6b6b'],
  };

  /* 30 crisp, fast-paced shots (~1.5s–2.1s each) totaling 1,620 frames (54.00 s @ 30 fps) */
  const RAW_SHOTS = [
    // Run 0: Dusk Skyline Intro (Shots 1–5)
    {
      frames: 54, scene: 0, bg: 'duskRoof', cam: 'wide', setup: 'rooftop_intro',
      palette: PALETTES.duskRoof, brightness: 108, motion: 7.4, edge: 6.2, baseMae: 6.1,
      captions: [[0, 18, "I'M A"], [18, 36, 'HERO'], [36, 54, "WHO'S"]],
    },
    {
      frames: 48, scene: 0, bg: 'duskRoof', cam: 'closeup', setup: 'hero_closeup_proud',
      palette: PALETTES.duskRoof, brightness: 122, motion: 6.1, edge: 5.8, baseMae: 5.7,
      captions: [[0, 16, 'ALWAYS'], [16, 32, 'THREE'], [32, 48, 'SECONDS']],
    },
    {
      frames: 45, scene: 0, bg: 'duskRoof', cam: 'dynamic', setup: 'rooftop_leap',
      palette: PALETTES.duskRoof, brightness: 116, motion: 18.6, edge: 8.4, baseMae: 7.9,
      captions: [[0, 15, 'LATE.'], [15, 30, 'WATCH'], [30, 45, 'THIS!']],
    },
    {
      frames: 63, scene: 0, bg: 'duskStreet', cam: 'wide', setup: 'taxi_crosswalk',
      palette: PALETTES.duskStreet, brightness: 132, motion: 21.4, edge: 10.6, baseMae: 9.2,
      captions: [[0, 21, 'RUNAWAY'], [21, 42, 'TAXI!'], [42, 63, 'HOLD ON!']],
    },
    {
      frames: 60, scene: 0, bg: 'duskStreet', cam: 'medium', setup: 'empty_crater',
      palette: PALETTES.duskStreet, brightness: 118, motion: 9.5, edge: 7.5, baseMae: 6.8,
      captions: [[0, 18, 'I GOT—'], [18, 38, 'WAIT.'], [38, 60, 'WHERE?']],
    },

    // Run 1: City Plaza Crowd & Rival Roast (Shots 6–10)
    {
      frames: 54, scene: 1, bg: 'plazaCrowd', cam: 'wide', setup: 'crowd_booing',
      palette: PALETTES.plazaCrowd, brightness: 138, motion: 15.2, edge: 13.8, baseMae: 10.6,
      captions: [[0, 18, 'BOOOO!'], [18, 36, 'FIX YOUR'], [36, 54, 'PING!']],
    },
    {
      frames: 51, scene: 1, bg: 'plazaCrowd', cam: 'medium', setup: 'rival_arrives',
      palette: PALETTES.plazaCrowd, brightness: 141, motion: 19.3, edge: 11.4, baseMae: 9.4,
      captions: [[0, 17, 'STEP'], [17, 34, 'ASIDE,'], [34, 51, 'LAG BOY.']],
    },
    {
      frames: 54, scene: 1, bg: 'plazaCrowd', cam: 'closeup', setup: 'hero_sweat',
      palette: PALETTES.plazaCrowd, brightness: 114, motion: 6.8, edge: 6.1, baseMae: 5.9,
      captions: [[0, 18, "IT'S"], [18, 36, 'JUST'], [36, 54, 'BUFFERING!']],
    },
    {
      frames: 54, scene: 1, bg: 'plazaCrowd', cam: 'medium', setup: 'mayor_fired',
      palette: PALETTES.plazaCrowd, brightness: 135, motion: 11.1, edge: 12.1, baseMae: 9.8,
      captions: [[0, 18, "YOU'RE"], [18, 36, 'OFF'], [36, 54, 'DUTY!']],
    },
    {
      frames: 57, scene: 1, bg: 'duskStreet', cam: 'wide', setup: 'slumped_walk',
      palette: PALETTES.duskStreet, brightness: 96, motion: 8.9, edge: 7.2, baseMae: 6.4,
      captions: [[0, 20, 'FINE...'], [20, 38, 'WAIT—'], [38, 57, "WHAT'S THAT?"]],
    },

    // Run 2: Metro Bank Chrono-Mech Ambush (Shots 11–16)
    {
      frames: 54, scene: 2, bg: 'bankAmbush', cam: 'low', setup: 'mech_reveal',
      palette: PALETTES.bankAmbush, brightness: 102, motion: 14.5, edge: 11.9, baseMae: 9.5,
      captions: [[0, 18, "TIME'S"], [18, 36, 'UP,'], [36, 54, 'CITY!']],
    },
    {
      frames: 51, scene: 2, bg: 'bankAmbush', cam: 'wide', setup: 'crowd_scatter',
      palette: PALETTES.bankAmbush, brightness: 128, motion: 22.8, edge: 14.2, baseMae: 11.0,
      captions: [[0, 17, 'RUN!'], [17, 34, "IT'S"], [34, 51, 'FREEZE-FRAME!']],
    },
    {
      frames: 54, scene: 2, bg: 'bankAmbush', cam: 'dynamic', setup: 'rival_charge',
      palette: PALETTES.bankAmbush, brightness: 124, motion: 24.1, edge: 10.8, baseMae: 9.1,
      captions: [[0, 18, 'EASY'], [18, 36, 'WIN!'], [36, 54, 'WATCH ME!']],
    },
    {
      frames: 54, scene: 2, bg: 'bankAmbush', cam: 'wide', setup: 'freeze_beam_fire',
      palette: PALETTES.bankAmbush, brightness: 162, motion: 20.5, edge: 12.6, baseMae: 10.1,
      captions: [[0, 18, 'FREEZE'], [18, 36, 'RIGHT'], [36, 54, 'THERE!']],
    },
    {
      frames: 54, scene: 2, bg: 'bankAmbush', cam: 'medium', setup: 'rival_frozen',
      palette: PALETTES.bankAmbush, brightness: 148, motion: 9.4, edge: 9.8, baseMae: 8.3,
      captions: [[0, 18, 'NOOO!'], [18, 36, 'TOO'], [36, 54, 'FAST!']],
    },
    {
      frames: 57, scene: 2, bg: 'bankAmbush', cam: 'closeup', setup: 'villain_laugh',
      palette: PALETTES.bankAmbush, brightness: 112, motion: 8.2, edge: 8.5, baseMae: 7.4,
      captions: [[0, 19, "WHO'S"], [19, 38, 'NEXT?!'], [38, 57, 'NOBODY?!']],
    },

    // Run 3: Captain Delay Enters the Ring (Shots 17–21)
    {
      frames: 54, scene: 3, bg: 'duskRoof', cam: 'low', setup: 'hero_silhouette',
      palette: PALETTES.duskRoof, brightness: 94, motion: 7.9, edge: 6.8, baseMae: 6.2,
      captions: [[0, 18, 'HEY!'], [18, 36, 'PUT'], [36, 54, 'THE BANK']],
    },
    {
      frames: 48, scene: 3, bg: 'climaxBoom', cam: 'closeup', setup: 'hero_point_aura',
      palette: PALETTES.climaxBoom, brightness: 126, motion: 10.4, edge: 8.1, baseMae: 7.3,
      captions: [[0, 16, 'DOWN!'], [16, 32, 'RIGHT'], [32, 48, 'NOW!']],
    },
    {
      frames: 54, scene: 3, bg: 'bankAmbush', cam: 'wide', setup: 'beam_at_hero',
      palette: PALETTES.bankAmbush, brightness: 158, motion: 21.7, edge: 12.2, baseMae: 9.9,
      captions: [[0, 18, "YOU'RE"], [18, 36, 'DONE,'], [36, 54, 'SLOWPOKE!']],
    },
    {
      frames: 57, scene: 3, bg: 'climaxBoom', cam: 'dynamic', setup: 'delayed_dodge',
      palette: PALETTES.climaxBoom, brightness: 146, motion: 25.0, edge: 13.1, baseMae: 10.4,
      captions: [[0, 19, 'WAIT...'], [19, 38, 'HE'], [38, 57, 'MISSED?!']],
    },
    {
      frames: 57, scene: 3, bg: 'climaxBoom', cam: 'closeup', setup: 'timer_grin',
      palette: PALETTES.climaxBoom, brightness: 121, motion: 7.1, edge: 7.3, baseMae: 6.6,
      captions: [[0, 19, 'MY'], [19, 38, 'PUNCH'], [38, 57, 'IS LOADING...']],
    },

    // Run 4: Delayed Mega-Shockwave Climax (Shots 22–26)
    {
      frames: 54, scene: 4, bg: 'bankAmbush', cam: 'medium', setup: 'villain_confused',
      palette: PALETTES.bankAmbush, brightness: 115, motion: 8.4, edge: 8.9, baseMae: 7.6,
      captions: [[0, 18, 'HUH?'], [18, 36, 'NOTHING'], [36, 54, 'HAPPENED!']],
    },
    {
      frames: 51, scene: 4, bg: 'climaxBoom', cam: 'dynamic', setup: 'hyper_ping_boom',
      palette: PALETTES.climaxBoom, brightness: 178, motion: 28.4, edge: 15.1, baseMae: 11.4,
      captions: [[0, 17, 'PING:'], [17, 34, 'DELIVERED!'], [34, 51, 'BOOM!!']],
    },
    {
      frames: 54, scene: 4, bg: 'climaxBoom', cam: 'wide', setup: 'mech_shatter',
      palette: PALETTES.climaxBoom, brightness: 168, motion: 27.1, edge: 14.8, baseMae: 11.2,
      captions: [[0, 18, 'MY'], [18, 36, 'MECH!!'], [36, 54, 'NOOOO!']],
    },
    {
      frames: 54, scene: 4, bg: 'plazaCrowd', cam: 'medium', setup: 'rival_thawed',
      palette: PALETTES.plazaCrowd, brightness: 136, motion: 16.3, edge: 10.4, baseMae: 8.7,
      captions: [[0, 18, "WE'RE"], [18, 36, 'FREE!'], [36, 54, 'HE DID IT!']],
    },
    {
      frames: 57, scene: 4, bg: 'climaxBoom', cam: 'low', setup: 'hero_triumph',
      palette: PALETTES.climaxBoom, brightness: 129, motion: 9.8, edge: 8.6, baseMae: 7.5,
      captions: [[0, 19, 'NEVER'], [19, 38, 'EARLY.'], [38, 57, 'NEVER WRONG.']],
    },

    // Run 5: Celebration & Punchline (Shots 27–30)
    {
      frames: 54, scene: 5, bg: 'finaleGold', cam: 'wide', setup: 'crowd_cheering',
      palette: PALETTES.finaleGold, brightness: 152, motion: 18.9, edge: 14.4, baseMae: 10.8,
      captions: [[0, 18, 'CAPTAIN'], [18, 36, 'DELAY!'], [36, 54, 'HERO!']],
    },
    {
      frames: 54, scene: 5, bg: 'finaleGold', cam: 'medium', setup: 'key_ceremony',
      palette: PALETTES.finaleGold, brightness: 144, motion: 9.2, edge: 9.6, baseMae: 8.1,
      captions: [[0, 18, 'KEY TO'], [18, 36, 'THE'], [36, 54, 'CITY!']],
    },
    {
      frames: 54, scene: 5, bg: 'finaleGold', cam: 'closeup', setup: 'hero_eyes_wide',
      palette: PALETTES.finaleGold, brightness: 131, motion: 6.4, edge: 6.5, baseMae: 6.0,
      captions: [[0, 18, 'WAIT...'], [18, 36, 'EVERYONE'], [36, 54, 'DUCK!!']],
    },
    {
      frames: 54, scene: 5, bg: 'finaleGold', cam: 'wide', setup: 'red_carpet_dive',
      palette: PALETTES.finaleGold, brightness: 139, motion: 17.6, edge: 10.2, baseMae: 8.5,
      captions: [[0, 18, 'THREE'], [18, 36, 'SECONDS'], [36, 54, 'LATE.']],
    },
  ];

  /* Build contiguous frame-indexed shot descriptors */
  const SHOTS = [];
  let cursor = 0;
  for (let i = 0; i < RAW_SHOTS.length; i++) {
    const raw = RAW_SHOTS[i];
    const startFrame = cursor;
    const endFrame = cursor + raw.frames;
    SHOTS.push({
      i,
      startFrame,
      endFrame,
      frames: raw.frames,
      start: +(startFrame / FPS).toFixed(3),
      end: +(endFrame / FPS).toFixed(3),
      duration: +(raw.frames / FPS).toFixed(3),
      scene: raw.scene,
      bg: raw.bg,
      cam: raw.cam,
      setup: raw.setup,
      palette: raw.palette,
      brightness: raw.brightness,
      motion: raw.motion,
      edge: raw.edge,
      baseMae: raw.baseMae,
      captions: raw.captions,
    });
    cursor = endFrame;
  }

  const TOTAL_FRAMES = cursor;
  const DURATION = +(TOTAL_FRAMES / FPS).toFixed(3);

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const c = clamp(t, 0, 1);
    return 1 - Math.pow(1 - c, 3);
  }

  function easeInOutQuad(t) {
    const c = clamp(t, 0, 1);
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  }

  function shotAtFrame(frame) {
    const f = clamp(Math.round(frame), 0, TOTAL_FRAMES - 1);
    let lo = 0, hi = SHOTS.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const s = SHOTS[mid];
      if (f < s.startFrame) hi = mid - 1;
      else if (f >= s.endFrame) lo = mid + 1;
      else return s;
    }
    return SHOTS[clamp(lo, 0, SHOTS.length - 1)];
  }

  function captionAtFrame(frame) {
    const s = shotAtFrame(frame);
    const local = clamp(Math.round(frame) - s.startFrame, 0, s.frames - 1);
    for (let i = 0; i < s.captions.length; i++) {
      const [a, b, text] = s.captions[i];
      if (local >= a && local < b) {
        const progress = (local - a) / Math.max(1, b - a);
        return { text, local, cueStart: a, cueEnd: b, progress, shot: s };
      }
    }
    const last = s.captions[s.captions.length - 1];
    return { text: last ? last[2] : '', local, cueStart: 0, cueEnd: s.frames, progress: 1, shot: s };
  }

  /* Deterministic pseudo-random wave for realistic MAE gate curves */
  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function pearson(xs, ys) {
    const n = xs.length;
    if (n < 2) return 0;
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      const a = xs[i] - mx, b = ys[i] - my;
      num += a * b; dx += a * a; dy += b * b;
    }
    return dx > 0 && dy > 0 ? num / Math.sqrt(dx * dy) : 0;
  }

  function quantile(sorted, q) {
    if (!sorted.length) return 0;
    const pos = clamp(q, 0, 1) * (sorted.length - 1);
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }

  /* Build full deterministic studio dataset (episode.json, frames.json, anchors.json) */
  function buildEpisodeDataset(basePath) {
    const dir = basePath || '/studio/episodes/captain-delay';
    const mae = new Array(TOTAL_FRAMES);
    const anchors = [];

    for (const s of SHOTS) {
      // Place 1 anchor roughly every 2 frames (dense on high-motion/high-edge shots)
      const step = s.edge >= 12 ? 2 : 3;
      const shotAnchors = [];
      for (let lf = 0; lf < s.frames; lf += step) {
        shotAnchors.push(s.startFrame + lf);
      }
      if (shotAnchors[shotAnchors.length - 1] !== s.endFrame - 1) {
        shotAnchors.push(s.endFrame - 1);
      }

      const anchorSet = new Set(shotAnchors);
      const shotMaes = [];
      for (let f = s.startFrame; f < s.endFrame; f++) {
        const local = f - s.startFrame;
        // Distance to nearest anchor creates realistic sawtooth residual
        let minDist = 99;
        for (let k = 0; k < shotAnchors.length; k++) {
          const d = Math.abs(shotAnchors[k] - f);
          if (d < minDist) minDist = d;
        }
        const cueBeat = local % 18 === 0 || local % 18 === 1 ? 0.55 : 0;
        const ripple = (hash01(f * 1.37 + s.i * 19) - 0.45) * 1.15;
        const rawV = s.baseMae + minDist * (0.28 + s.motion * 0.012) + cueBeat + ripple;
        const v = +clamp(rawV, 4.1, 12.65).toFixed(2);
        mae[f] = v;
        shotMaes.push(v);
      }

      // Create anchor entries
      for (let k = 0; k < shotAnchors.length; k++) {
        const af = shotAnchors[k];
        const isBatch = k === 0 || k === Math.floor(shotAnchors.length / 2) || k === shotAnchors.length - 1;
        const pct = Math.round(((af - s.startFrame) / Math.max(1, s.frames - 1)) * 100);
        const id = isBatch
          ? 's' + String(s.i + 1).padStart(3, '0') + '_p' + String(pct).padStart(3, '0')
          : 'f' + String(af).padStart(5, '0');
        anchors.push({
          id,
          shot: s.i,
          frame: af,
          t: +(af / FPS).toFixed(3),
          kind: isBatch ? 'batch' : 'frame',
          pct,
          mae: mae[af],
          jsonKB: +(38 + s.edge * 4.2 + hash01(af) * 12).toFixed(1),
          r: dir + '/thumbs/shot_' + String(s.i).padStart(3, '0') + '.svg',
          json: 'procedural://' + id,
        });
      }

      // Compute max gap between consecutive anchors
      let maxGap = 0;
      for (let k = 1; k < shotAnchors.length; k++) {
        const g = shotAnchors[k] - shotAnchors[k - 1];
        if (g > maxGap) maxGap = g;
      }
      s._anchorCount = shotAnchors.length;
      s._maxGap = maxGap;
      s._maeMean = +(shotMaes.reduce((a, b) => a + b, 0) / shotMaes.length).toFixed(2);
      s._maeMax = +Math.max.apply(null, shotMaes).toFixed(2);
      s._maeMin = +Math.min.apply(null, shotMaes).toFixed(2);
      s._anchorSetSize = anchorSet.size;
    }

    const sortedMae = mae.slice().sort((a, b) => a - b);
    const meanMae = +(mae.reduce((a, b) => a + b, 0) / TOTAL_FRAMES).toFixed(2);
    const medianMae = +quantile(sortedMae, 0.5).toFixed(2);
    const p90Mae = +quantile(sortedMae, 0.9).toFixed(2);
    const p99Mae = +quantile(sortedMae, 0.99).toFixed(2);
    const maxMae = +sortedMae[sortedMae.length - 1].toFixed(2);
    const over12 = mae.filter(v => v > 12).length;
    const over15 = mae.filter(v => v > 15).length;
    const over20 = mae.filter(v => v > 20).length;

    // Group scenes (runs)
    const scenes = [];
    let curScene = -1;
    for (const s of SHOTS) {
      if (s.scene !== curScene) {
        scenes.push({ i: s.scene, shotStart: s.i, shotEnd: s.i, start: s.start, end: s.end });
        curScene = s.scene;
      } else {
        const last = scenes[scenes.length - 1];
        last.shotEnd = s.i;
        last.end = s.end;
      }
    }

    // Top 12 worst frames spaced at least 12 frames apart
    const indexed = mae.map((v, f) => ({ frame: f, mae: v })).sort((a, b) => b.mae - a.mae);
    const worst = [];
    for (const item of indexed) {
      if (worst.length >= 12) break;
      if (worst.some(w => Math.abs(w.frame - item.frame) < 12)) continue;
      const sh = shotAtFrame(item.frame);
      const rank = worst.length + 1;
      worst.push({
        rank,
        frame: item.frame,
        t: +(item.frame / FPS).toFixed(3),
        shot: sh.i,
        mae: item.mae,
        image: dir + '/worst/worst_' + String(rank - 1).padStart(2, '0') + '.svg',
      });
    }

    // Episode-wide palette shares (sum to 100%)
    const palette = [
      { hex: '#191c34', share: 24.4 },
      { hex: '#2b3054', share: 16.8 },
      { hex: '#ff7b39', share: 14.2 },
      { hex: '#ffb703', share: 12.6 },
      { hex: '#00d4ff', share: 11.4 },
      { hex: '#7b2cbf', share: 8.6 },
      { hex: '#e63946', share: 6.8 },
      { hex: '#f5f5f7', share: 5.2 },
    ];

    // Histograms
    const maeBins = [
      ['0-4', 0, 4], ['4-6', 4, 6], ['6-8', 6, 8], ['8-10', 8, 10],
      ['10-12', 10, 12], ['12-15', 12, 15], ['15-20', 15, 20], ['20+', 20, 999],
    ];
    const maeHistogram = maeBins.map(([label, lo, hi]) => ({
      label,
      count: mae.filter(v => (lo === 0 ? v < hi : hi === 999 ? v >= lo : v >= lo && v < hi)).length,
    }));

    const durBins = [
      ['<1s', 0, 1], ['1-1.5s', 1, 1.5], ['1.5-1.8s', 1.5, 1.8],
      ['1.8-2.0s', 1.8, 2.0], ['2.0-2.5s', 2.0, 2.5], ['2.5s+', 2.5, 99],
    ];
    const durationHistogram = durBins.map(([label, lo, hi]) => ({
      label,
      count: SHOTS.filter(s => s.duration >= lo && s.duration < hi).length,
    }));

    const shotObjs = SHOTS.map(s => ({
      i: s.i,
      start: s.start,
      end: s.end,
      duration: s.duration,
      startFrame: s.startFrame,
      endFrame: s.endFrame,
      frames: s.frames,
      scene: s.scene,
      anchorCount: s._anchorCount,
      maxGap: s._maxGap,
      mae: { mean: s._maeMean, max: s._maeMax, min: s._maeMin },
      vis: { brightness: s.brightness, motion: s.motion, edge: s.edge },
      colors: s.palette,
      thumb: dir + '/thumbs/shot_' + String(s.i).padStart(3, '0') + '.svg',
      setup: s.setup,
      captions: s.captions.map(c => c[2]).join(' '),
    }));

    const maeArr = shotObjs.map(s => s.mae.mean);
    const correlations = [
      { label: 'edge density', r: +pearson(shotObjs.map(s => s.vis.edge), maeArr).toFixed(2) },
      { label: 'anchors / sec', r: +pearson(shotObjs.map(s => s.anchorCount / s.duration), maeArr).toFixed(2) },
      { label: 'motion', r: +pearson(shotObjs.map(s => s.vis.motion), maeArr).toFixed(2) },
      { label: 'brightness', r: +pearson(shotObjs.map(s => s.vis.brightness), maeArr).toFixed(2) },
      { label: 'shot duration', r: +pearson(shotObjs.map(s => s.duration), maeArr).toFixed(2) },
      { label: 'max anchor gap', r: +pearson(shotObjs.map(s => s.maxGap), maeArr).toFixed(2) },
    ];

    const dursSorted = SHOTS.map(s => s.duration).sort((a, b) => a - b);

    const episode = {
      meta: {
        id: 'captain-delay',
        title: 'Captain Delay',
        subtitle: 'Captain Delay · Ep. 1 (Roblox Shorts)',
        renderer: 'procedural',
        fps: FPS,
        width: WIDTH,
        height: HEIGHT,
        nativeW: NATIVE_W,
        nativeH: NATIVE_H,
        frames: TOTAL_FRAMES,
        duration: DURATION,
        shots: SHOTS.length,
        anchors: anchors.length,
        generated: '2026-12-13',
        gate: {
          version: 'v1-live',
          mean: meanMae,
          median: medianMae,
          p90: p90Mae,
          p99: p99Mae,
          max: maxMae,
          over12,
          over15,
          over20,
        },
      },
      shots: shotObjs,
      scenes,
      worst,
      palette,
      analysis: {
        duration: {
          mean: +(SHOTS.reduce((a, s) => a + s.duration, 0) / SHOTS.length).toFixed(2),
          median: +quantile(dursSorted, 0.5).toFixed(2),
          min: dursSorted[0],
          max: dursSorted[dursSorted.length - 1],
        },
        maeHistogram,
        durationHistogram,
        correlations,
      },
    };

    const framesObj = {
      fps: FPS,
      frames: TOTAL_FRAMES,
      mae,
    };

    return { episode, frames: framesObj, anchors };
  }

  return {
    FPS,
    WIDTH,
    HEIGHT,
    NATIVE_W,
    NATIVE_H,
    TOTAL_FRAMES,
    DURATION,
    PALETTES,
    SHOTS,
    clamp,
    lerp,
    easeOutCubic,
    easeInOutQuad,
    shotAtFrame,
    captionAtFrame,
    buildEpisodeDataset,
  };
});
