/* TRACED STUDIO — Deep Analysis
   Vanilla canvas rendering: MAE timeline, distributions, curves,
   sortable shot explorer, worst-frame grid, palette, anchors and findings.
   Data: data/episode.json, data/frames.json, data/anchors.json */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const FPS = 30;
  const FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif';
  const MONO = 'ui-monospace,"SF Mono","Cascadia Mono",Consolas,monospace';
  const COL = {
    good: '#30d158',
    mid: '#ffd60a',
    bad: '#ff453a',
    acc: '#0a84ff',
    accHi: '#63b3ff',
    txt: '#f5f5f7',
    dim: 'rgba(235,235,245,.64)',
    dim2: 'rgba(235,235,245,.38)',
    grid: 'rgba(255,255,255,.055)',
    axis: 'rgba(255,255,255,.12)'
  };

  const state = {
    episodes: [],
    episodeCfg: null,
    episodeId: 'captain-instant-ep1',
    episode: null,
    frames: null,
    anchors: null,
    sortKey: 'i',
    sortDir: 1,
    filter: '',
    tipVisible: false,
    hoverFrame: -1
  };
  function studioHref(query) {
    const base = 'index.html?ep=' + encodeURIComponent(state.episodeId);
    return query ? base + '&' + query : base;
  }

  /* ---------- formatting ---------- */
  const nf = new Intl.NumberFormat('en-US');
  const int = n => nf.format(n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = n => String(n).padStart(2, '0');
  const pad3 = n => String(n).padStart(3, '0');
  const pad5 = n => String(n).padStart(5, '0');
  const fmt2 = v => Number(v).toFixed(2);
  const f1 = v => Number(v).toFixed(1);
  const fmtR = r => (r < 0 ? '−' : '') + Math.abs(r).toFixed(2);

  function fmtTime(t) {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return String(m).padStart(2, '0') + ':' + s.toFixed(3).padStart(6, '0');
  }
  function fmtClock(t) {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + s.toFixed(3).padStart(6, '0');
  }
  function fmtShort(t) {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + s.toFixed(2).padStart(5, '0');
  }
  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }
  function tierOf(v) {
    return v >= 12 ? 'bad' : v >= 8 ? 'mid' : 'good';
  }
  function tierLabel(v) {
    return v >= 12 ? 'high' : v >= 8 ? 'watch' : 'excellent';
  }
  function avg(list) {
    if (!list.length) return 0;
    return list.reduce((a, b) => a + b, 0) / list.length;
  }
  function median(list) {
    if (!list.length) return 0;
    const s = list.slice().sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function shotAtFrame(frame) {
    const shots = state.episode.shots;
    let lo = 0, hi = shots.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const s = shots[mid];
      if (frame < s.startFrame) hi = mid - 1;
      else if (frame >= s.endFrame) lo = mid + 1;
      else return s;
    }
    return shots[clamp(lo, 0, shots.length - 1)];
  }
  function corrMap() {
    const map = {};
    for (const c of state.episode.analysis.correlations) map[c.label] = c.r;
    return map;
  }
  function topShots(n) {
    return state.episode.shots
      .slice()
      .sort((a, b) => b.mae.mean - a.mae.mean)
      .slice(0, n || 3);
  }

  /* ---------- data ---------- */
  async function loadJSON(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(url + ' → HTTP ' + r.status);
    return r.json();
  }

  async function loadData() {
    const params = new URLSearchParams(location.search);
    const registry = await loadJSON('/studio/episodes.json').catch(() => ({
      default: 'captain-instant',
      episodes: [{ id: 'captain-instant', title: 'Captain Instant', subtitle: 'Captain Instant · Roblox Shorts', dataDir: '/studio/data' }],
    }));
    state.episodes = registry.episodes || [];
    const req = params.get('ep') || registry.default || 'captain-instant-ep1';
    state.episodeCfg = state.episodes.find(e => e.id === req) || state.episodes[0];
    state.episodeId = state.episodeCfg.id;

    const sel = $('epSelect');
    if (sel) {
      sel.innerHTML = '';
      for (const ep of state.episodes) {
        const opt = document.createElement('option');
        opt.value = ep.id;
        opt.textContent = ep.badge ? ep.title + ' (' + ep.badge + ')' : ep.title;
        if (ep.id === state.episodeId) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.addEventListener('change', e => {
        location.href = 'analysis.html?ep=' + encodeURIComponent(e.target.value);
      });
    }

    const dir = state.episodeCfg.dataDir;
    const anchorsPromise = loadJSON(dir + '/anchors.json').catch(() => null);
    const [episode, frames] = await Promise.all([
      loadJSON(dir + '/episode.json'),
      loadJSON(dir + '/frames.json')
    ]);
    state.episode = episode;
    state.frames = frames;
    state.anchors = await anchorsPromise;
    if (!episode || !episode.meta || !episode.shots || !frames || !Array.isArray(frames.mae)) {
      throw new Error('episode.json or frames.json has an unexpected shape');
    }
  }

  /* ---------- summary ---------- */
  function hydrateSummary() {
    const ep = state.episode;
    const m = ep.meta, g = m.gate, an = ep.analysis;
    const avgPlates = m.anchors / m.shots;
    const rate = m.anchors / m.duration;
    const tailPct = (g.over12 / m.frames) * 100;
    const tier = tierOf(g.mean);

    setText('gateVersion', g.version);
    setText('specChip', m.width + '×' + m.height + ' · ' + Math.round(m.fps) + ' fps · video-only');
    setText('heroShots', int(m.shots));
    setText('heroFrames', int(m.frames));
    setText('heroMean', fmt2(g.mean));
    setText('heroDuration', fmt2(m.duration) + ' s');
    setText('heroPlates', int(m.anchors));
    setText('heroQueue', int(g.over12));
    setText('heroQueuePct', tailPct.toFixed(1) + '%');
    setText('heroOver20', int(g.over20));
    setText('heroOver15', int(g.over15));
    setText('heroOver12', int(g.over12));

    setText('sumRuntime', fmt2(m.duration));
    setText('sumRuntimeSub', fmtTime(m.duration) + ' · ' + int(m.frames) + ' frames @ ' + Math.round(m.fps) + ' fps');
    setText('sumShots', int(m.shots));
    setText('sumShotsSub', 'median ' + fmt2(an.duration.median) + ' s · mean ' + fmt2(an.duration.mean) + ' s');
    setText('sumFrames', int(m.frames));
    setText('sumFramesSub', fmt2(m.duration) + ' s · every frame gated');
    setText('sumPlates', int(m.anchors));
    setText('sumPlatesSub', f1(avgPlates) + ' avg / shot · ' + f1(rate) + ' per sec');
    setText('sumGateMean', fmt2(g.mean));
    setText('sumGateMedian', fmt2(g.median));
    setText('sumGateP90', fmt2(g.p90));
    setText('sumGateP99', fmt2(g.p99));
    setText('sumGateMax', fmt2(g.max));
    setText('sumGateSub', 'Official exhaustive gate ' + g.version + ' · 360×640 half-res · all ' + int(m.frames) + ' frames');
    setText('sumOver20', int(g.over20));
    setText('sumOver15', int(g.over15));
    setText('sumOver12', int(g.over12));
    setText('sumTailSub', int(g.over12) + ' / ' + int(m.frames) + ' above 12 · ' + tailPct.toFixed(1) + '% of frames');
    setText('sumDeliver', m.width + '×' + m.height);
    setText('leverCount', int(g.over12));
    setText('tlRange', '0.000 – ' + m.duration.toFixed(3) + ' s · ' + int(m.frames) + ' frames');

    const gateTier = document.querySelector('.gateCard .tier');
    if (gateTier) {
      gateTier.className = 'tier ' + tier;
      gateTier.textContent = tierLabel(g.mean) + ' · half-res';
    }
    setText('brandSub', m.title + ' · Deep Analysis');
    setText('heroRuns', ep.scenes.length + ' colour-similarity runs');
    const back = $('backStudioLink');
    if (back) back.href = studioHref();
    const footStudio = $('footStudioLink');
    if (footStudio) footStudio.href = studioHref();
    const footBrand = $('footBrand');
    if (footBrand) footBrand.innerHTML = '<i></i>TRACED STUDIO · ' + (state.episodeCfg.subtitle || m.title);
    setText('footMeta', 'Gate ' + g.version + ' · ' + int(m.frames) + ' frames · generated ' + (m.generated || '2026-12-13'));
    const shotRunsMini = document.querySelector('.summaryGrid .statCard:nth-child(2) .miniMeta');
    if (shotRunsMini) shotRunsMini.textContent = ep.scenes.length + ' COLOUR RUNS';
    const deliverVer = document.querySelector('.summaryGrid .statCard:nth-child(7) .statSub');
    if (deliverVer) deliverVer.textContent = 'TRACED FINAL · ' + g.version;
    const tlLead = document.querySelector('.timelineCard .leadTitle span:last-child');
    if (tlLead) tlLead.textContent = '360×640 half-res · mean ' + fmt2(g.mean) + ' / max ' + fmt2(g.max);
    const distHead = document.querySelector('#distChart') && document.querySelector('#distChart').closest('.chartCard').querySelector('.chartHead span');
    if (distHead) distHead.textContent = int(m.frames) + ' frames · ' + ep.analysis.maeHistogram.length + ' bins';
    const durHead = document.querySelector('#durChart') && document.querySelector('#durChart').closest('.chartCard').querySelector('.chartHead span');
    if (durHead) durHead.textContent = int(m.shots) + ' shots · ' + ep.analysis.durationHistogram.length + ' bins';
    const shotMaeHead = document.querySelector('#shotMaeChart') && document.querySelector('#shotMaeChart').closest('.chartCard').querySelector('.chartHead span');
    if (shotMaeHead) shotMaeHead.textContent = 'SHOT 001–' + pad3(m.shots) + ' · gate mean ' + fmt2(g.mean);
    const corrHead = document.querySelector('.corrCard .chartHead span');
    if (corrHead) corrHead.textContent = 'PEARSON R · ' + int(m.shots) + ' SHOTS';
    const corrN = document.querySelector('.corrFoot span:last-child');
    if (corrN) corrN.textContent = 'n = ' + int(m.shots);
    const leverNums = document.querySelectorAll('.leverRows b');
    if (leverNums.length === 3) {
      leverNums[0].textContent = int(g.over20);
      leverNums[1].textContent = int(g.over15);
      leverNums[2].textContent = int(g.over12);
    }
    const secSubTl = document.querySelector('#timeline .secSub');
    if (secSubTl) secSubTl.textContent = 'The official gate across all ' + int(m.frames) + ' frames. Cut ticks mark every shot; red dots mark the ' + ep.worst.length + ' worst frames. Hover to inspect, click to open the diff.';
    const secSubShots = document.querySelector('#shots .secSub');
    if (secSubShots) secSubShots.textContent = 'All ' + int(m.shots) + ' shots, straight from episode.json. Sort any column, filter the list, or click a row to open that shot in the studio.';
    const secSubWorst = document.querySelector('#worst .secSub');
    if (secSubWorst) secSubWorst.textContent = 'The ' + ep.worst.length + ' highest-MAE frames in the gate, ranked. Each links directly to the frame in diff mode at ×3 amplification.';
    const secSubPal = document.querySelector('#palette .secSub');
    if (secSubPal) secSubPal.textContent = 'The episode-wide palette by share, and how the ' + int(m.anchors) + ' traced plates distribute across the cut.';
    document.title = 'Deep Analysis · ' + m.title + ' · Traced Studio';
  }

  /* ---------- palette ---------- */
  function hydratePalette() {
    const palette = state.episode.palette || [];
    const bar = $('paletteBar'), list = $('paletteList');
    if (!bar || !list) return;
    bar.replaceChildren();
    list.replaceChildren();
    bar.setAttribute('aria-label', 'Episode palette shares: ' +
      palette.map(p => p.hex + ' ' + f1(p.share) + '%').join(', '));

    palette.forEach(p => {
      const seg = document.createElement('i');
      seg.style.width = p.share + '%';
      seg.style.background = p.hex;
      seg.title = p.hex + ' · ' + f1(p.share) + '%';
      bar.appendChild(seg);

      const item = document.createElement('div');
      item.className = 'paletteSwatch';
      const sw = document.createElement('i');
      sw.style.background = p.hex;
      sw.setAttribute('aria-hidden', 'true');
      const meta = document.createElement('div');
      const hex = document.createElement('span');
      hex.textContent = p.hex;
      const share = document.createElement('small');
      share.textContent = f1(p.share) + '% share';
      meta.append(hex, share);
      item.append(sw, meta);
      item.title = p.hex + ' · ' + f1(p.share) + '% of episode palette';
      list.appendChild(item);
    });
  }

  /* ---------- anchors ---------- */
  function hydrateAnchors() {
    const ep = state.episode, m = ep.meta;
    const avgPlates = m.anchors / m.shots;
    const rate = m.anchors / m.duration;
    const gaps = ep.shots.map(s => s.maxGap);
    setText('anchorTotal', int(m.anchors));
    setText('anchorAvg', f1(avgPlates));
    setText('anchorRate', f1(rate));
    setText('anchorMedianGap', Math.round(median(gaps)) + 'f');
    setText('anchorMeanGap', f1(avg(gaps)) + 'f');

    const title = document.querySelector('.anchorCard h3');
    if (title) title.textContent = int(m.anchors) + ' plates for ' + int(m.frames) + ' frames.';

    const anchors = state.anchors;
    if (Array.isArray(anchors) && anchors.length) {
      const unique = new Set(anchors.map(a => a.frame)).size;
      const coverage = clamp((unique / m.frames) * 100, 0, 100);
      const frameAnchors = anchors.filter(a => a.kind === 'frame').length;
      const batchAnchors = anchors.length - frameAnchors;
      setText('anchorUnique', int(unique));
      setText('anchorCoverage', f1(coverage) + '%');
      const bar = $('anchorCoverageBar');
      if (bar) bar.style.width = f1(coverage) + '%';
      setText('anchorCoverageNote', int(unique) + ' of ' + int(m.frames) +
        ' frames carry at least one plate · ' + int(frameAnchors) + ' frame anchors + ' +
        int(batchAnchors) + ' batch plates.');
    } else {
      setText('anchorUnique', '—');
      setText('anchorCoverage', '—');
      const bar = $('anchorCoverageBar');
      if (bar) bar.style.width = '0%';
      setText('anchorCoverageNote', 'Plate totals from episode.json. Detailed coverage unavailable because data/anchors.json did not load.');
    }
  }

  /* ---------- correlations ---------- */
  function renderCorrelations() {
    const list = $('corrList');
    if (!list) return;
    const corrs = state.episode.analysis.correlations.slice().sort((a, b) => b.r - a.r);
    list.replaceChildren();
    corrs.forEach((c, idx) => {
      const row = document.createElement('div');
      row.className = 'corrRow' + (idx === 0 ? ' key' : '');
      row.setAttribute('role', 'listitem');
      row.title = c.label + ' · Pearson r = ' + fmtR(c.r);

      const name = document.createElement('div');
      name.className = 'corrName';
      name.textContent = c.label;
      if (idx === 0) {
        const tag = document.createElement('span');
        tag.className = 'keyTag';
        tag.textContent = 'DRIVER';
        name.appendChild(tag);
      }

      const track = document.createElement('div');
      track.className = 'corrTrack';
      const axis = document.createElement('div');
      axis.className = 'corrAxis';
      const bar = document.createElement('div');
      bar.className = 'corrBar ' + (c.r < 0 ? 'neg' : 'pos');
      bar.style.width = Math.min(50, Math.abs(c.r) * 50).toFixed(2) + '%';
      track.append(axis, bar);

      const val = document.createElement('div');
      val.className = 'corrVal';
      val.textContent = fmtR(c.r);

      row.append(name, track, val);
      list.appendChild(row);
    });
    const keyB = document.querySelector('.corrKeyNote b');
    if (keyB && corrs.length) keyB.textContent = corrs[0].label + ' r = ' + fmtR(corrs[0].r);
  }

  /* ---------- worst frames ---------- */
  function renderWorst() {
    const grid = $('worstGrid');
    if (!grid) return;
    const worst = (state.episode.worst || []).slice().sort((a, b) => a.rank - b.rank);
    grid.replaceChildren();

    worst.forEach(w => {
      const card = document.createElement('a');
      card.className = 'worstCard';
      card.href = studioHref('frame=' + w.frame + '&mode=diff');
      card.setAttribute('aria-label', 'Rank ' + w.rank + ': frame ' + w.frame +
        ', ' + fmtTime(w.t) + ', shot ' + (w.shot + 1) + ', MAE ' + fmt2(w.mae) + '. Open in diff mode.');
      card.innerHTML =
        '<div class="worstMedia">' +
          '<img src="' + w.image + '" alt="Worst frame rank ' + w.rank + ': frame ' + w.frame +
            ' at ' + fmtTime(w.t) + ', MAE ' + fmt2(w.mae) + '" loading="lazy" width="680" height="424">' +
          '<span class="rankBadge">#' + pad2(w.rank) + '</span>' +
          '<span class="maeBadge">' + fmt2(w.mae) + '</span>' +
        '</div>' +
        '<div class="worstInfo">' +
          '<div><span class="worstFrame">f' + pad5(w.frame) + '</span>' +
            '<span class="worstMeta">' + fmtClock(w.t) + ' · shot ' + pad3(w.shot + 1) + '</span></div>' +
          '<span class="worstOpen">diff →</span>' +
        '</div>';
      const img = card.querySelector('img');
      if (img) img.addEventListener('error', () => { img.style.opacity = '.14'; });
      grid.appendChild(card);
    });

    const first = worst[0];
    if (first) {
      const href = studioHref('frame=' + first.frame + '&mode=diff');
      const link = $('leverLink');
      if (link) link.href = href;
      const footWorst = $('footWorstLink');
      if (footWorst) footWorst.href = href;
    }
    const meta = document.querySelector('#worst .secMeta .specChip');
    if (meta && worst.length) {
      const maes = worst.map(w => w.mae);
      meta.textContent = 'Top ' + worst.length + ' · ' + fmt2(Math.min.apply(null, maes)) +
        '–' + fmt2(Math.max.apply(null, maes)) + ' MAE';
    }
  }

  /* ---------- notes generated from data ---------- */
  function hydrateNotes() {
    const ep = state.episode, m = ep.meta;
    const mae = state.frames.mae;
    const under12 = mae.filter(v => v < 12).length;
    const at12 = mae.filter(v => v === 12).length;
    const above12 = mae.filter(v => v > 12).length;

    setText('distNote', int(under12) + ' frames under 12 · ' + int(at12) + ' at 12 · ' +
      int(above12) + ' above · ' + int(m.gate.over20) + ' above 20.');

    const dh = ep.analysis.durationHistogram;
    const modal = dh.reduce((a, b) => (b.count > a.count ? b : a), dh[0]);
    setText('durNote', 'The cut is edited fast: ' + int(modal.count) + ' of ' +
      int(m.shots) + ' shots land in ' + modal.label + '. Median ' +
      fmt2(ep.analysis.duration.median) + ' s.');

    const top = topShots(2);
    if (top.length) {
      setText('shotMaeNote', 'Peak shot ' + (top[0].i + 1) + ' at ' + fmt2(top[0].mae.mean) +
        ' mean' + (top[1] ? '; shot ' + (top[1].i + 1) + ' at ' + fmt2(top[1].mae.mean) : '') +
        '. No shot mean crosses 12 — the tail is frame-level, not shot-level.');
    }

    const c = corrMap();
    const vis = $('visNote');
    if (vis) {
      vis.innerHTML = 'Brightness <b style="color:#63b3ff">r ' + fmtR(c['brightness'] ?? 0.37) +
        '</b> and motion <b style="color:#facc15">r ' + fmtR(c['motion'] ?? 0.35) +
        '</b> are secondary to detail. Left axis: brightness · right axis: motion.';
    }
    const sm = $('shotMaeChart');
    if (sm) sm.setAttribute('aria-label', 'Line chart of mean MAE for each of the ' +
      int(m.shots) + ' shots.');
  }

  /* ---------- findings ---------- */
  function renderFindings() {
    const ep = state.episode, m = ep.meta, g = m.gate;
    const body = $('findingsBody');
    if (!body) return;
    const c = corrMap();
    const top = topShots(2);
    const edge = c['edge density'] ?? 0.83;
    const anchorsR = c['anchors / sec'] ?? 0.57;
    const brightR = c['brightness'] ?? 0.37;
    const motionR = c['motion'] ?? 0.35;
    const tailPct = (g.over12 / m.frames) * 100;
    const shotA = top[0] ? top[0].i + 1 : 33;
    const shotB = top[1] ? top[1].i + 1 : 72;

    body.innerHTML =
      '<h3>Dense detail is the residual driver.</h3>' +
      '<p>Edge density is the strongest signal in the cut: <b>r = ' + fmtR(edge) +
        '</b> against shot MAE. The next-best predictors are much weaker — anchors/sec at <b>r = ' +
        fmtR(anchorsR) + '</b>, brightness at <b>' + fmtR(brightR) + '</b>, and motion at <b>' +
        fmtR(motionR) + '</b>. The trace is not failing because the camera moves or the grade shifts; ' +
        'it is losing detail where the frame is busiest.</p>' +
      '<p>The distribution is tight overall. <b>' + ((1 - g.over12 / m.frames) * 100).toFixed(1) + '% of frames sit at or below 12 MAE</b>, ' +
        '<b>0 frames pass 20</b>, and only <b>' + int(g.over15) + '</b> pass 15. ' +
        'The ' + int(m.frames) + '-frame mean is <b>' + fmt2(g.mean) + '</b> with a <b>' +
        fmt2(g.median) + '</b> median; the tail is a small, high-edge queue, not a systemic miss.</p>' +
      '<p>The remaining lever is targeted: <b>K128+ retrace of the ' + int(g.over12) +
        ' frames above 12</b>. Those frames are ' + tailPct.toFixed(1) + '% of the cut, so a selective ' +
        'pass buys more headroom than another global pass. Edge-dense shots — beginning with shot ' +
        shotA + ' (' + fmt2(top[0] ? top[0].mae.mean : 11.31) + ' mean) and shot ' + shotB +
        ' (' + fmt2(top[1] ? top[1].mae.mean : 11.24) + ') — are the first candidates.</p>' +
      '<div class="findingStats">' +
        '<span class="fChip acc">edge density <b>r ' + fmtR(edge) + '</b></span>' +
        '<span class="fChip">anchors/sec <b>' + fmtR(anchorsR) + '</b></span>' +
        '<span class="fChip">motion <b>' + fmtR(motionR) + '</b></span>' +
        '<span class="fChip">&gt;12 <b>' + int(g.over12) + '</b></span>' +
        '<span class="fChip">&gt;20 <b>' + int(g.over20) + '</b></span>' +
      '</div>';
  }

  /* ---------- shot explorer ---------- */
  function buildTableRows() {
    state.rows = state.episode.shots.map(s => {
      const r = {
        i: s.i + 1,
        start: s.start,
        end: s.end,
        duration: s.duration,
        frames: s.frames,
        maeMean: s.mae.mean,
        maeMax: s.mae.max,
        plates: s.anchorCount,
        gap: s.maxGap,
        brightness: s.vis.brightness,
        motion: s.vis.motion,
        edge: s.vis.edge,
        scene: s.scene
      };
      r.search = [
        String(r.i), pad3(r.i), 'shot ' + r.i, 'run ' + (r.scene + 1), 'block ' + (Math.floor((r.i - 1) / 12) + 1),
        fmtClock(r.start), fmtClock(r.end), fmtShort(r.start), fmtShort(r.end),
        fmt2(r.duration), String(r.frames), fmt2(r.maeMean), fmt2(r.maeMax),
        String(r.plates), String(r.gap), fmt2(r.brightness), fmt2(r.motion), fmt2(r.edge)
      ].join(' ').toLowerCase();
      return r;
    });
  }

  function sortValue(r, key) {
    switch (key) {
      case 'i': return r.i;
      case 'start': return r.start;
      case 'duration': return r.duration;
      case 'frames': return r.frames;
      case 'maeMean': return r.maeMean;
      case 'maeMax': return r.maeMax;
      case 'plates': return r.plates;
      case 'gap': return r.gap;
      case 'brightness': return r.brightness;
      case 'motion': return r.motion;
      case 'edge': return r.edge;
      default: return r.i;
    }
  }

  function updateSortHeaders() {
    document.querySelectorAll('#shotTable thead button[data-sort]').forEach(btn => {
      const th = btn.closest('th');
      const active = btn.dataset.sort === state.sortKey;
      if (active) {
        th.setAttribute('aria-sort', state.sortDir === 1 ? 'ascending' : 'descending');
        let glyph = btn.querySelector('.sortGlyph');
        if (!glyph) {
          glyph = document.createElement('span');
          glyph.className = 'sortGlyph';
          btn.appendChild(glyph);
        }
        glyph.textContent = state.sortDir === 1 ? '↑' : '↓';
        glyph.setAttribute('aria-hidden', 'true');
      } else {
        th.removeAttribute('aria-sort');
        const glyph = btn.querySelector('.sortGlyph');
        if (glyph) glyph.remove();
      }
    });
  }

  function renderShotTable() {
    const body = $('shotBody');
    if (!body) return;
    const q = state.filter;
    const rows = state.rows.filter(r => !q || r.search.includes(q));
    rows.sort((a, b) => {
      const av = sortValue(a, state.sortKey);
      const bv = sortValue(b, state.sortKey);
      if (av !== bv) return (av < bv ? -1 : 1) * state.sortDir;
      return a.i - b.i;
    });

    body.replaceChildren();
    if (!rows.length) {
      const tr = document.createElement('tr');
      tr.className = 'emptyRow';
      const td = document.createElement('td');
      td.colSpan = 11;
      td.textContent = 'No shots match that filter.';
      tr.appendChild(td);
      body.appendChild(tr);
    } else {
      const frag = document.createDocumentFragment();
      rows.forEach(r => {
        const tr = document.createElement('tr');
        tr.tabIndex = 0;
        tr.dataset.shot = String(r.i);
        tr.setAttribute('aria-label', 'Open shot ' + r.i + ' in the studio, MAE mean ' + fmt2(r.maeMean));
        tr.innerHTML =
          '<td><div class="shotCell"><span class="shotNum">' + pad3(r.i) + '</span>' +
            '<span class="scenePill" title="Colour-similarity run (statistical, not an editorial scene)">R' + pad2(r.scene + 1) + '</span>' +
            '<span class="rowGo" aria-hidden="true">→</span></div></td>' +
          '<td class="timeCell textCol">' + fmtClock(r.start) + '–' + fmtClock(r.end) + '</td>' +
          '<td class="durCell">' + fmt2(r.duration) + 's</td>' +
          '<td class="numCell">' + int(r.frames) + '</td>' +
          '<td><span class="maeCell ' + tierOf(r.maeMean) + '">' + fmt2(r.maeMean) + '</span></td>' +
          '<td class="numCell">' + fmt2(r.maeMax) + '</td>' +
          '<td class="plateCell">' + int(r.plates) + '</td>' +
          '<td class="gapCell">' + r.gap + 'f</td>' +
          '<td class="numCell">' + Math.round(r.brightness) + '</td>' +
          '<td class="numCell">' + fmt2(r.motion) + '</td>' +
          '<td class="numCell">' + fmt2(r.edge) + '</td>';
        frag.appendChild(tr);
      });
      body.appendChild(frag);
    }

    setText('shotCount', rows.length + ' of ' + state.rows.length + ' shots');
    updateSortHeaders();
  }

  function openShot(n) {
    window.location.href = studioHref('shot=' + n);
  }

  function initTable() {
    buildTableRows();
    const body = $('shotBody');
    const filter = $('shotFilter');
    if (!body) return;

    document.querySelectorAll('#shotTable thead button[data-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (state.sortKey === key) {
          state.sortDir *= -1;
        } else {
          state.sortKey = key;
          state.sortDir = (key === 'i' || key === 'start') ? 1 : -1;
        }
        renderShotTable();
      });
    });

    body.addEventListener('click', e => {
      const tr = e.target.closest('tr[data-shot]');
      if (tr) openShot(Number(tr.dataset.shot));
    });
    body.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const tr = e.target.closest('tr[data-shot]');
      if (!tr) return;
      e.preventDefault();
      openShot(Number(tr.dataset.shot));
    });

    if (filter) {
      filter.addEventListener('input', () => {
        state.filter = filter.value.trim().toLowerCase();
        renderShotTable();
      });
    }
    renderShotTable();
  }

  /* ---------- canvas engine ---------- */
  const chartJobs = [];
  let chartResizeBound = false;

  function registerCanvas(id, draw) {
    const cv = $(id);
    if (!cv) return null;
    const job = { canvas: cv, draw: draw, queued: false };
    job.schedule = () => {
      if (job.queued) return;
      job.queued = true;
      requestAnimationFrame(() => {
        job.queued = false;
        const fit = fitCanvas(cv);
        if (!fit) return;
        try {
          job.draw(fit.ctx, fit.w, fit.h);
        } catch (err) {
          console.error('Chart draw failed for #' + id, err);
        }
      });
    };
    chartJobs.push(job);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => job.schedule());
      ro.observe(cv);
      job.ro = ro;
    }
    job.schedule();
    return job;
  }

  function fitCanvas(cv) {
    const rect = cv.getBoundingClientRect();
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (w < 8 || h < 8) return null;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  function niceStep(range, count) {
    if (!isFinite(range) || range <= 0) return 1;
    const raw = range / Math.max(1, count);
    const exp = Math.floor(Math.log10(raw));
    const f = raw / Math.pow(10, exp);
    let nf;
    if (f <= 1) nf = 1;
    else if (f <= 2) nf = 2;
    else if (f <= 2.5) nf = 2.5;
    else if (f <= 5) nf = 5;
    else nf = 10;
    return nf * Math.pow(10, exp);
  }
  function niceMax(v, count) {
    if (!isFinite(v) || v <= 0) return 1;
    const step = niceStep(v, count || 4);
    return Math.ceil(v / step) * step;
  }
  function axisTicks(max, count) {
    const step = niceStep(max, count || 4);
    const out = [];
    for (let v = 0; v <= max + step * 0.001; v += step) {
      out.push(Number(v.toFixed(6)));
      if (out.length > 20) break;
    }
    return out;
  }
  function roundTop(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h));
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }
  function countColor(v) {
    return v >= 12 ? COL.bad : v >= 8 ? COL.mid : COL.good;
  }
  function binTier(label) {
    const nums = String(label).split('-').map(v => parseFloat(v)).filter(v => isFinite(v));
    if (nums.length > 1) return tierOf((nums[0] + nums[1]) / 2);
    if (nums.length === 1) return tierOf(nums[0] + 1);
    return 'good';
  }

  /* ---------- MAE distribution ---------- */
  function drawDistChart(ctx, w, h) {
    const hist = state.episode.analysis.maeHistogram;
    if (!hist || !hist.length) return;
    const m = { l: 36, r: 10, t: 21, b: 29 };
    const pw = Math.max(20, w - m.l - m.r);
    const ph = Math.max(20, h - m.t - m.b);
    const slot = pw / hist.length;
    const max = niceMax(Math.max.apply(null, hist.map(d => d.count)), 4);
    const ticks = axisTicks(max, 4);
    const base = m.t + ph;
    const yOf = v => base - (v / max) * ph;

    ctx.fillStyle = 'rgba(255,69,58,.035)';
    ctx.fillRect(m.l + slot * 5, m.t, pw - slot * 5, ph);

    ctx.font = '500 8px ' + FONT;
    ctx.textBaseline = 'middle';
    ticks.forEach(t => {
      const y = Math.round(yOf(t)) + 0.5;
      ctx.strokeStyle = t === 0 ? 'rgba(255,255,255,.13)' : COL.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.l, y);
      ctx.lineTo(m.l + pw, y);
      ctx.stroke();
      ctx.fillStyle = COL.dim2;
      ctx.textAlign = 'right';
      ctx.fillText(int(t), m.l - 6, y);
    });

    hist.forEach((d, i) => {
      const bw = Math.min(42, slot * 0.62);
      const x = m.l + slot * i + slot / 2 - bw / 2;
      const y = yOf(d.count);
      const bh = Math.max(d.count ? 1 : 0, base - y);
      if (d.count) {
        const tier = binTier(d.label);
        const color = tier === 'bad' ? COL.bad : tier === 'mid' ? COL.mid : COL.good;
        ctx.save();
        ctx.globalAlpha = tier === 'bad' ? 0.88 : 0.74;
        ctx.fillStyle = color;
        roundTop(ctx, x, y, bw, bh, 2.5);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(255,69,58,.38)';
        ctx.fillRect(x, base - 1, bw, 1);
      }
      ctx.fillStyle = d.count ? COL.dim : COL.dim2;
      ctx.font = '600 8.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(int(d.count), x + bw / 2, Math.max(9, y - 4));
    });

    ctx.font = (w < 430 ? '500 7px ' : '500 7.8px ') + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const labels = hist.map(d => d.label);
    labels.forEach((label, i) => {
      ctx.fillStyle = i >= 5 ? 'rgba(255,107,99,.65)' : COL.dim2;
      ctx.fillText(label, m.l + slot * i + slot / 2, base + 7);
    });
  }

  /* ---------- shot duration histogram ---------- */
  function drawDurChart(ctx, w, h) {
    const hist = state.episode.analysis.durationHistogram;
    if (!hist || !hist.length) return;
    const m = { l: 31, r: 10, t: 21, b: 29 };
    const pw = Math.max(20, w - m.l - m.r);
    const ph = Math.max(20, h - m.t - m.b);
    const slot = pw / hist.length;
    const max = niceMax(Math.max.apply(null, hist.map(d => d.count)), 4);
    const ticks = axisTicks(max, 4);
    const base = m.t + ph;
    const yOf = v => base - (v / max) * ph;
    const modal = hist.reduce((a, b) => (b.count > a.count ? b : a), hist[0]);

    ctx.font = '500 8px ' + FONT;
    ctx.textBaseline = 'middle';
    ticks.forEach(t => {
      const y = Math.round(yOf(t)) + 0.5;
      ctx.strokeStyle = t === 0 ? 'rgba(255,255,255,.13)' : COL.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.l, y);
      ctx.lineTo(m.l + pw, y);
      ctx.stroke();
      ctx.fillStyle = COL.dim2;
      ctx.textAlign = 'right';
      ctx.fillText(int(t), m.l - 6, y);
    });

    hist.forEach((d, i) => {
      const bw = Math.min(46, slot * 0.62);
      const x = m.l + slot * i + slot / 2 - bw / 2;
      const y = yOf(d.count);
      const bh = Math.max(d.count ? 1 : 0, base - y);
      if (d.count) {
        const grad = ctx.createLinearGradient(0, y, 0, base);
        grad.addColorStop(0, d === modal ? 'rgba(99,179,255,.92)' : 'rgba(10,132,255,.62)');
        grad.addColorStop(1, d === modal ? 'rgba(10,132,255,.34)' : 'rgba(10,132,255,.10)');
        ctx.fillStyle = grad;
        roundTop(ctx, x, y, bw, bh, 2.5);
        ctx.fill();
      }
      ctx.fillStyle = COL.dim;
      ctx.font = '600 8.5px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(int(d.count), x + bw / 2, Math.max(9, y - 4));
    });

    ctx.font = (w < 430 ? '500 7px ' : '500 7.8px ') + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    hist.forEach((d, i) => {
      ctx.fillStyle = d === modal ? 'rgba(99,179,255,.9)' : COL.dim2;
      ctx.fillText(d.label, m.l + slot * i + slot / 2, base + 7);
    });
  }

  /* ---------- per-shot mean MAE ---------- */
  function drawShotMaeChart(ctx, w, h) {
    const shots = state.episode.shots;
    const n = shots.length;
    if (n < 2) return;
    const vals = shots.map(s => s.mae.mean);
    const m = { l: 35, r: 14, t: 18, b: 26 };
    const pw = Math.max(20, w - m.l - m.r);
    const ph = Math.max(20, h - m.t - m.b);
    const maxY = 13;
    const base = m.t + ph;
    const yOf = v => base - (clamp(v, 0, maxY) / maxY) * ph;
    const xOf = i => m.l + (i / (n - 1)) * pw;

    ctx.fillStyle = 'rgba(255,69,58,.025)';
    ctx.fillRect(m.l, m.t, pw, yOf(12) - m.t);
    ctx.fillStyle = 'rgba(255,214,10,.018)';
    ctx.fillRect(m.l, yOf(12), pw, yOf(8) - yOf(12));

    [0, 4, 8, 12].forEach(t => {
      const y = Math.round(yOf(t)) + 0.5;
      ctx.strokeStyle = t === 8 ? 'rgba(255,214,10,.22)' : t === 12 ? 'rgba(255,69,58,.3)' : t === 0 ? 'rgba(255,255,255,.13)' : COL.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.l, y);
      ctx.lineTo(m.l + pw, y);
      ctx.stroke();
      ctx.fillStyle = t === 8 ? 'rgba(255,214,10,.65)' : t === 12 ? 'rgba(255,107,99,.75)' : COL.dim2;
      ctx.font = '500 8px ' + FONT;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(t), m.l - 6, y);
    });

    state.episode.scenes.forEach(sc => {
      if (!sc.shotStart) return;
      const x = Math.round(xOf(sc.shotStart)) + 0.5;
      ctx.fillStyle = 'rgba(10,132,255,.07)';
      ctx.fillRect(x, m.t, 1, ph);
    });

    const area = ctx.createLinearGradient(0, m.t, 0, base);
    area.addColorStop(0, 'rgba(10,132,255,.22)');
    area.addColorStop(1, 'rgba(10,132,255,.015)');
    ctx.beginPath();
    ctx.moveTo(m.l, base);
    vals.forEach((v, i) => ctx.lineTo(xOf(i), yOf(v)));
    ctx.lineTo(m.l + pw, base);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    let runStart = 0;
    let runTier = tierOf(vals[0]);
    const strokeRun = (a, b, tier) => {
      if (b <= a) return;
      ctx.beginPath();
      for (let i = a; i <= b; i++) {
        const x = xOf(i), y = yOf(vals[i]);
        if (i === a) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = tier === 'bad' ? COL.bad : tier === 'mid' ? COL.mid : COL.good;
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    for (let i = 1; i < n; i++) {
      const tier = tierOf(vals[i]);
      if (tier !== runTier) {
        strokeRun(runStart, i, runTier);
        runStart = i;
        runTier = tier;
      }
    }
    strokeRun(runStart, n - 1, runTier);

    const marks = shots.map((s, i) => ({ s: s, i: i }))
      .sort((a, b) => b.s.mae.mean - a.s.mae.mean)
      .slice(0, 3);
    marks.forEach((entry, idx) => {
      const x = xOf(entry.i), y = yOf(entry.s.mae.mean);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = countColor(entry.s.mae.mean);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,11,.8)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      const label = 'S' + pad2(entry.s.i + 1) + ' ' + fmt2(entry.s.mae.mean);
      ctx.font = '600 8px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const lx = clamp(x, m.l + 28, m.l + pw - 28);
      ctx.fillStyle = idx === 0 ? 'rgba(245,245,247,.9)' : COL.dim;
      ctx.fillText(label, lx, Math.max(9, y - 7));
    });

    ctx.font = '500 8px ' + FONT;
    ctx.fillStyle = COL.dim2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const shotStep = n <= 40 ? 5 : 20;
    const shotTicks = [1];
    for (let t = shotStep; t < n; t += shotStep) shotTicks.push(t);
    if (shotTicks[shotTicks.length - 1] !== n) shotTicks.push(n);
    shotTicks.forEach(t => {
      const x = xOf(t - 1);
      ctx.fillText(String(t), clamp(x, m.l + 7, m.l + pw - 7), base + 7);
    });
  }

  /* ---------- brightness / motion ---------- */
  function drawVisChart(ctx, w, h) {
    const shots = state.episode.shots;
    const n = shots.length;
    if (n < 2) return;
    const bright = shots.map(s => s.vis.brightness);
    const motion = shots.map(s => s.vis.motion);
    const bMax = niceMax(Math.max.apply(null, bright), 4);
    const mMax = niceMax(Math.max.apply(null, motion), 4);
    const m = { l: 34, r: 36, t: 18, b: 26 };
    const pw = Math.max(20, w - m.l - m.r);
    const ph = Math.max(20, h - m.t - m.b);
    const base = m.t + ph;
    const xOf = i => m.l + (i / (n - 1)) * pw;
    const yB = v => base - (clamp(v, 0, bMax) / bMax) * ph;
    const yM = v => base - (clamp(v, 0, mMax) / mMax) * ph;
    const bTicks = axisTicks(bMax, 4);
    const mTicks = axisTicks(mMax, 4);

    ctx.font = '500 7.5px ' + FONT;
    bTicks.forEach(t => {
      const y = Math.round(yB(t)) + 0.5;
      ctx.strokeStyle = t === 0 ? 'rgba(255,255,255,.13)' : COL.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.l, y);
      ctx.lineTo(m.l + pw, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(99,179,255,.55)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(int(t), m.l - 6, y);
    });
    mTicks.forEach(t => {
      const y = yB((t / mMax) * bMax);
      ctx.fillStyle = 'rgba(255,214,10,.55)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(int(t), m.l + pw + 6, y);
    });

    state.episode.scenes.forEach(sc => {
      if (!sc.shotStart) return;
      const x = Math.round(xOf(sc.shotStart)) + 0.5;
      ctx.fillStyle = 'rgba(10,132,255,.055)';
      ctx.fillRect(x, m.t, 1, ph);
    });

    const area = ctx.createLinearGradient(0, m.t, 0, base);
    area.addColorStop(0, 'rgba(99,179,255,.13)');
    area.addColorStop(1, 'rgba(99,179,255,.01)');
    ctx.beginPath();
    ctx.moveTo(m.l, base);
    bright.forEach((v, i) => ctx.lineTo(xOf(i), yB(v)));
    ctx.lineTo(m.l + pw, base);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    ctx.beginPath();
    motion.forEach((v, i) => {
      const x = xOf(i), y = yM(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = 'rgba(255,214,10,.78)';
    ctx.lineWidth = 1.15;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.beginPath();
    bright.forEach((v, i) => {
      const x = xOf(i), y = yB(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = 'rgba(99,179,255,.92)';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.font = '500 8px ' + FONT;
    ctx.fillStyle = COL.dim2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const visStep = n <= 40 ? 5 : 20;
    const visTicks = [1];
    for (let t = visStep; t < n; t += visStep) visTicks.push(t);
    if (visTicks[visTicks.length - 1] !== n) visTicks.push(n);
    visTicks.forEach(t => {
      const x = xOf(t - 1);
      ctx.fillText(String(t), clamp(x, m.l + 7, m.l + pw - 7), base + 7);
    });
  }

  function initCharts() {
    registerCanvas('distChart', drawDistChart);
    registerCanvas('durChart', drawDurChart);
    registerCanvas('shotMaeChart', drawShotMaeChart);
    registerCanvas('visChart', drawVisChart);
    if (!chartResizeBound) {
      chartResizeBound = true;
      window.addEventListener('resize', () => chartJobs.forEach(job => job.schedule()));
    }
  }

  /* ---------- MAE timeline ---------- */
  function timelineGeometry(w, h, n, duration) {
    const left = w < 470 ? 32 : 44;
    const right = 14;
    const top = 18;
    const bottom = h < 250 ? 23 : 28;
    const pw = Math.max(10, w - left - right);
    const ph = Math.max(10, h - top - bottom);
    const maxY = 16;
    return {
      l: left, r: right, t: top, b: bottom, pw: pw, ph: ph, maxY: maxY,
      xOf: f => left + (clamp(f, 0, n - 1) / Math.max(1, n - 1)) * pw,
      yOf: v => top + (1 - clamp(v, 0, maxY) / maxY) * ph,
      xOfTime: t => left + clamp(t / duration, 0, 1) * pw
    };
  }

  function drawTimelineBase(ctx, w, h, tip) {
    const mae = state.frames.mae;
    const n = mae.length;
    const duration = state.episode.meta.duration;
    const g = timelineGeometry(w, h, n, duration);
    const base = g.t + g.ph;

    ctx.fillStyle = 'rgba(48,209,88,.018)';
    ctx.fillRect(g.l, g.yOf(8), g.pw, g.yOf(0) - g.yOf(8));
    ctx.fillStyle = 'rgba(255,214,10,.022)';
    ctx.fillRect(g.l, g.yOf(12), g.pw, g.yOf(8) - g.yOf(12));
    ctx.fillStyle = 'rgba(255,69,58,.028)';
    ctx.fillRect(g.l, g.t, g.pw, g.yOf(12) - g.t);

    ctx.font = '500 8.5px ' + FONT;
    ctx.textBaseline = 'middle';
    [0, 4, 8, 12, 16].forEach(t => {
      const y = Math.round(g.yOf(t)) + 0.5;
      ctx.strokeStyle = t === 8 ? 'rgba(255,214,10,.26)' : t === 12 ? 'rgba(255,69,58,.34)' : t === 0 ? 'rgba(255,255,255,.13)' : COL.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.l, y);
      ctx.lineTo(g.l + g.pw, y);
      ctx.stroke();
      ctx.fillStyle = t === 8 ? 'rgba(255,214,10,.72)' : t === 12 ? 'rgba(255,107,99,.8)' : COL.dim2;
      ctx.textAlign = 'right';
      ctx.fillText(String(t), g.l - 7, y);
    });

    const bins = Math.max(1, Math.min(2000, Math.floor(g.pw)));
    const binMax = new Float64Array(bins);
    const binSum = new Float64Array(bins);
    const binCount = new Uint16Array(bins);
    for (let f = 0; f < n; f++) {
      const b = Math.min(bins - 1, Math.floor((f / Math.max(1, n - 1)) * bins));
      const v = mae[f];
      if (v > binMax[b]) binMax[b] = v;
      binSum[b] += v;
      binCount[b]++;
    }
    const binMean = new Float64Array(bins);
    for (let b = 0; b < bins; b++) {
      binMean[b] = binCount[b] ? binSum[b] / binCount[b] : 0;
    }
    const bx = b => g.l + (bins === 1 ? g.pw / 2 : (b / (bins - 1)) * g.pw);

    const grad = ctx.createLinearGradient(0, g.t, 0, base);
    grad.addColorStop(0, 'rgba(255,69,58,.33)');
    grad.addColorStop(0.249, 'rgba(255,69,58,.27)');
    grad.addColorStop(0.251, 'rgba(255,214,10,.2)');
    grad.addColorStop(0.499, 'rgba(255,214,10,.2)');
    grad.addColorStop(0.501, 'rgba(48,209,88,.17)');
    grad.addColorStop(1, 'rgba(48,209,88,.025)');
    ctx.beginPath();
    ctx.moveTo(g.l, base);
    for (let b = 0; b < bins; b++) ctx.lineTo(bx(b), g.yOf(binMax[b]));
    ctx.lineTo(g.l + g.pw, base);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    const runPath = (a, b, tier) => {
      if (b <= a) return;
      ctx.beginPath();
      for (let i = a; i <= b; i++) {
        const x = bx(i), y = g.yOf(binMean[i]);
        if (i === a) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = tier === 'bad' ? COL.bad : tier === 'mid' ? COL.mid : COL.good;
      ctx.globalAlpha = 0.96;
      ctx.lineWidth = 1.35;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    let runStart = 0;
    let runTier = tierOf(binMean[0]);
    for (let i = 1; i < bins; i++) {
      const tier = tierOf(binMean[i]);
      if (tier !== runTier) {
        runPath(runStart, i, runTier);
        runStart = i;
        runTier = tier;
      }
    }
    runPath(runStart, bins - 1, runTier);

    state.episode.shots.forEach(s => {
      const x = Math.round(g.xOf(s.startFrame)) + 0.5;
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.fillRect(x, g.t, 1, g.ph);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.fillRect(x, g.t, 1, 5);
    });
    state.episode.scenes.forEach(sc => {
      const s = state.episode.shots[sc.shotStart];
      if (!s) return;
      const x = Math.round(g.xOf(s.startFrame)) + 0.5;
      ctx.fillStyle = 'rgba(10,132,255,.5)';
      ctx.fillRect(x, g.t, 1.5, 9);
    });

    state.episode.worst.forEach(wr => {
      const x = g.xOf(wr.frame), y = g.yOf(wr.mae);
      ctx.strokeStyle = 'rgba(255,69,58,.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, g.t);
      ctx.lineTo(Math.round(x) + 0.5, base);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = COL.bad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });

    ctx.font = '500 8.5px ' + FONT;
    ctx.fillStyle = COL.dim2;
    ctx.textBaseline = 'top';
    const tStep = duration <= 65 ? 10 : 30;
    const tMax = Math.ceil(duration);
    for (let t = 0; t <= tMax; t += tStep) {
      const x = g.xOfTime(Math.min(t, duration));
      let align = 'center';
      if (t === 0) align = 'left';
      if (t + tStep > tMax) align = 'right';
      ctx.textAlign = align;
      ctx.fillText(t + 's', clamp(x, g.l, g.l + g.pw), base + 7);
    }

    if (state.tipVisible && state.hoverFrame >= 0) {
      const f = clamp(state.hoverFrame, 0, n - 1);
      const x = Math.round(g.xOf(f)) + 0.5;
      const y = g.yOf(mae[f]);
      const tier = tierOf(mae[f]);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x, g.t);
      ctx.lineTo(x, base);
      ctx.stroke();
      ctx.strokeStyle = tier === 'bad' ? 'rgba(255,69,58,.55)' : tier === 'mid' ? 'rgba(255,214,10,.45)' : 'rgba(48,209,88,.4)';
      ctx.beginPath();
      ctx.moveTo(g.l, y);
      ctx.lineTo(g.l + g.pw, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = tier === 'bad' ? COL.bad : tier === 'mid' ? COL.mid : COL.good;
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,11,.82)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    renderTimelineTip(tip, g, state.hoverFrame, w, h);
  }

  function renderTimelineTip(tip, g, frame, w, h) {
    if (!tip) return;
    if (!state.tipVisible || frame < 0) {
      tip.hidden = true;
      return;
    }
    const f = clamp(frame, 0, state.frames.mae.length - 1);
    const v = state.frames.mae[f];
    const s = shotAtFrame(f);
    const tier = tierOf(v);
    const color = tier === 'bad' ? COL.bad : tier === 'mid' ? COL.mid : COL.good;
    tip.innerHTML =
      '<div class="tipTop"><b>' + fmtTime(f / FPS) + '</b><span>f' + pad5(f) + '</span></div>' +
      '<div class="tipMae"><span>MAE</span><b style="color:' + color + '">' + fmt2(v) +
        '</b><span class="tier ' + tier + '">' + tierLabel(v) + '</span></div>' +
      '<div class="tipShot">SHOT ' + pad3(s.i + 1) + ' · ' + fmtShort(s.start) + '–' +
        fmtShort(s.end) + ' · ' + int(s.frames) + 'f</div>' +
      '<div class="tipGo">Click to open diff →</div>';
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    const x = g.xOf(f), y = g.yOf(v);
    let left = clamp(x - tw / 2, 6, w - tw - 6);
    let top = y - th - 12;
    if (top < 6) top = Math.min(h - th - 6, y + 14);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function initTimeline() {
    const cv = $('maeTimeline');
    const tip = $('tlTip');
    if (!cv) return;
    const mae = state.frames.mae;
    const n = mae.length;

    const job = registerCanvas('maeTimeline', (ctx, w, h) => drawTimelineBase(ctx, w, h, tip));
    if (!job) return;

    const frameAt = clientX => {
      const rect = cv.getBoundingClientRect();
      if (!rect.width) return -1;
      const g = timelineGeometry(rect.width, rect.height, n, state.episode.meta.duration);
      const x = clientX - rect.left;
      if (x < g.l - 3 || x > g.l + g.pw + 3) return -1;
      return Math.round(clamp((x - g.l) / g.pw, 0, 1) * (n - 1));
    };
    const show = f => {
      if (f < 0) {
        if (state.tipVisible) {
          state.tipVisible = false;
          job.schedule();
        }
        return;
      }
      state.tipVisible = true;
      if (state.hoverFrame !== f) {
        state.hoverFrame = f;
        job.schedule();
      } else if (tip && tip.hidden) {
        job.schedule();
      }
    };
    const hide = () => {
      state.tipVisible = false;
      job.schedule();
    };
    const openDiff = f => {
      if (f < 0) return;
      window.location.href = studioHref('frame=' + f + '&mode=diff');
    };

    cv.addEventListener('mousemove', e => show(frameAt(e.clientX)));
    cv.addEventListener('mouseleave', hide);
    cv.addEventListener('click', e => openDiff(frameAt(e.clientX)));
    cv.addEventListener('focus', () => {
      if (state.hoverFrame < 0) state.hoverFrame = 0;
      state.tipVisible = true;
      job.schedule();
    });
    cv.addEventListener('blur', hide);
    cv.addEventListener('keydown', e => {
      let f = state.hoverFrame < 0 ? 0 : state.hoverFrame;
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft') {
        e.preventDefault(); f = clamp(f - step, 0, n - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault(); f = clamp(f + step, 0, n - 1);
      } else if (e.key === 'Home') {
        e.preventDefault(); f = 0;
      } else if (e.key === 'End') {
        e.preventDefault(); f = n - 1;
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); openDiff(f); return;
      } else {
        return;
      }
      state.hoverFrame = f;
      state.tipVisible = true;
      job.schedule();
    });
  }

  /* ---------- boot ---------- */
  async function boot() {
    try {
      await loadData();
      hydrateSummary();
      hydratePalette();
      hydrateAnchors();
      hydrateNotes();
      renderCorrelations();
      renderWorst();
      renderFindings();
      initTable();
      initCharts();
      initTimeline();
      const bar = $('loadBar');
      if (bar) requestAnimationFrame(() => bar.classList.add('done'));
    } catch (err) {
      console.error(err);
      const be = $('bootError');
      if (be) {
        be.hidden = false;
        setText('bootErrorMsg', ' ' + err.message);
      }
      const bar = $('loadBar');
      if (bar) bar.classList.add('done');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
