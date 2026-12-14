/* TRACED STUDIO — shot list, MAE timeline, scrubber. */
const Timeline = (() => {
  'use strict';
  let S = null, API = null;
  let rows = new Map();
  let groups = [];
  let lastShot = -1, lastCur = -1;
  let heatBase = null, heatW = 0, heatH = 0, heatDpr = 1, hoverFrame = -1;

  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(3, '0');
  const fmtTime = t => {
    const m = Math.floor(t / 60), s = t - m * 60;
    return String(m).padStart(2, '0') + ':' + s.toFixed(3).padStart(6, '0');
  };
  const fmtShort = t => {
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + s.toFixed(2).padStart(5, '0');
  };
  const nframes = () => S.data.meta.frames;
  const getFps = () => S.data.meta.fps || 30;
  const getDuration = () => S.data.meta.duration || (nframes() / getFps());
  const maeAt = f => S.frames.mae[Math.max(0, Math.min(nframes() - 1, f))];

  function badgeClass(v) { return v >= 12 ? 'bad' : v >= 8 ? 'mid' : 'good'; }
  function tierColor(v) {
    // green -> amber -> red
    const t = Math.max(0, Math.min(1, (v - 6) / 8));
    const hue = 140 - 140 * t;
    return `hsl(${hue}, 78%, 54%)`;
  }

  function buildList() {
    const list = $('shotList');
    list.innerHTML = '';
    rows.clear();
    groups = [];
    const BLOCK = 12;
    let curBlock = -1, group = null;
    for (const s of S.data.shots) {
      const block = Math.floor(s.i / BLOCK);
      if (block !== curBlock) {
        curBlock = block;
        const last = Math.min(S.data.shots.length, (block + 1) * BLOCK);
        group = document.createElement('div');
        group.className = 'sceneGroup';
        group.dataset.block = String(block);
        const div = document.createElement('div');
        div.className = 'sceneDiv';
        div.innerHTML = '<span>Shots ' + pad(block * BLOCK + 1) + '–' + pad(last) +
          '</span><span>' + String(block + 1).padStart(2, '0') + '</span><i></i>';
        group.appendChild(div);
        list.appendChild(group);
        groups.push(group);
      }
      const b = document.createElement('button');
      b.className = 'shotRow';
      b.dataset.shot = String(s.i);
      b.setAttribute('role', 'option');
      const anchorIds = (S.anchorsByShot.get(s.i) || []).map(x => x.id).join(' ');
      const search = [
        String(s.i + 1), pad(s.i + 1), s.start.toFixed(3), s.end.toFixed(3),
        s.start.toFixed(2), s.end.toFixed(2), s.start.toFixed(1), s.end.toFixed(1),
        fmtShort(s.start), fmtShort(s.end), fmtTime(s.start), fmtTime(s.end),
        'block ' + (Math.floor(s.i / 12) + 1), 'run ' + (s.scene + 1), 'shot ' + (s.i + 1),
        s.mae.mean.toFixed(2), 'plate', s.anchorCount + ' plates', anchorIds,
        s.captions || '', s.setup || '',
      ].join(' ').toLowerCase();
      b.dataset.search = search;
      b.innerHTML =
        '<img class="thumb" loading="lazy" src="' + s.thumb + '" alt="">' +
        '<div class="shotInfo">' +
          '<div class="shotTop"><b>' + pad(s.i + 1) + '</b><span>' + fmtShort(s.start) + '–' + fmtShort(s.end) + '</span></div>' +
          '<div class="shotBottom"><span class="shotDur">' + s.duration.toFixed(2) + 's · ' + s.anchorCount + ' plates</span>' +
          '<span class="badge ' + badgeClass(s.mae.mean) + '">' + s.mae.mean.toFixed(1) + '</span></div>' +
        '</div>';
      group.appendChild(b);
      rows.set(s.i, b);
    }
    if (!list.dataset.bound) {
      list.dataset.bound = '1';
      list.addEventListener('click', e => {
        const row = e.target.closest('.shotRow');
        if (row) API.seekShot(parseInt(row.dataset.shot, 10));
      });
    }
  }

  function applyFilter() {
    const q = $('filter').value.trim().toLowerCase();
    for (const g of groups) {
      let any = false;
      g.querySelectorAll('.shotRow').forEach(row => {
        const show = !q || row.dataset.search.includes(q);
        row.style.display = show ? '' : 'none';
        if (show) any = true;
      });
      g.style.display = any ? '' : 'none';
    }
  }

  function buildHeatBase() {
    const cv = $('heat');
    const rect = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(rect.width));
    const h = 52;
    if (w === heatW && h === heatH && dpr === heatDpr && heatBase) return;
    heatW = w; heatH = h; heatDpr = dpr;
    const base = document.createElement('canvas');
    base.width = Math.round(w * dpr); base.height = Math.round(h * dpr);
    const ctx = base.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(8,8,11,.55)';
    ctx.fillRect(0, 0, w, h);

    const N = nframes();
    const fpp = N / w;
    const top = 4, bottom = h - 3;
    const maxV = 18;
    for (let x = 0; x < w; x++) {
      const f0 = Math.floor(x * fpp), f1 = Math.min(N, Math.max(f0 + 1, Math.floor((x + 1) * fpp)));
      let sum = 0;
      for (let f = f0; f < f1; f++) sum += S.frames.mae[f];
      const v = sum / (f1 - f0);
      const y = bottom - (Math.min(maxV, v) / maxV) * (bottom - top);
      ctx.fillStyle = tierColor(v);
      ctx.globalAlpha = 0.86;
      ctx.fillRect(x, y, 1, bottom - y);
    }
    ctx.globalAlpha = 1;

    // cut ticks
    ctx.fillStyle = 'rgba(255,255,255,.13)';
    for (const s of S.data.shots) {
      const x = Math.round(s.startFrame / N * w) + 0.5;
      ctx.fillRect(x, 0, 1, h);
    }
    // scene boundaries
    ctx.fillStyle = 'rgba(10,132,255,.45)';
    for (const sc of S.data.scenes) {
      const x = Math.round(S.data.shots[sc.shotStart].startFrame / N * w) + 0.5;
      ctx.fillRect(x, 0, 1.5, h);
    }
    // worst frames
    for (const wr of S.data.worst) {
      const x = Math.round(wr.frame / N * w) + 0.5;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.fillRect(x, 1, 1, 3);
    }
    // adaptive second labels
    const dur = getDuration();
    const step = dur <= 65 ? 10 : 30;
    ctx.font = '500 9px -apple-system,Segoe UI,sans-serif';
    ctx.fillStyle = 'rgba(235,235,245,.35)';
    ctx.textBaseline = 'bottom';
    for (let t = 0; t <= Math.ceil(dur); t += step) {
      const x = Math.min(w - 22, (t / Math.max(1, dur)) * w);
      ctx.fillText(t + 's', x + 2, h - 1);
    }
    heatBase = base;
  }

  function drawHeat() {
    const cv = $('heat');
    if (!cv || !cv.clientWidth) return;
    buildHeatBase();
    const dpr = heatDpr, w = heatW, h = heatH;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(heatBase, 0, 0, w, h);

    let hx = -1;
    if (hoverFrame >= 0) {
      hx = hoverFrame / nframes() * w;
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(Math.round(hx), 0, 1, h);
    }

    const x = S.cur / nframes() * w;
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(x), 0, 1.6, h);
    ctx.beginPath();
    ctx.moveTo(x - 4, 0); ctx.lineTo(x + 4, 0); ctx.lineTo(x, 5); ctx.closePath();
    ctx.fill();

    if (hoverFrame >= 0) {
      const v = maeAt(hoverFrame);
      const label = (hoverFrame / getFps()).toFixed(2) + 's · f' + hoverFrame + ' · MAE ' + v.toFixed(2);
      ctx.font = '600 10px -apple-system,Segoe UI,sans-serif';
      const tw = ctx.measureText(label).width;
      let bx = hx + 8;
      if (bx + tw + 14 > w) bx = hx - tw - 22;
      ctx.fillStyle = 'rgba(18,18,22,.94)';
      ctx.strokeStyle = 'rgba(255,255,255,.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, 7, tw + 12, 20, 5) : ctx.rect(bx, 7, tw + 12, 20);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 6, 18);
    }
  }

  function update(state) {
    S = state;
    const f = S.cur, s = S.shot;
    $('scrub').value = String(f);
    $('tlTime').textContent = fmtTime(f / getFps());
    $('tlFrame').textContent = 'f' + String(f).padStart(4, '0');
    if (s.i !== lastShot) {
      const prev = rows.get(lastShot);
      if (prev) { prev.classList.remove('active'); prev.setAttribute('aria-selected', 'false'); }
      const row = rows.get(s.i);
      if (row) {
        row.classList.add('active');
        row.setAttribute('aria-selected', 'true');
        if (lastShot >= 0) row.scrollIntoView({ block: 'nearest' });
      }
      lastShot = s.i;
    }
    if (f !== lastCur) { lastCur = f; drawHeat(); }
  }

  function init(studio) {
    API = studio;
    S = studio.state;
    lastShot = -1; lastCur = -1;
    heatBase = null;
    buildList();
    const filterEl = $('filter');
    const scrubEl = $('scrub');
    const heat = $('heat');
    if (!heat.dataset.bound) {
      heat.dataset.bound = '1';
      filterEl.addEventListener('input', applyFilter);
      scrubEl.addEventListener('input', e => API.seekTo(parseInt(e.target.value, 10)));
      const toFrame = e => {
        const r = heat.getBoundingClientRect();
        const x = Math.max(0, Math.min(r.width, e.clientX - r.left));
        return Math.round(x / r.width * (nframes() - 1));
      };
      heat.addEventListener('click', e => API.seekTo(toFrame(e)));
      heat.addEventListener('mousemove', e => {
        const f = toFrame(e);
        if (f !== hoverFrame) { hoverFrame = f; drawHeat(); }
      });
      heat.addEventListener('mouseleave', () => { hoverFrame = -1; drawHeat(); });
      window.addEventListener('resize', () => { heatBase = null; drawHeat(); });
    }
    update(S);
    requestAnimationFrame(drawHeat);
  }

  return { init, update, drawHeat, applyFilter };
})();
window.Timeline = Timeline;
