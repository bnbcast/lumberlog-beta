/* TRACED STUDIO — engine
   Multi-episode registry + 1:1 Three.js 3D Captain Instant engine (Ep. 1, Ep. 2,
   and live custom Blueprint episodes) + synchronized archive video playback
   + live Diff x3 + vector plate JSON rendering + inspector + PNG export. */
const Studio = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtTime = t => {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return String(m).padStart(2, '0') + ':' + s.toFixed(3).padStart(6, '0');
  };
  const fmtShort = t => {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + s.toFixed(2).padStart(5, '0');
  };

  const state = {
    episodes: [],
    episodeCfg: null,
    episodeId: 'captain-instant-ep1',
    rawBlueprint: null,
    compiledBlueprint: null,
    fps: 30,
    data: null, frames: null, anchors: [], anchorsByShot: new Map(),
    cur: 0, shot: null, anchor: null, mode: 'final', playing: false, still: false,
    vector: false, ready: false, seekToken: 0, urlTimer: 0, shotRows: [],
    missingMedia: { ref: false, final: false, diff: false },
  };
  const el = {};
  let refVid, finVid, diffVid;
  let refCanvas, finCanvas, diffCanvas;
  let plateCanvas, plateCtx;
  const fallbackEls = {};

  function isProcedural() {
    return Boolean(state.episodeCfg && state.episodeCfg.renderer === '3d-live' && state.compiledBlueprint && window.CIWorld3D);
  }

  function waitForWorld3D(ms) {
    if (window.CIWorld3D) return Promise.resolve(true);
    return new Promise(resolve => {
      let done = false;
      const finish = ok => {
        if (done) return;
        done = true;
        clearTimeout(tim);
        window.removeEventListener('ci-world-3d-ready', onReady);
        resolve(ok);
      };
      const onReady = () => finish(true);
      const tim = setTimeout(() => finish(Boolean(window.CIWorld3D)), ms || 8000);
      window.addEventListener('ci-world-3d-ready', onReady, { once: true });
    });
  }

  /* ---------- data ---------- */
  async function loadJSON(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(url + ' -> ' + r.status);
    return r.json();
  }

  function shotAtFrame(f) {
    const shots = state.data.shots;
    let lo = 0, hi = shots.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const s = shots[mid];
      if (f < s.startFrame) hi = mid - 1;
      else if (f >= s.endFrame) lo = mid + 1;
      else return s;
    }
    return shots[clamp(lo, 0, shots.length - 1)];
  }

  function anchorsForShot(i) { return state.anchorsByShot.get(i) || []; }

  function nearestAnchor(f) {
    const s = shotAtFrame(f);
    const list = anchorsForShot(s.i);
    if (!list.length) return null;
    let best = list[0], bd = Math.abs(best.frame - f);
    for (let i = 1; i < list.length; i++) {
      const d = Math.abs(list[i].frame - f);
      if (d < bd || (d === bd && list[i].frame > best.frame)) { best = list[i]; bd = d; }
    }
    return best;
  }

  /* ---------- 3D live stage rendering ---------- */
  const refImgCache = new Map();
  function getRefThumbImg(src) {
    if (!src) return null;
    let entry = refImgCache.get(src);
    if (!entry) {
      const img = new Image();
      entry = { img, loaded: false };
      img.onload = () => {
        entry.loaded = true;
        if (isProcedural()) renderProceduralFrame();
      };
      img.src = src;
      refImgCache.set(src, entry);
    }
    return entry.loaded ? entry.img : null;
  }

  function drawCoverOnCanvas(cv, img) {
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    const sc = Math.max(w / sw, h / sh);
    const dw = sw * sc, dh = sh * sc;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function renderProceduralFrame() {
    if (!isProcedural()) return;
    const f = state.cur;
    const mode = state.mode;
    const W3 = window.CIWorld3D;
    const bp = state.compiledBlueprint;
    const bpShot = window.CIEpisodes ? window.CIEpisodes.shotAtFrame(bp, f) : null;
    const refThumbSrc = bpShot && bpShot.refThumb ? bpShot.refThumb : '';
    const refImg = refThumbSrc ? getRefThumbImg(refThumbSrc) : null;

    const refTag = document.querySelector('.pane-ref .paneTag');
    const finTag = document.querySelector('.pane-final .paneTag');
    if (refThumbSrc) {
      if (refTag) refTag.textContent = 'ORIGINAL REF VIDEO · 1:1';
      if (finTag) finTag.textContent = 'LIVE 3D ENGINE · 1:1';
    } else {
      if (refTag) refTag.textContent = 'REFERENCE · 1080×1920';
      if (finTag && state.data) finTag.textContent = 'TRACED FINAL · ' + state.data.meta.gate.version;
    }

    if ((mode === 'ref' || mode === 'split') && refCanvas) {
      if (refThumbSrc && refImg) {
        drawCoverOnCanvas(refCanvas, refImg);
      } else {
        W3.renderFrame(refCanvas, bp, f, 'ref');
      }
    }
    if ((mode === 'final' || mode === 'split') && finCanvas) {
      W3.renderFrame(finCanvas, bp, f, refThumbSrc ? 'ref' : 'final');
    }
    if (mode === 'diff' && diffCanvas) {
      if (refThumbSrc && refImg) {
        const w = diffCanvas.width, h = diffCanvas.height;
        const aCv = document.createElement('canvas'); aCv.width = w; aCv.height = h;
        const bCv = document.createElement('canvas'); bCv.width = w; bCv.height = h;
        drawCoverOnCanvas(aCv, refImg);
        W3.renderFrame(bCv, bp, f, 'ref');
        const aData = aCv.getContext('2d').getImageData(0, 0, w, h).data;
        const bData = bCv.getContext('2d').getImageData(0, 0, w, h).data;
        const dCtx = diffCanvas.getContext('2d');
        const outImg = dCtx.createImageData(w, h);
        const d = outImg.data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) {
          const dr = Math.abs(aData[i] - bData[i]);
          const dg = Math.abs(aData[i + 1] - bData[i + 1]);
          const db = Math.abs(aData[i + 2] - bData[i + 2]);
          sum += dr + dg + db;
          d[i] = Math.min(255, dr * 3);
          d[i + 1] = Math.min(255, dg * 3);
          d[i + 2] = Math.min(255, db * 3);
          d[i + 3] = 255;
        }
        dCtx.putImageData(outImg, 0, 0);
        const liveMae = sum / ((w * h) * 3);
        if (el.diffTag) el.diffTag.textContent = 'REF vs 3D DIFF ×3 · MAE ' + liveMae.toFixed(1);
      } else {
        W3.renderFrame(diffCanvas, bp, f, 'diff');
      }
    }
  }

  /* ---------- video ---------- */
  function waitEvent(target, name, ms) {
    return new Promise(resolve => {
      let done = false;
      const finish = v => { if (done) return; done = true; target.removeEventListener(name, on); clearTimeout(tim); resolve(v); };
      const on = () => finish(true);
      const tim = setTimeout(() => finish(false), ms || 2200);
      target.addEventListener(name, on, { once: true });
    });
  }

  async function ensureMeta(v, ms) {
    if (v.readyState >= 1 && isFinite(v.duration)) return true;
    return waitEvent(v, 'loadedmetadata', ms || 6000);
  }

  async function seekVid(v, t) {
    if (isProcedural() || !v || v.error) return false;
    if (!(await ensureMeta(v))) return false;
    if (v.error) return false;
    t = clamp(t, 0, Math.max(0, v.duration - 0.001));
    if (Math.abs(v.currentTime - t) < 0.0007 && v.readyState >= 2) return true;
    return new Promise(resolve => {
      let done = false;
      const finish = ok => {
        if (done) return; done = true;
        clearTimeout(tim); v.removeEventListener('seeked', on); resolve(ok);
      };
      const on = () => { if (Math.abs(v.currentTime - t) < 0.04) finish(true); };
      const tim = setTimeout(() => finish(Math.abs(v.currentTime - t) < 0.04), 2400);
      v.addEventListener('seeked', on);
      try { v.currentTime = t; } catch (e) { finish(false); }
    });
  }

  function needRef() { return state.mode === 'ref' || state.mode === 'split'; }
  function needFin() { return state.mode === 'final' || state.mode === 'split'; }
  function needDiff() { return state.mode === 'diff'; }

  async function seekCurrent() {
    if (isProcedural()) {
      renderProceduralFrame();
      return;
    }
    const token = ++state.seekToken;
    const t = state.cur / state.fps;
    const jobs = [];
    if (needRef()) jobs.push(seekVid(refVid, t));
    if (needFin()) jobs.push(seekVid(finVid, t));
    if (needDiff()) jobs.push(seekVid(diffVid, t));
    if (jobs.length) await Promise.all(jobs);
    if (token !== state.seekToken) return;
  }

  /* ---------- frame / UI ---------- */
  function setFrame(f, opts) {
    opts = opts || {};
    f = clamp(Math.round(f), 0, state.data.meta.frames - 1);
    state.cur = f;
    state.shot = shotAtFrame(f);
    state.anchor = nearestAnchor(f);
    updateUI();
    updatePlate();
    if (isProcedural()) {
      renderProceduralFrame();
    } else if (opts.seek !== false) {
      seekCurrent();
    }
    scheduleURL();
  }

  function seekTo(f) {
    if (state.playing) pause();
    setFrame(f, { seek: true });
  }

  function seekShot(i) {
    const s = state.data.shots[clamp(i, 0, state.data.shots.length - 1)];
    seekTo(s.startFrame);
  }

  function stepFrame(d) {
    if (state.playing) pause();
    setFrame(state.cur + d, { seek: true });
  }

  function prevShot() {
    if (state.playing) pause();
    const s = state.shot;
    if (state.cur > s.startFrame + 2) seekTo(s.startFrame);
    else seekTo(state.data.shots[Math.max(0, s.i - 1)].startFrame);
  }

  function nextShot() {
    if (state.playing) pause();
    const s = state.shot;
    if (s.i + 1 < state.data.shots.length) seekTo(state.data.shots[s.i + 1].startFrame);
  }

  function tier(v) {
    if (v >= 12) return ['bad', 'high'];
    if (v >= 8) return ['mid', 'watch'];
    return ['good', 'excellent'];
  }

  function updateUI() {
    const f = state.cur, s = state.shot, fps = state.fps;
    const mae = state.frames.mae[f];
    el.timeLbl.textContent = fmtTime(f / fps);
    el.tlTime.textContent = fmtTime(f / fps);
    el.frameLbl.textContent = 'frame ' + f + ' / ' + (state.data.meta.frames - 1);
    el.tlFrame.textContent = 'f' + String(f).padStart(4, '0');
    el.shotLbl.textContent = 'SHOT ' + String(s.i + 1).padStart(3, '0') + ' · ' + fmtShort(s.start) + '–' + fmtShort(s.end);
    el.insShotLbl.textContent = 'SHOT ' + String(s.i + 1).padStart(3, '0');

    el.curMae.textContent = mae.toFixed(2);
    const [cls, label] = tier(mae);
    el.curMae.className = 'maeBig ' + cls;
    el.curTier.className = 'tier ' + cls;
    el.curTier.textContent = label;
    el.curTime.textContent = (f / fps).toFixed(3) + ' s';
    el.diffTag.textContent = 'DIFF ×3 · MAE ' + mae.toFixed(2);

    el.shotMean.textContent = s.mae.mean.toFixed(2);
    el.shotMax.textContent = s.mae.max.toFixed(2);
    el.shotAnchors.textContent = s.anchorCount;
    el.shotGap.textContent = s.maxGap + 'f';
    el.shotBright.textContent = s.vis.brightness.toFixed(0);
    el.shotMotion.textContent = s.vis.motion.toFixed(2);
    el.profileSub.textContent = fmtShort(s.start) + '–' + fmtShort(s.end) + ' · ' + s.frames + 'f';
    el.sceneLbl.textContent = 'BLOCK ' + String(Math.floor(s.i / 12) + 1).padStart(2, '0');

    el.swatches.innerHTML = '';
    (s.colors || []).forEach(c => {
      const i = document.createElement('i');
      i.style.background = c;
      i.title = c;
      el.swatches.appendChild(i);
    });

    const a = state.anchor;
    if (a) {
      el.curAnchorDelta.textContent = 'plate Δ ' + (a.frame - f) + 'f';
    } else {
      el.curAnchorDelta.textContent = 'no plate';
    }

    drawShotChart();
    if (!isProcedural()) updateMediaFallbacks();
    if (window.Timeline && Timeline.update) Timeline.update(state);
  }

  function ensureFallbackEl(key, paneSelector, label) {
    if (fallbackEls[key]) return fallbackEls[key];
    const pane = document.querySelector(paneSelector);
    if (!pane) return null;
    const wrap = document.createElement('div');
    wrap.className = 'paneFallback';
    wrap.hidden = true;
    const img = document.createElement('img');
    img.alt = label;
    const note = document.createElement('span');
    note.className = 'paneFallbackNote';
    note.textContent = label;
    wrap.append(img, note);
    pane.appendChild(wrap);
    fallbackEls[key] = { wrap, img, note };
    return fallbackEls[key];
  }

  function updateMediaFallbacks() {
    if (!state.shot || isProcedural()) return;
    const thumb = state.shot.thumb;
    const defs = [
      ['ref', '.pane-ref', 'Reference MP4 not in repo · shot thumbnail preview'],
      ['final', '.pane-final', 'Traced MP4 not in repo · shot thumbnail preview'],
      ['diff', '.pane-diff', 'Diff MP4 not in repo · shot thumbnail preview'],
    ];
    for (const [key, sel, msg] of defs) {
      if (!state.missingMedia[key]) continue;
      const fb = ensureFallbackEl(key, sel, msg);
      if (fb) {
        if (thumb && fb.img.getAttribute('src') !== thumb) fb.img.src = thumb;
        fb.wrap.hidden = false;
      }
    }
  }

  function drawShotChart() {
    const cv = el.shotChart;
    if (!cv || !cv.clientWidth) return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = 64;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const s = state.shot;
    const vals = [];
    for (let f = s.startFrame; f < s.endFrame; f++) vals.push(state.frames.mae[f]);
    const maxY = Math.max(16, Math.ceil(Math.max.apply(null, vals) + 1));
    const X = i => (i / Math.max(1, vals.length - 1)) * w;
    const Y = v => h - 4 - (v / maxY) * (h - 9);

    ctx.strokeStyle = 'rgba(255,255,255,.075)';
    ctx.lineWidth = 1;
    [8, 12].forEach(v => {
      ctx.beginPath(); ctx.moveTo(0, Y(v)); ctx.lineTo(w, Y(v)); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    ctx.beginPath(); ctx.moveTo(0, h - 0.5); ctx.lineTo(w, h - 0.5); ctx.stroke();

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(10,132,255,.28)');
    grad.addColorStop(1, 'rgba(10,132,255,.02)');
    ctx.beginPath();
    ctx.moveTo(0, h);
    vals.forEach((v, i) => ctx.lineTo(X(i), Y(v)));
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = 1.5;
    ctx.beginPath();
    vals.forEach((v, i) => {
      const px = X(i), py = Y(v);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = 'rgba(120,190,255,.92)';
    ctx.stroke();

    vals.forEach((v, i) => {
      if (v >= 12) {
        ctx.beginPath();
        ctx.arc(X(i), Y(v), 1.8, 0, Math.PI * 2);
        ctx.fillStyle = '#ff453a';
        ctx.fill();
      }
    });

    const local = state.cur - s.startFrame;
    const px = X(clamp(local, 0, vals.length - 1));
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
  }

  /* ---------- plate ---------- */
  let lastProcPlateKey = '';
  function renderProceduralPlate(a) {
    if (!isProcedural() || !plateCanvas) return;
    if (state.vector) {
      renderVector(a);
      return;
    }
    const key = state.compiledBlueprint.id + ':' + a.frame;
    const pw = window.CIWorld3D.RENDER_W || 540;
    const ph = window.CIWorld3D.RENDER_H || 960;
    if (lastProcPlateKey !== key || plateCanvas.width !== pw) {
      plateCanvas.width = pw;
      plateCanvas.height = ph;
      window.CIWorld3D.renderFrame(plateCanvas, state.compiledBlueprint, a.frame, 'final');
      lastProcPlateKey = key;
    }
    plateCanvas.style.display = 'block';
    el.plateImg.style.display = 'none';
    el.vectorBadge.hidden = true;
  }

  function updatePlate() {
    const a = nearestAnchor(state.cur);
    state.anchor = a;
    if (!a) {
      el.plateImg.removeAttribute('src');
      el.plateTag.textContent = 'NO PLATE';
      el.anchorName.textContent = '—';
      return;
    }
    el.plateTag.textContent = 'PLATE ' + a.id + ' · f' + a.frame + ' · Δ' + (a.frame - state.cur) + 'f';
    el.anchorName.textContent = a.id;
    el.anchorKind.textContent = (a.kind === 'frame' ? 'per-frame anchor' : 'batch ' + a.pct + '%') +
      ' · ' + fmtShort(a.t) + ' · ' + a.jsonKB + ' KB';
    el.anchorMae.textContent = a.mae == null ? 'MAE —' : 'plate MAE ' + a.mae.toFixed(2) + ' @ f' + a.frame;
    el.anchorThumb.dataset.fallback = '0';
    if (el.anchorThumb.getAttribute('src') !== a.r) el.anchorThumb.src = a.r;
    el.anchorGap.textContent = 'Δ ' + Math.abs(a.frame - state.cur) + 'f';
    el.curAnchorDelta.textContent = 'plate Δ ' + (a.frame - state.cur) + 'f';

    if (isProcedural()) {
      if (state.mode === 'plate') renderProceduralPlate(a);
      return;
    }

    el.plateImg.dataset.fallback = '0';
    el.plateImg.src = a.r;
    el.plateImg.style.display = state.vector ? 'none' : 'block';
    if (plateCanvas) plateCanvas.style.display = state.vector ? 'block' : 'none';
    el.vectorBadge.hidden = !state.vector;
    if (state.vector && state.mode === 'plate' && state.vectorId !== a.id) renderVector(a);
  }

  async function renderVector(a) {
    try {
      const d = (isProcedural() && String(a.json || '').startsWith('procedural://'))
        ? window.CIWorld3D.buildPlateVectorJSON(state.compiledBlueprint, a.frame)
        : await loadJSON(a.json);
      if (state.anchor !== a || state.mode !== 'plate' || !state.vector) return;
      plateCanvas.width = d.w; plateCanvas.height = d.h;
      plateCtx.setTransform(1, 0, 0, 1, 0, 0);
      plateCtx.fillStyle = '#000';
      plateCtx.fillRect(0, 0, d.w, d.h);
      let polys = 0;
      for (const layer of d.layers) {
        if (!layer.p || !layer.p.length) continue;
        plateCtx.fillStyle = Array.isArray(layer.c)
          ? ('rgb(' + layer.c[0] + ',' + layer.c[1] + ',' + layer.c[2] + ')')
          : layer.c;
        plateCtx.beginPath();
        for (const poly of layer.p) {
          if (!poly.length) continue;
          polys++;
          plateCtx.moveTo(poly[0][0], poly[0][1]);
          for (let i = 1; i < poly.length; i++) plateCtx.lineTo(poly[i][0], poly[i][1]);
          plateCtx.closePath();
        }
        plateCtx.fill();
      }
      state.vectorId = a.id;
      lastProcPlateKey = '';
      plateCanvas.style.display = 'block';
      el.plateImg.style.display = 'none';
      el.vectorBadge.hidden = false;
      el.vectorBadge.textContent = 'VECTOR · ' + polys.toLocaleString() + ' polys';
    } catch (e) {
      if (state.anchor !== a || !state.vector || state.mode !== 'plate' || state.vectorId === a.id) return;
      showToast('Vector render failed: ' + e.message);
      state.vector = false;
      updatePlate();
    }
  }

  function toggleVector() {
    state.vector = !state.vector;
    if (state.vector && state.anchor) {
      setMode('plate');
      renderVector(state.anchor);
      showToast('Rendering traced plate from vector JSON');
    } else {
      state.vectorId = null;
      lastProcPlateKey = '';
      updatePlate();
    }
  }

  /* ---------- playback ---------- */
  let raf = 0;
  let plateBase = 0, plateStart = 0;

  async function play() {
    if (state.playing || state._playStarting) return;
    if (state.cur >= state.data.meta.frames - 1) state.cur = 0;
    if (isProcedural() || state.mode === 'plate') {
      state.playing = true;
      updatePlayIcon();
      plateBase = state.cur; plateStart = performance.now();
      const fps = state.fps;
      const tick = now => {
        if (!state.playing) return;
        const f = Math.round(plateBase + (now - plateStart) / 1000 * fps);
        if (f >= state.data.meta.frames - 1) {
          setFrame(state.data.meta.frames - 1, { seek: true }); pause(); return;
        }
        if (f !== state.cur) setFrame(f, { seek: false });
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return;
    }
    const vids = [];
    if (state.mode === 'diff') vids.push(diffVid);
    else {
      if (needRef()) vids.push(refVid);
      if (needFin()) vids.push(finVid);
    }
    const gen = (state.playGen = (state.playGen || 0) + 1);
    const mode0 = state.mode;
    state._playStarting = true;
    try {
      await Promise.all(vids.map(v => seekVid(v, state.cur / state.fps)));
    } finally {
      state._playStarting = false;
    }
    if (gen !== state.playGen || state.mode !== mode0) return;
    state.playing = true;
    updatePlayIcon();
    try { refVid.playbackRate = 1; } catch (e) {}
    for (const v of vids) { try { v.play().catch(() => {}); } catch (e) {} }
    const driver = state.mode === 'ref' ? refVid : state.mode === 'diff' ? diffVid : finVid;
    const tick = () => {
      if (!state.playing) return;
      const v = driver;
      let f = Math.round(v.currentTime * state.fps);
      if (f >= state.data.meta.frames - 1 || v.ended) {
        setFrame(state.data.meta.frames - 1, { seek: true });
        pause(); return;
      }
      if (f !== state.cur) {
        state.cur = f;
        state.shot = shotAtFrame(f);
        state.anchor = nearestAnchor(f);
        updateUI();
        updatePlate();
        scheduleURL();
      }
      if (state.mode === 'split') {
        const drift = refVid.currentTime - finVid.currentTime;
        if (Math.abs(drift) > 0.45) {
          try { refVid.currentTime = finVid.currentTime; } catch (e) {}
        } else {
          refVid.playbackRate = clamp(1 - drift * 0.55, 0.93, 1.07);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    state.playGen = (state.playGen || 0) + 1;
    state._playStarting = false;
    if (!state.playing) return;
    state.playing = false;
    updatePlayIcon();
    cancelAnimationFrame(raf);
    if (isProcedural() || state.mode === 'plate') { setFrame(state.cur, { seek: false }); return; }
    const driver = state.mode === 'ref' ? refVid : state.mode === 'diff' ? diffVid : finVid;
    const f = clamp(Math.round(driver.currentTime * state.fps), 0, state.data.meta.frames - 1);
    refVid.pause(); finVid.pause(); diffVid.pause();
    try { refVid.playbackRate = 1; } catch (e) {}
    setFrame(f, { seek: true });
  }

  function togglePlay() { if (state.playing || state._playStarting) pause(); else play(); }

  function updatePlayIcon() {
    el.playIcon.hidden = state.playing;
    el.pauseIcon.hidden = !state.playing;
    el.playBtn.title = state.playing ? 'Pause (Space)' : 'Play (Space)';
    el.playBtn.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
    el.playBtn.setAttribute('aria-label', state.playing ? 'Pause' : 'Play or pause');
  }

  /* ---------- modes ---------- */
  const MODE_LABEL = { ref: 'REFERENCE', final: 'FINAL MP4', plate: 'TRACED PLATE', split: 'SPLIT', diff: 'DIFF' };

  function setMode(m) {
    if (!MODE_LABEL[m]) return;
    if (state.playing || state._playStarting) pause();
    state.mode = m;
    document.body.classList.remove('mode-ref', 'mode-final', 'mode-plate', 'mode-split', 'mode-diff');
    document.body.classList.add('mode-' + m);
    document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    el.modeLbl.textContent = MODE_LABEL[m];
    if (m === 'plate') updatePlate();
    if (isProcedural()) {
      renderProceduralFrame();
    } else {
      if (m === 'diff') seekVid(diffVid, state.cur / state.fps);
      if (m === 'ref' || m === 'split') seekVid(refVid, state.cur / state.fps);
      if (m === 'final' || m === 'split') seekVid(finVid, state.cur / state.fps);
    }
    scheduleURL();
  }

  function switchEpisode(epId) {
    const p = new URLSearchParams();
    p.set('ep', epId);
    if (state.mode && state.mode !== 'final') p.set('mode', state.mode);
    location.href = location.pathname + '?' + p.toString();
  }

  /* ---------- URL / still / export ---------- */
  function scheduleURL() {
    if (state.still) return;
    clearTimeout(state.urlTimer);
    state.urlTimer = setTimeout(() => {
      const p = new URLSearchParams(location.search);
      p.set('ep', state.episodeId);
      p.set('t', (state.cur / state.fps).toFixed(3));
      p.set('mode', state.mode);
      if (p.has('still')) p.delete('still');
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    }, 220);
  }

  function stillURL() {
    const p = new URLSearchParams();
    p.set('ep', state.episodeId);
    p.set('t', (state.cur / state.fps).toFixed(3));
    p.set('mode', state.mode);
    p.set('still', '1');
    p.set('nosub', '1');
    return location.origin + location.pathname + '?' + p.toString();
  }

  async function copyStill() {
    const url = stillURL();
    try {
      await navigator.clipboard.writeText(url);
      showToast('Still URL copied');
    } catch (e) {
      showToast('URL: ' + url);
    }
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }

  async function exportPNG() {
    if (state.playing) pause();
    const mode = state.mode;
    const W = state.data.meta.width || 1080;
    const H = state.data.meta.height || 1920;
    let cw = W, ch = H;
    if (mode === 'split') cw = W * 2;
    const out = document.createElement('canvas');
    out.width = cw; out.height = ch;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
    const drawCover = (src, x, w, h) => {
      const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
      const sc = Math.max(w / sw, h / sh);
      const dw = sw * sc, dh = sh * sc;
      ctx.drawImage(src, x + (w - dw) / 2, (h - dh) / 2, dw, dh);
    };
    try {
      if (isProcedural()) {
        const W3 = window.CIWorld3D;
        const bp = state.compiledBlueprint;
        const bpShot = window.CIEpisodes ? window.CIEpisodes.shotAtFrame(bp, state.cur) : null;
        const refThumbSrc = bpShot && bpShot.refThumb ? bpShot.refThumb : '';
        const a = state.anchor || nearestAnchor(state.cur);
        const af = a ? a.frame : state.cur;
        const tmp = document.createElement('canvas');
        tmp.width = W; tmp.height = H;
        if (mode === 'ref') {
          if (refThumbSrc) {
            const im = await loadImage(refThumbSrc);
            drawCover(im, 0, W, H);
          } else {
            W3.renderFrame(out, bp, state.cur, 'ref');
          }
        } else if (mode === 'final') {
          W3.renderFrame(out, bp, state.cur, refThumbSrc ? 'ref' : 'final');
        } else if (mode === 'split') {
          const left = document.createElement('canvas'); left.width = W; left.height = H;
          const right = document.createElement('canvas'); right.width = W; right.height = H;
          if (refThumbSrc) {
            const im = await loadImage(refThumbSrc);
            drawCover(im, 0, W, H);
            W3.renderFrame(right, bp, state.cur, 'ref');
            ctx.drawImage(right, W, 0);
          } else {
            W3.renderFrame(left, bp, state.cur, 'ref');
            W3.renderFrame(right, bp, state.cur, 'final');
            ctx.drawImage(left, 0, 0);
            ctx.drawImage(right, W, 0);
          }
          ctx.fillStyle = 'rgba(255,255,255,.18)';
          ctx.fillRect(W - 1, 0, 2, H);
          ctx.font = '600 22px -apple-system,Segoe UI,sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,.78)';
          ctx.fillText(refThumbSrc ? 'ORIGINAL REF VIDEO' : 'REFERENCE', 20, 38);
          ctx.fillText(refThumbSrc ? 'LIVE 3D ENGINE' : 'TRACED FINAL', W + 20, 38);
        } else if (mode === 'diff') {
          W3.renderFrame(out, bp, state.cur, 'diff');
        } else if (mode === 'plate') {
          if (state.vector && plateCanvas) {
            drawCover(plateCanvas, 0, W, H);
          } else {
            W3.renderFrame(tmp, bp, af, 'final');
            ctx.drawImage(tmp, 0, 0);
          }
        }
      } else {
        if (mode === 'ref') {
          await seekVid(refVid, state.cur / state.fps);
          drawCover(refVid, 0, W, H);
        } else if (mode === 'final') {
          await seekVid(finVid, state.cur / state.fps);
          drawCover(finVid, 0, W, H);
        } else if (mode === 'split') {
          await Promise.all([seekVid(refVid, state.cur / state.fps), seekVid(finVid, state.cur / state.fps)]);
          drawCover(refVid, 0, W, H);
          drawCover(finVid, W, W, H);
          ctx.fillStyle = 'rgba(255,255,255,.18)';
          ctx.fillRect(W - 1, 0, 2, H);
          ctx.font = '600 22px -apple-system,Segoe UI,sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,.72)';
          ctx.fillText('REFERENCE', 20, 38);
          ctx.fillText('TRACED FINAL', W + 20, 38);
        } else if (mode === 'diff') {
          await seekVid(diffVid, state.cur / state.fps);
          drawCover(diffVid, 0, W, H);
        } else if (mode === 'plate') {
          if (state.vector && plateCanvas) {
            drawCover(plateCanvas, 0, W, H);
          } else {
            const a = nearestAnchor(state.cur);
            if (!a) throw new Error('no plate');
            const im = await loadImage(a.r);
            drawCover(im, 0, W, H);
          }
        }
      }
      out.toBlob(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = state.episodeId.replace(/-/g, '_') + '_' + mode + '_f' + String(state.cur).padStart(5, '0') + '.png';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        showToast('PNG exported · ' + mode + ' · frame ' + state.cur);
      }, 'image/png');
    } catch (e) {
      showToast('Export failed: ' + e.message);
    }
  }

  /* ---------- misc UI ---------- */
  let toastTimer = 0;
  function showToast(msg) {
    const t = el.toast;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function openHelp(open) {
    $('helpOverlay').hidden = !open;
  }

  function openBlueprintModal(open) {
    const ov = $('blueprintOverlay');
    if (!ov) return;
    ov.hidden = !open;
    if (open) {
      const err = $('bpError');
      if (err) err.hidden = true;
      const editor = $('bpEditor');
      if (editor && window.CIEpisodes) {
        const src = state.rawBlueprint || window.CIEpisodes.getBlueprint(state.episodeId) || window.CIEpisodes.EPISODE_3_TEMPLATE;
        editor.value = JSON.stringify(src, null, 2);
      }
    }
  }

  function refreshEpisodeChrome() {
    const meta = state.data.meta;
    if (el.brandSub) el.brandSub.textContent = (state.episodeCfg && state.episodeCfg.subtitle) || meta.subtitle || meta.title;
    if (el.analysisLink) el.analysisLink.href = 'analysis.html?ep=' + encodeURIComponent(state.episodeId);
    el.specChip.textContent = '9:16 · ' + Math.round(state.fps) + ' fps · no audio';
    const finTag = document.querySelector('.pane-final .paneTag');
    if (finTag) finTag.textContent = 'TRACED FINAL · ' + meta.gate.version;
    document.getElementById('shotCount').textContent = state.data.shots.length;
    $('gateVer').textContent = meta.gate.version;
    $('gateStats').textContent = meta.gate.mean.toFixed(2) + ' / ' + meta.gate.max.toFixed(2);
    $('gateOver').textContent = meta.gate.over15 + ' / ' + meta.frames;
    document.getElementById('scrub').max = String(meta.frames - 1);
    if (el.helpNote) {
      el.helpNote.textContent = 'Every MAE in this studio is the official exhaustive gate against the 720×1280 master, measured at half-res (360×640) on all ' + meta.frames.toLocaleString() + ' frames.';
    }
    document.title = state.still
      ? 'Still · ' + meta.title + ' · ' + (state.cur / state.fps).toFixed(2) + 's'
      : 'TRACED STUDIO — ' + meta.title;
  }

  async function loadCustomBlueprint(rawBp) {
    if (!window.CIEpisodes) throw new Error('Episode schema unavailable');
    await waitForWorld3D();
    if (!window.CIWorld3D) throw new Error('3D engine still loading');
    if (state.playing || state._playStarting) pause();

    const { compiled, episode, frames, anchors } = window.CIEpisodes.compileEpisodeDataset(rawBp, '', 'jpg');

    // Generate live 3D JPEG thumbnails for each shot so shot list & inspector show real 3D frames
    const thumbCv = document.createElement('canvas');
    thumbCv.width = 120;
    thumbCv.height = 214;
    const shotThumbs = new Map();
    for (const s of compiled.shots) {
      const midF = Math.floor((s.f0 + s.f1) / 2);
      window.CIWorld3D.renderFrame(thumbCv, compiled, midF, 'ref');
      const dataUrl = thumbCv.toDataURL('image/jpeg', 0.84);
      shotThumbs.set(s.i, dataUrl);
      episode.shots[s.i].thumb = dataUrl;
    }
    for (const a of anchors) {
      a.r = shotThumbs.get(a.shot) || '';
    }

    state.rawBlueprint = rawBp;
    state.compiledBlueprint = compiled;
    state.episodeId = compiled.id;
    state.episodeCfg = {
      id: compiled.id,
      title: compiled.title,
      subtitle: compiled.subtitle,
      badge: compiled.badge || '3D LIVE',
      renderer: '3d-live',
      dataDir: ''
    };
    state.data = episode;
    state.frames = frames;
    state.anchors = anchors;
    state.fps = episode.meta.fps || 30;
    state.anchorsByShot = new Map();
    for (const a of anchors) {
      if (!state.anchorsByShot.has(a.shot)) state.anchorsByShot.set(a.shot, []);
      state.anchorsByShot.get(a.shot).push(a);
    }
    for (const list of state.anchorsByShot.values()) list.sort((a, b) => a.frame - b.frame);
    state.vectorId = null;
    lastProcPlateKey = '';

    // Ensure 3D canvases are active and videos/fallbacks hidden
    refVid.hidden = true; finVid.hidden = true; diffVid.hidden = true;
    for (const k of Object.keys(fallbackEls)) {
      if (fallbackEls[k] && fallbackEls[k].wrap) fallbackEls[k].wrap.hidden = true;
    }
    if (refCanvas) refCanvas.hidden = false;
    if (finCanvas) finCanvas.hidden = false;
    if (diffCanvas) diffCanvas.hidden = false;
    el.openPlate.textContent = 'Save PNG';

    if (el.epSelect) {
      let opt = Array.from(el.epSelect.options).find(o => o.value === compiled.id);
      if (!opt) {
        opt = document.createElement('option');
        opt.value = compiled.id;
        el.epSelect.appendChild(opt);
      }
      opt.textContent = compiled.title + ' (CUSTOM 3D)';
      opt.selected = true;
    }

    refreshEpisodeChrome();
    setFrame(0, { seek: true });
    if (window.Timeline && Timeline.init) Timeline.init(Studio);
    showToast('Loaded 3D Episode: ' + compiled.title + ' (' + compiled.shots.length + ' shots)');
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  /* ---------- init ---------- */
  function bind() {
    el.playBtn.addEventListener('click', togglePlay);
    el.prevFrame.addEventListener('click', () => stepFrame(-1));
    el.nextFrame.addEventListener('click', () => stepFrame(1));
    el.prevShot.addEventListener('click', prevShot);
    el.nextShot.addEventListener('click', nextShot);
    el.exportBtn.addEventListener('click', exportPNG);
    el.copyStill.addEventListener('click', copyStill);
    el.helpBtn.addEventListener('click', () => openHelp(true));
    $('helpClose').addEventListener('click', () => openHelp(false));
    $('helpOverlay').addEventListener('click', e => { if (e.target.id === 'helpOverlay') openHelp(false); });

    const newEpBtn = $('newEpBtn');
    const bpOverlay = $('blueprintOverlay');
    const bpEditor = $('bpEditor');
    const bpError = $('bpError');
    if (newEpBtn && bpOverlay) {
      newEpBtn.addEventListener('click', () => openBlueprintModal(true));
      $('bpClose').addEventListener('click', () => openBlueprintModal(false));
      bpOverlay.addEventListener('click', e => { if (e.target.id === 'blueprintOverlay') openBlueprintModal(false); });
      const loadPreset = bp => {
        if (bpEditor) bpEditor.value = JSON.stringify(bp, null, 2);
        if (bpError) bpError.hidden = true;
      };
      $('bpPresetEp1').addEventListener('click', () => loadPreset(window.CIEpisodes.EPISODE_1_BLUEPRINT));
      $('bpPresetEp2').addEventListener('click', () => loadPreset(window.CIEpisodes.EPISODE_2_BLUEPRINT));
      $('bpPresetEp3').addEventListener('click', () => loadPreset(window.CIEpisodes.EPISODE_3_TEMPLATE));
      const bpParity = $('bpPresetParity');
      if (bpParity) bpParity.addEventListener('click', () => loadPreset(window.CIEpisodes.REF_BENCHMARK_BLUEPRINT));
      $('bpDownloadBtn').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(bpEditor.value);
          const blob = new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json' });
          downloadBlob(blob, (parsed.id || 'captain-instant-episode') + '_blueprint.json');
          showToast('Saved Episode Blueprint JSON');
        } catch (err) {
          if (bpError) { bpError.textContent = 'Invalid JSON: ' + err.message; bpError.hidden = false; }
        }
      });
      $('bpRunBtn').addEventListener('click', async () => {
        try {
          if (bpError) bpError.hidden = true;
          const parsed = JSON.parse(bpEditor.value);
          await loadCustomBlueprint(parsed);
          openBlueprintModal(false);
        } catch (err) {
          if (bpError) { bpError.textContent = 'Blueprint error: ' + err.message; bpError.hidden = false; }
        }
      });
    }

    document.querySelectorAll('#modeSeg button').forEach(b => {
      b.addEventListener('click', () => setMode(b.dataset.mode));
    });
    if (el.epSelect) {
      el.epSelect.addEventListener('change', e => {
        if (state.episodes.some(ep => ep.id === e.target.value)) {
          switchEpisode(e.target.value);
        }
      });
    }
    el.openPlate.addEventListener('click', () => {
      if (!state.anchor) return;
      if (isProcedural()) {
        const c = document.createElement('canvas');
        c.width = window.CIWorld3D.RENDER_W || 540;
        c.height = window.CIWorld3D.RENDER_H || 960;
        window.CIWorld3D.renderFrame(c, state.compiledBlueprint, state.anchor.frame, 'final');
        c.toBlob(b => {
          downloadBlob(b, state.anchor.id + '.png');
          showToast('Saved traced plate ' + state.anchor.id + '.png');
        }, 'image/png');
        return;
      }
      const link = document.createElement('a');
      link.href = state.anchor.r; link.download = state.anchor.id + '.jpg';
      link.click();
    });
    el.openJson.addEventListener('click', () => {
      if (!state.anchor) return;
      if (isProcedural()) {
        const json = window.CIWorld3D.buildPlateVectorJSON(state.compiledBlueprint, state.anchor.frame);
        const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
        downloadBlob(blob, state.anchor.id + '.json');
        showToast('Saved vector plate ' + state.anchor.id + '.json');
        return;
      }
      const link = document.createElement('a');
      link.href = state.anchor.json; link.download = state.anchor.id + '.json';
      link.click();
    });
    el.vectorBtn.addEventListener('click', toggleVector);

    window.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) {
        if (e.key === 'Escape') { openHelp(false); openBlueprintModal(false); }
        return;
      }
      if (e.key === ' ') { e.preventDefault(); togglePlay(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) prevShot(); else stepFrame(-1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) nextShot(); else stepFrame(1); return; }
      if (e.key === 'Escape') { openHelp(false); openBlueprintModal(false); return; }
      if (e.key.toLowerCase() === 'e') { e.preventDefault(); exportPNG(); return; }
      if (e.key.toLowerCase() === 'h' || e.key === '?') { e.preventDefault(); openHelp(true); return; }
      if (e.key.toLowerCase() === 'j') { e.preventDefault(); seekTo(state.cur - state.fps); return; }
      if (e.key.toLowerCase() === 'l') { e.preventDefault(); seekTo(state.cur + state.fps); return; }
      const map = { '1': 'ref', '2': 'final', '3': 'plate', '4': 'split', '5': 'diff' };
      if (map[e.key]) { e.preventDefault(); setMode(map[e.key]); }
    });
    window.addEventListener('resize', () => { drawShotChart(); });
  }

  async function init() {
    Object.assign(el, {
      timeLbl: $('timeLbl'), tlTime: $('tlTime'), tlFrame: $('tlFrame'), frameLbl: $('frameLbl'),
      shotLbl: $('shotLbl'), insShotLbl: $('insShotLbl'), modeLbl: $('modeLbl'),
      curMae: $('curMae'), curTier: $('curTier'), curTime: $('curTime'), curAnchorDelta: $('curAnchorDelta'),
      shotMean: $('shotMean'), shotMax: $('shotMax'), shotAnchors: $('shotAnchors'), shotGap: $('shotGap'),
      shotBright: $('shotBright'), shotMotion: $('shotMotion'), profileSub: $('profileSub'),
      sceneLbl: $('sceneLbl'), swatches: $('swatches'), shotChart: $('shotChart'),
      anchorName: $('anchorName'), anchorKind: $('anchorKind'), anchorMae: $('anchorMae'),
      anchorThumb: $('anchorThumb'), anchorGap: $('anchorGap'), plateImg: $('plateImg'),
      plateTag: $('plateTag'), vectorBadge: $('vectorBadge'), diffTag: $('diffTag'),
      playBtn: $('playBtn'), playIcon: $('playIcon'), pauseIcon: $('pauseIcon'),
      prevFrame: $('prevFrame'), nextFrame: $('nextFrame'), prevShot: $('prevShot'), nextShot: $('nextShot'),
      exportBtn: $('exportBtn'), copyStill: $('copyStill'), helpBtn: $('helpBtn'),
      openPlate: $('openPlate'), openJson: $('openJson'), vectorBtn: $('vectorBtn'),
      toast: $('toast'), platePane: document.querySelector('.pane-plate'), specChip: $('specChip'),
      epSelect: $('epSelect'), brandSub: $('brandSub'), analysisLink: $('analysisLink'), helpNote: $('helpNote'),
    });
    diffVid = $('diffVid');
    diffVid.muted = true;
    refCanvas = $('refCanvas');
    finCanvas = $('finCanvas');
    diffCanvas = $('diffCanvas');
    plateCanvas = document.createElement('canvas');
    plateCanvas.className = 'plateVector';
    plateCanvas.style.display = 'none';
    el.platePane.appendChild(plateCanvas);
    plateCtx = plateCanvas.getContext('2d');

    const params = new URLSearchParams(location.search);
    state.still = params.get('still') === '1';
    if (state.still) document.body.classList.add('still');

    try {
      const registry = await loadJSON('/studio/episodes.json').catch(() => ({
        default: 'captain-instant',
        episodes: [{ id: 'captain-instant', title: 'Captain Instant', subtitle: 'Captain Instant · Roblox Shorts', renderer: 'video', dataDir: '/studio/data' }],
      }));
      state.episodes = registry.episodes || [];
      const requested = params.get('ep') || registry.default || 'captain-instant-ep1';
      state.episodeCfg = state.episodes.find(e => e.id === requested) || state.episodes[0];
      state.episodeId = state.episodeCfg.id;

      if (el.epSelect) {
        el.epSelect.innerHTML = '';
        for (const ep of state.episodes) {
          const opt = document.createElement('option');
          opt.value = ep.id;
          opt.textContent = ep.badge ? ep.title + ' (' + ep.badge + ')' : ep.title;
          if (ep.id === state.episodeId) opt.selected = true;
          el.epSelect.appendChild(opt);
        }
      }

      const dir = state.episodeCfg.dataDir;
      const jobs = [
        loadJSON(dir + '/episode.json'),
        loadJSON(dir + '/frames.json'),
        loadJSON(dir + '/anchors.json'),
      ];
      if (state.episodeCfg.renderer === '3d-live') {
        jobs.push(loadJSON(dir + '/blueprint.json').catch(() => null));
        jobs.push(waitForWorld3D());
      }
      const [data, frames, anchors, fetchedBp] = await Promise.all(jobs);
      state.data = data; state.frames = frames; state.anchors = anchors;
      state.fps = data.meta.fps || 30;
      if (state.episodeCfg.renderer === '3d-live' && window.CIEpisodes) {
        const bp = fetchedBp || window.CIEpisodes.getBlueprint(state.episodeId);
        state.rawBlueprint = bp;
        state.compiledBlueprint = window.CIEpisodes.normalizeBlueprint(bp);
      }
      for (const a of anchors) {
        if (!state.anchorsByShot.has(a.shot)) state.anchorsByShot.set(a.shot, []);
        state.anchorsByShot.get(a.shot).push(a);
      }
      for (const list of state.anchorsByShot.values()) list.sort((a, b) => a.frame - b.frame);
    } catch (e) {
      document.body.insertAdjacentHTML('afterbegin',
        '<div style="position:fixed;inset:0;z-index:99;background:#111;color:#fff;padding:40px;font:14px system-ui">' +
        '<h2>Studio data missing</h2><p>Episode data could not load.</p>' +
        '<pre style="color:#f88">' + e.message + '</pre></div>');
      return;
    }

    refVid = $('refVid'); finVid = $('finVid');
    refVid.muted = true; finVid.muted = true;

    if (isProcedural()) {
      refVid.hidden = true; finVid.hidden = true; diffVid.hidden = true;
      if (refCanvas) refCanvas.hidden = false;
      if (finCanvas) finCanvas.hidden = false;
      if (diffCanvas) diffCanvas.hidden = false;
      el.openPlate.textContent = 'Save PNG';
    } else {
      const markMissing = key => {
        state.missingMedia[key] = true;
        updateMediaFallbacks();
      };
      finVid.addEventListener('error', () => markMissing('final'));
      refVid.addEventListener('error', () => markMissing('ref'));
      diffVid.addEventListener('error', () => markMissing('diff'));
      if (refVid.dataset.src) { refVid.preload = 'auto'; refVid.src = refVid.dataset.src; }
      if (finVid.dataset.src) { finVid.preload = 'auto'; finVid.src = finVid.dataset.src; }
      if (diffVid.dataset.src) { diffVid.preload = 'auto'; diffVid.src = diffVid.dataset.src; }
      if (finVid.error || finVid.networkState === 3) markMissing('final');
      if (refVid.error || refVid.networkState === 3) markMissing('ref');
      if (diffVid.error || diffVid.networkState === 3) markMissing('diff');
    }

    const fallbackToShotThumb = (imgEl, onFallback) => {
      imgEl.addEventListener('error', () => {
        if (imgEl.dataset.fallback === '1' || !state.shot || !state.shot.thumb) return;
        imgEl.dataset.fallback = '1';
        imgEl.src = state.shot.thumb;
        if (onFallback) onFallback();
      });
    };
    fallbackToShotThumb(el.anchorThumb);
    fallbackToShotThumb(el.plateImg, () => {
      if (state.anchor) {
        el.plateTag.textContent = 'PLATE ' + state.anchor.id + ' · shot preview';
      }
    });

    bind();
    const qm = params.get('mode');
    const fallbackMode = (state.episodeCfg && state.episodeCfg.defaultMode) || 'final';
    const mode = ['ref', 'final', 'plate', 'split', 'diff'].includes(qm) ? qm : fallbackMode;
    setMode(mode);

    let f = 0;
    if (params.has('frame')) f = parseInt(params.get('frame'), 10) || 0;
    else if (params.has('t')) f = Math.round((parseFloat(params.get('t')) || 0) * state.fps);
    else if (params.has('shot')) f = state.data.shots[clamp((parseInt(params.get('shot'), 10) || 1) - 1, 0, state.data.shots.length - 1)].startFrame;
    f = clamp(f, 0, state.data.meta.frames - 1);

    state.cur = f;
    refreshEpisodeChrome();

    state.ready = true;
    setFrame(f, { seek: true });

    if (window.Timeline && Timeline.init) Timeline.init(Studio);
  }

  return {
    state, init, setFrame, seekTo, seekShot, stepFrame, prevShot, nextShot, setMode,
    togglePlay, play, pause, exportPNG, showToast, shotAtFrame, nearestAnchor,
    fmtTime, fmtShort, updateUI, updatePlayIcon, stillURL, switchEpisode,
    loadCustomBlueprint, openBlueprintModal,
  };
})();
window.Studio = Studio;
window.addEventListener('DOMContentLoaded', Studio.init);
