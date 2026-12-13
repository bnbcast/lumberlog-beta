/* TRACED STUDIO — engine
   Data + synchronized video playback + precomputed diff video + plate loading
   + inspector + export. */
const Studio = (() => {
  'use strict';
  const FPS = 30;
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
    data: null, frames: null, anchors: [], anchorsByShot: new Map(),
    cur: 0, shot: null, anchor: null, mode: 'final', playing: false, still: false,
    vector: false, ready: false, seekToken: 0, urlTimer: 0, shotRows: [],
  };
  const el = {};
  let refVid, finVid, diffVid;
  let plateCanvas, plateCtx;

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
    if (!v || v.error) return false;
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
    const token = ++state.seekToken;
    const t = state.cur / FPS;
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
    updateUI();
    updatePlate();
    if (opts.seek !== false) seekCurrent();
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
    const f = state.cur, s = state.shot;
    const mae = state.frames.mae[f];
    el.timeLbl.textContent = fmtTime(f / FPS);
    el.tlTime.textContent = fmtTime(f / FPS);
    el.frameLbl.textContent = 'frame ' + f + ' / ' + (state.data.meta.frames - 1);
    el.tlFrame.textContent = 'f' + String(f).padStart(4, '0');
    el.shotLbl.textContent = 'SHOT ' + String(s.i + 1).padStart(3, '0') + ' · ' + fmtShort(s.start) + '–' + fmtShort(s.end);
    el.insShotLbl.textContent = 'SHOT ' + String(s.i + 1).padStart(3, '0');

    el.curMae.textContent = mae.toFixed(2);
    const [cls, label] = tier(mae);
    el.curMae.className = 'maeBig ' + cls;
    el.curTier.className = 'tier ' + cls;
    el.curTier.textContent = label;
    el.curTime.textContent = (f / FPS).toFixed(3) + ' s';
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
    if (window.Timeline && Timeline.update) Timeline.update(state);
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
  function updatePlate() {
    const a = nearestAnchor(state.cur);
    state.anchor = a;
    if (!a) {
      el.plateImg.removeAttribute('src');
      el.plateTag.textContent = 'NO PLATE';
      el.anchorName.textContent = '—';
      return;
    }
    el.plateImg.src = a.r;
    el.plateImg.style.display = state.vector ? 'none' : 'block';
    if (plateCanvas) plateCanvas.style.display = state.vector ? 'block' : 'none';
    el.vectorBadge.hidden = !state.vector;
    el.plateTag.textContent = 'PLATE ' + a.id + ' · f' + a.frame + ' · Δ' + (a.frame - state.cur) + 'f';
    el.anchorName.textContent = a.id;
    el.anchorKind.textContent = (a.kind === 'frame' ? 'per-frame anchor' : 'batch ' + a.pct + '%') +
      ' · ' + fmtShort(a.t) + ' · ' + a.jsonKB + ' KB';
    el.anchorMae.textContent = a.mae == null ? 'MAE —' : 'plate MAE ' + a.mae.toFixed(2) + ' @ f' + a.frame;
    el.anchorThumb.src = a.r;
    el.anchorGap.textContent = 'Δ ' + Math.abs(a.frame - state.cur) + 'f';
    el.curAnchorDelta.textContent = 'plate Δ ' + (a.frame - state.cur) + 'f';
    if (state.vector && state.mode === 'plate' && state.vectorId !== a.id) renderVector(a);
  }

  async function renderVector(a) {
    try {
      const d = await loadJSON(a.json);
      if (state.anchor !== a || state.mode !== 'plate' || !state.vector) return;
      plateCanvas.width = d.w; plateCanvas.height = d.h;
      plateCtx.setTransform(1, 0, 0, 1, 0, 0);
      plateCtx.fillStyle = '#000';
      plateCtx.fillRect(0, 0, d.w, d.h);
      let polys = 0;
      for (const layer of d.layers) {
        if (!layer.p || !layer.p.length) continue;
        plateCtx.fillStyle = layer.c;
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
      updatePlate();
    }
  }

  /* ---------- playback ---------- */
  let raf = 0;
  let plateBase = 0, plateStart = 0;

  async function play() {
    if (state.playing || state._playStarting) return;
    if (state.cur >= state.data.meta.frames - 1) state.cur = 0;
    if (state.mode === 'plate') {
      state.playing = true;
      updatePlayIcon();
      plateBase = state.cur; plateStart = performance.now();
      const tick = now => {
        if (!state.playing) return;
        const f = Math.round(plateBase + (now - plateStart) / 1000 * FPS);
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
      await Promise.all(vids.map(v => seekVid(v, state.cur / FPS)));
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
      let f = Math.round(v.currentTime * FPS);
      if (f >= state.data.meta.frames - 1 || v.ended) {
        setFrame(state.data.meta.frames - 1, { seek: true });
        pause(); return;
      }
      if (f !== state.cur) {
        state.cur = f;
        state.shot = shotAtFrame(f);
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
    if (state.mode === 'plate') { setFrame(state.cur, { seek: false }); return; }
    const driver = state.mode === 'ref' ? refVid : state.mode === 'diff' ? diffVid : finVid;
    const f = clamp(Math.round(driver.currentTime * FPS), 0, state.data.meta.frames - 1);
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
    if (m === 'diff') seekVid(diffVid, state.cur / FPS);
    if (m === 'ref' || m === 'split') seekVid(refVid, state.cur / FPS);
    if (m === 'final' || m === 'split') seekVid(finVid, state.cur / FPS);
    scheduleURL();
  }

  /* ---------- URL / still / export ---------- */
  function scheduleURL() {
    if (state.still) return;
    clearTimeout(state.urlTimer);
    state.urlTimer = setTimeout(() => {
      const p = new URLSearchParams(location.search);
      p.set('t', (state.cur / FPS).toFixed(3));
      p.set('mode', state.mode);
      if (p.has('still')) p.delete('still');
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    }, 220);
  }

  function stillURL() {
    const p = new URLSearchParams();
    p.set('t', (state.cur / FPS).toFixed(3));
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
      window.prompt('Still URL', url);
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
    const W = 1080, H = 1920;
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
      if (mode === 'ref') {
        await seekVid(refVid, state.cur / FPS);
        drawCover(refVid, 0, W, H);
      } else if (mode === 'final') {
        await seekVid(finVid, state.cur / FPS);
        drawCover(finVid, 0, W, H);
      } else if (mode === 'split') {
        await Promise.all([seekVid(refVid, state.cur / FPS), seekVid(finVid, state.cur / FPS)]);
        drawCover(refVid, 0, W, H);
        drawCover(finVid, W, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.18)';
        ctx.fillRect(W - 1, 0, 2, H);
        ctx.font = '600 22px -apple-system,Segoe UI,sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,.72)';
        ctx.fillText('REFERENCE', 20, 38);
        ctx.fillText('TRACED FINAL', W + 20, 38);
      } else if (mode === 'diff') {
        await seekVid(diffVid, state.cur / FPS);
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
      out.toBlob(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'captain_' + mode + '_f' + String(state.cur).padStart(5, '0') + '.png';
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
    document.querySelectorAll('#modeSeg button').forEach(b => {
      b.addEventListener('click', () => setMode(b.dataset.mode));
    });
    el.openPlate.addEventListener('click', () => { if (state.anchor) window.open(state.anchor.r, '_blank'); });
    el.openJson.addEventListener('click', () => { if (state.anchor) window.open(state.anchor.json, '_blank'); });
    el.vectorBtn.addEventListener('click', toggleVector);

    window.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') { e.preventDefault(); togglePlay(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) prevShot(); else stepFrame(-1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) nextShot(); else stepFrame(1); return; }
      if (e.key === 'Escape') { openHelp(false); return; }
      if (e.key.toLowerCase() === 'e') { e.preventDefault(); exportPNG(); return; }
      if (e.key.toLowerCase() === 'h' || e.key === '?') { e.preventDefault(); openHelp(true); return; }
      if (e.key.toLowerCase() === 'j') { e.preventDefault(); seekTo(state.cur - 30); return; }
      if (e.key.toLowerCase() === 'l') { e.preventDefault(); seekTo(state.cur + 30); return; }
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
    });
    diffVid = $('diffVid');
    diffVid.muted = true;
    plateCanvas = document.createElement('canvas');
    plateCanvas.className = 'plateVector';
    plateCanvas.style.display = 'none';
    el.platePane.appendChild(plateCanvas);
    plateCtx = plateCanvas.getContext('2d');

    const params = new URLSearchParams(location.search);
    state.still = params.get('still') === '1';
    if (state.still) document.body.classList.add('still');

    try {
      const [data, frames, anchors] = await Promise.all([
        loadJSON('/studio/data/episode.json'),
        loadJSON('/studio/data/frames.json'),
        loadJSON('/studio/data/anchors.json'),
      ]);
      state.data = data; state.frames = frames; state.anchors = anchors;
      for (const a of anchors) {
        if (!state.anchorsByShot.has(a.shot)) state.anchorsByShot.set(a.shot, []);
        state.anchorsByShot.get(a.shot).push(a);
      }
      for (const list of state.anchorsByShot.values()) list.sort((a, b) => a.frame - b.frame);
    } catch (e) {
      document.body.insertAdjacentHTML('afterbegin',
        '<div style="position:fixed;inset:0;z-index:99;background:#111;color:#fff;padding:40px;font:14px system-ui">' +
        '<h2>Studio data missing</h2><p>Run <code>python studio/build_data.py</code>, then reload.</p>' +
        '<pre style="color:#f88">' + e.message + '</pre></div>');
      return;
    }

    refVid = $('refVid'); finVid = $('finVid');
    refVid.muted = true; finVid.muted = true;
    // basic error reporting
    finVid.addEventListener('error', () => showToast('Final MP4 failed to load — check studio/server.py'));
    refVid.addEventListener('error', () => showToast('Reference MP4 failed to load'));
    diffVid.addEventListener('error', () => showToast('Diff stream missing — run: python studio/build_diff.py'));

    bind();
    const qm = params.get('mode');
    const mode = ['ref', 'final', 'plate', 'split', 'diff'].includes(qm) ? qm : 'final';
    setMode(mode);

    let f = 0;
    if (params.has('frame')) f = parseInt(params.get('frame'), 10) || 0;
    else if (params.has('t')) f = Math.round((parseFloat(params.get('t')) || 0) * FPS);
    else if (params.has('shot')) f = state.data.shots[clamp((parseInt(params.get('shot'), 10) || 1) - 1, 0, state.data.shots.length - 1)].startFrame;
    f = clamp(f, 0, state.data.meta.frames - 1);

    el.specChip.textContent = '9:16 · 30 fps · no audio';
    document.getElementById('shotCount').textContent = state.data.shots.length;
    $('gateVer').textContent = state.data.meta.gate.version;
    $('gateStats').textContent = state.data.meta.gate.mean.toFixed(2) + ' / ' + state.data.meta.gate.max.toFixed(2);
    $('gateOver').textContent = state.data.meta.gate.over15 + ' / ' + state.data.meta.frames;
    document.getElementById('scrub').max = String(state.data.meta.frames - 1);

    state.ready = true;
    setFrame(f, { seek: true });

    if (window.Timeline && Timeline.init) Timeline.init(Studio);
    if (state.still) {
      document.title = 'Still · Captain Instant · ' + (f / FPS).toFixed(2) + 's';
    }
  }

  return {
    state, init, setFrame, seekTo, seekShot, stepFrame, prevShot, nextShot, setMode,
    togglePlay, play, pause, exportPNG, showToast, shotAtFrame, nearestAnchor,
    fmtTime, fmtShort, updateUI, updatePlayIcon, stillURL,
  };
})();
window.Studio = Studio;
window.addEventListener('DOMContentLoaded', Studio.init);
