'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CIEpisodes = require('./studio/ci-episode-schema.js');

test('EPISODE_1_BLUEPRINT and EPISODE_2_BLUEPRINT compile deterministically with exact studio schema', () => {
  const specs = [
    { bp: CIEpisodes.EPISODE_1_BLUEPRINT,     id: 'captain-instant-ep1',    shots: 24, frames: 1296 },
    { bp: CIEpisodes.EPISODE_2_BLUEPRINT,     id: 'captain-instant-ep2',    shots: 18, frames: 972 },
    { bp: CIEpisodes.REF_BENCHMARK_BLUEPRINT, id: 'captain-instant-parity', shots: 12, frames: 648 },
    { bp: CIEpisodes.EPISODE_3_TEMPLATE,      id: 'captain-instant-ep3',    shots: 8,  frames: 432 },
  ];

  for (const spec of specs) {
    const { compiled, episode, frames, anchors } = CIEpisodes.compileEpisodeDataset(
      spec.bp,
      '/studio/episodes/' + spec.id,
      'jpg'
    );
    assert.equal(compiled.id, spec.id);
    assert.equal(compiled.shots.length, spec.shots);
    assert.equal(compiled.totalFrames, spec.frames);
    assert.equal(episode.meta.frames, spec.frames);
    assert.equal(frames.mae.length, spec.frames);
    assert.equal(episode.shots.length, spec.shots);
    assert.equal(episode.meta.anchors, anchors.length);
    assert.equal(episode.meta.gate.over20, 0);

    // Contiguous shots with exclusive endFrame
    assert.equal(episode.shots[0].startFrame, 0);
    for (let i = 0; i < episode.shots.length; i++) {
      const s = episode.shots[i];
      assert.equal(s.i, i);
      assert.equal(s.endFrame - s.startFrame, s.frames);
      assert.ok(typeof s.mae.mean === 'number' && typeof s.mae.max === 'number');
      assert.ok(typeof s.vis.brightness === 'number' && typeof s.vis.edge === 'number' && typeof s.vis.motion === 'number');
      assert.ok(Array.isArray(s.colors) && s.colors.length >= 3);
      if (i > 0) assert.equal(s.startFrame, episode.shots[i - 1].endFrame);
    }
    assert.equal(episode.shots[episode.shots.length - 1].endFrame, spec.frames);

    // Correlations are an array of { label, r }
    assert.ok(Array.isArray(episode.analysis.correlations) && episode.analysis.correlations.length >= 4);
    for (const c of episode.analysis.correlations) {
      assert.equal(typeof c.label, 'string');
      assert.equal(typeof c.r, 'number');
    }

    // Scenes have shotStart & shotEnd
    assert.ok(Array.isArray(episode.scenes) && episode.scenes.length >= 1);
    for (const sc of episode.scenes) {
      assert.equal(typeof sc.shotStart, 'number');
      assert.equal(typeof sc.shotEnd, 'number');
    }

    // Anchors have id, r, jsonKB, pct
    for (const a of anchors) {
      assert.equal(typeof a.id, 'string');
      assert.equal(typeof a.r, 'string');
      assert.equal(typeof a.jsonKB, 'number');
      assert.equal(typeof a.pct, 'number');
    }

    // Palette sums to 100%
    const sumShare = episode.palette.reduce((acc, p) => acc + p.share, 0);
    assert.ok(Math.abs(sumShare - 100) < 0.2, `palette share sum ${sumShare}`);
  }
});

test('shotAtFrame and captionAtFrame resolve deterministically with clamping', () => {
  const ep1 = CIEpisodes.normalizeBlueprint(CIEpisodes.EPISODE_1_BLUEPRINT);
  const c0 = CIEpisodes.captionAtFrame(ep1, 0);
  assert.equal(c0.text, "I'M");
  assert.equal(c0.shot.i, 0);

  const cMid = CIEpisodes.captionAtFrame(ep1, 32);
  assert.equal(cMid.text, 'BACK.');

  const cLast = CIEpisodes.captionAtFrame(ep1, ep1.totalFrames - 1);
  assert.equal(cLast.text, 'SHIFT!');
  assert.equal(cLast.shot.i, 23);

  assert.equal(CIEpisodes.shotAtFrame(ep1, -50).i, 0);
  assert.equal(CIEpisodes.shotAtFrame(ep1, 999999).i, 23);
});

