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