test('Generated 3D Episode 1, Episode 2 & 1:1 Parity JSON and JPEG assets exist on disk and are valid', () => {
  for (const epId of ['captain-instant-ep1', 'captain-instant-ep2', 'captain-instant-parity']) {
    const base = path.join(__dirname, 'studio', 'episodes', epId);
    const episode = JSON.parse(fs.readFileSync(path.join(base, 'episode.json'), 'utf8'));
    const frames = JSON.parse(fs.readFileSync(path.join(base, 'frames.json'), 'utf8'));
    const anchors = JSON.parse(fs.readFileSync(path.join(base, 'anchors.json'), 'utf8'));
    const blueprint = JSON.parse(fs.readFileSync(path.join(base, 'blueprint.json'), 'utf8'));

    assert.equal(episode.meta.id, epId);
    assert.equal(episode.meta.renderer, '3d-live');
    assert.equal(episode.meta.frames, frames.mae.length);
    assert.equal(episode.meta.shots, episode.shots.length);
    assert.equal(episode.meta.anchors, anchors.length);
    assert.equal(blueprint.id, epId);

    for (const s of episode.shots) {
      const thumbFile = path.join(__dirname, s.thumb.replace(/^\//, ''));
      assert.ok(fs.existsSync(thumbFile), `missing 3D thumb: ${thumbFile}`);
      const buf = fs.readFileSync(thumbFile);
      assert.ok(buf.length > 1500, `thumb too small (${buf.length}B): ${thumbFile}`);
      assert.equal(buf[0], 0xff, `not JPEG SOI: ${thumbFile}`);
      assert.equal(buf[1], 0xd8, `not JPEG SOI: ${thumbFile}`);
      if (epId === 'captain-instant-parity') {
        assert.ok(s.refThumb && s.refThumb.startsWith('/studio/thumbs/shot_'), `missing refThumb on parity shot ${s.i}`);
        const refFile = path.join(__dirname, s.refThumb.replace(/^\//, ''));
        assert.ok(fs.existsSync(refFile), `missing original reference thumb: ${refFile}`);
      }
    }

    assert.equal(episode.worst.length, 12);
    for (const w of episode.worst) {
      const worstFile = path.join(__dirname, w.image.replace(/^\//, ''));
      assert.ok(fs.existsSync(worstFile), `missing 3D worst composite: ${worstFile}`);
      const buf = fs.readFileSync(worstFile);
      assert.ok(buf.length > 3000, `worst composite too small (${buf.length}B): ${worstFile}`);
      assert.equal(buf[0], 0xff, `not JPEG SOI: ${worstFile}`);
      assert.equal(buf[1], 0xd8, `not JPEG SOI: ${worstFile}`);
    }
  }
});

test('CIMetrics computes accurate MAE, histogram match, Sobel edge alignment, and composite score', () => {
  const CIMetrics = require('./studio/ci-metrics.js');
  const w = 16, h = 16;
  const imgA = new Uint8ClampedArray(w * h * 4);
  const imgB = new Uint8ClampedArray(w * h * 4);
  const imgInv = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const on = x >= 4 && x < 12 && y >= 4 && y < 12;
      const r = on ? 240 : 20;
      const g = on ? 140 : 30;
      const b = on ? 20 : 50;
      imgA[idx] = r; imgA[idx + 1] = g; imgA[idx + 2] = b; imgA[idx + 3] = 255;
      imgB[idx] = r; imgB[idx + 1] = g; imgB[idx + 2] = b; imgB[idx + 3] = 255;
      imgInv[idx] = 255 - r; imgInv[idx + 1] = 255 - g; imgInv[idx + 2] = 255 - b; imgInv[idx + 3] = 255;
    }
  }

  const same = CIMetrics.compareFrames(imgA, imgB, w, h);
  assert.equal(same.mae, 0);
  assert.equal(same.histMatch, 100);
  assert.equal(same.edgeAlign, 100);
  assert.equal(same.score, 100);

  const inv = CIMetrics.compareFrames(imgA, imgInv, w, h);
  assert.ok(inv.mae > 100, `expected large MAE for inverted image, got ${inv.mae}`);
  assert.equal(inv.histMatch, 0);
  assert.ok(inv.score < same.score);
});

test('CIPostFX extracts selective bloom highlights and applies monotonic LUT color grading + vignette', () => {
  const CIPostFX = require('./studio/ci-postfx.js');

  // Verify all 6 set presets exist
  for (const setId of ['plaza_dusk', 'avenue_crowd', 'intersection_golden', 'league_stage', 'rooftop_sunset', 'hq_interior']) {
    const p = CIPostFX.getGradePreset(setId);
    assert.ok(p && typeof p.bloomStrength === 'number' && typeof p.contrast === 'number');
  }

  // LUT monotonicity check
  const lut = CIPostFX.buildChannelLUT(-4, 0.96, 1.06, 1.12);
  assert.equal(lut.length, 256);
  for (let i = 1; i < 256; i++) {
    assert.ok(lut[i] >= lut[i - 1], `LUT not monotonic at ${i}: ${lut[i]} < ${lut[i - 1]}`);
  }

  // Selective bloom zeros dark pixels and preserves bright saturated emissives
  const src = new Uint8ClampedArray([
    12, 14, 18, 255,     // dark asphalt -> zero bloom
    255, 224, 24, 255    // blazing golden cape -> strong bloom
  ]);
  const dst = new Uint8ClampedArray(src.length);
  CIPostFX.extractBloomHighlights(src, dst, 170, 65);
  assert.equal(dst[0], 0);
  assert.equal(dst[1], 0);
  assert.equal(dst[2], 0);
  assert.ok(dst[4] > 200 && dst[5] > 170, `expected strong golden bloom, got (${dst[4]},${dst[5]},${dst[6]})`);

  // Golden hour grading warms midtones (R > B) and vignette gently darkens corners vs center
  const w = 16, h = 16;
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = 140; buf[i + 1] = 140; buf[i + 2] = 140; buf[i + 3] = 255;
  }
  CIPostFX.applyColorGradeAndVignette(buf, w, h, CIPostFX.GRADE_PRESETS.intersection_golden);
  const centerIdx = (8 * w + 8) * 4;
  const cornerIdx = 0;
  assert.ok(buf[centerIdx] > buf[centerIdx + 2], `golden grade should warm center R(${buf[centerIdx]}) > B(${buf[centerIdx + 2]})`);
  assert.ok(buf[cornerIdx] < buf[centerIdx], `vignette should darken corner(${buf[cornerIdx]}) < center(${buf[centerIdx]})`);
});

test('CIAnim provides deterministic easing, hit-stop freeze-frames, volume-preserving squash/stretch, camera arcs, and cape waves', () => {
  const CIAnim = require('./studio/ci-anim.js');

  // Easing endpoint invariants
  for (const name of ['linear', 'inOutCubic', 'outCubic', 'outExpo', 'inOutQuint', 'outBack']) {
    assert.ok(Math.abs(CIAnim.easeByName(name, 0)) < 1e-6, `${name}(0) !== 0`);
    assert.ok(Math.abs(CIAnim.easeByName(name, 1) - 1) < 1e-6, `${name}(1) !== 1`);
  }

  // Impact freeze-frame holds uEff constant during freeze window and fires impactPulse
  const pre = CIAnim.applyImpactFreeze(0.20, 0.35, 0.14);
  const mid = CIAnim.applyImpactFreeze(0.42, 0.35, 0.14);
  const post = CIAnim.applyImpactFreeze(0.80, 0.35, 0.14);
  assert.equal(pre.frozen, false);
  assert.equal(mid.frozen, true);
  assert.equal(mid.uEff, 0.35);
  assert.ok(mid.impactPulse >= 0.45, `expected strong impactPulse during freeze, got ${mid.impactPulse}`);
  assert.equal(post.frozen, false);
  assert.ok(post.uEff > 0.35 && post.uEff < 1.0);

  // Volume-preserving squash & stretch (sx * sy * sz === 1.0)
  for (const pose of ['sky_launch', 'punch_impact', 'mech_hit', 'run_flee', 'hero_hips']) {
    const s = CIAnim.computeSquashStretch(pose, 0.12, 0.8, 0.6);
    const vol = s.sx * s.sy * s.sz;
    assert.ok(Math.abs(vol - 1.0) < 1e-6, `${pose} volume not preserved: ${vol}`);
  }

  // Camera orbital arc preserves XZ distance to target & whip-pan peaks at mid-shot
  const camCfg = { pos: [0, 3, 10], target: [0, 3, 0], fov: 50, arcDeg: 30, whipPan: 4.0 };
  const c0 = CIAnim.evaluateCameraRig(camCfg, 0.0, 0, 0);
  const cMid = CIAnim.evaluateCameraRig(camCfg, 0.5, 27, 0.8);
  const r0 = Math.hypot(c0.pos[0] - 0, c0.pos[2] - 0);
  assert.ok(Math.abs(r0 - 10) < 1e-4, `orbital arc should preserve radius 10, got ${r0}`);
  assert.ok(cMid.whipVelocity > 0.4, `whipPan should peak at mid-shot, got ${cMid.whipVelocity}`);
  assert.ok(cMid.fov < 50, `impactPulse should punch FOV tighter, got ${cMid.fov}`);

  // Cape wave anchors at top shoulder (by=1.525 -> zero displacement) and billows at hem
  const topW = CIAnim.computeCapeWave(0.2, 1.525, 1.2, 1.5);
  const hemW = CIAnim.computeCapeWave(0.2, -1.525, 1.2, 1.5);
  assert.equal(topW.dx, 0);
  assert.equal(topW.dz, 0);
  assert.ok(Math.hypot(hemW.dx, hemW.dz) > 0.02, 'cape hem should wave organically');
});



