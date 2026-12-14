'use strict';

const fs = require('fs');
const path = require('path');
const Script = require('./ep1-script.js');

const OUT_DIR = path.join(__dirname, 'episodes', 'captain-delay');
const THUMB_DIR = path.join(OUT_DIR, 'thumbs');
const WORST_DIR = path.join(OUT_DIR, 'worst');

function escXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderShotThumbSVG(shot, captionOverride) {
  const pal = shot.palette;
  const skyTop = pal[0];
  const skyMid = pal[4] || '#2b3054';
  const accent = pal[1];
  const cyan = pal[2];
  const gold = pal[3];
  const capText = captionOverride || (shot.captions[0] ? shot.captions[0][2] : '');

  const isMech = shot.setup.includes('mech') || shot.setup.includes('villain') || shot.setup.includes('beam') || shot.setup.includes('freeze');
  const isCrowd = shot.setup.includes('crowd') || shot.setup.includes('mayor');
  const isBoom = shot.setup.includes('boom') || shot.setup.includes('shatter') || shot.setup.includes('dodge');

  let subject = '';
  if (isMech) {
    subject = `
      <rect x="44" y="102" width="92" height="68" fill="#53218c" stroke="#111" stroke-width="3"/>
      <rect x="30" y="96" width="22" height="36" fill="#7b2cbf" stroke="#111" stroke-width="2.5"/>
      <rect x="128" y="96" width="22" height="36" fill="#7b2cbf" stroke="#111" stroke-width="2.5"/>
      <rect x="66" y="70" width="48" height="34" fill="#2a1847" stroke="#111" stroke-width="2.5"/>
      <rect x="74" y="80" width="32" height="10" fill="#ffb703"/>
      <circle cx="90" cy="134" r="18" fill="#ffb703" stroke="#180d2c" stroke-width="3"/>
      <rect x="52" y="170" width="26" height="54" fill="#3a1a5e" stroke="#111" stroke-width="2.5"/>
      <rect x="102" y="170" width="26" height="54" fill="#3a1a5e" stroke="#111" stroke-width="2.5"/>`;
  } else if (isCrowd) {
    const cols = ['#e63946', '#2a9d8f', '#3a86ff', '#fb5607', '#8338ec'];
    subject = cols.map((c, idx) => {
      const x = 18 + idx * 32;
      const y = 166 + (idx % 2) * 14;
      return `<rect x="${x}" y="${y}" width="24" height="36" fill="${c}" stroke="#111" stroke-width="2"/>
        <rect x="${x + 3}" y="${y - 20}" width="18" height="18" rx="3" fill="#ffd29d" stroke="#111" stroke-width="2"/>`;
    }).join('') + `
      <rect x="28" y="108" width="54" height="24" fill="#f8f9fa" stroke="#111" stroke-width="2.5"/>
      <rect x="98" y="102" width="58" height="24" fill="#ffd60a" stroke="#111" stroke-width="2.5"/>`;
  } else {
    subject = `
      <polygon points="62,130 118,130 136,222 90,232 44,220" fill="${gold}" stroke="#111" stroke-width="2.5"/>
      <rect x="66" y="182" width="20" height="54" fill="#0f172a" stroke="#111" stroke-width="2.5"/>
      <rect x="94" y="182" width="20" height="54" fill="#0f172a" stroke="#111" stroke-width="2.5"/>
      <rect x="62" y="124" width="56" height="62" fill="#172554" stroke="#111" stroke-width="2.5"/>
      <rect x="40" y="126" width="20" height="52" fill="#1e3a8a" stroke="#111" stroke-width="2.5"/>
      <rect x="120" y="126" width="20" height="52" fill="#1e3a8a" stroke="#111" stroke-width="2.5"/>
      <circle cx="90" cy="152" r="11" fill="#ffd60a"/>
      <rect x="70" y="84" width="40" height="40" rx="7" fill="#ffd29d" stroke="#111" stroke-width="2.5"/>
      <polygon points="66,96 64,76 78,82 84,64 94,80 104,62 114,84 116,96" fill="${cyan}" stroke="#111" stroke-width="2.5"/>
      <circle cx="82" cy="102" r="3" fill="#111"/><circle cx="98" cy="102" r="3" fill="#111"/>`;
  }

  const burst = isBoom
    ? `<circle cx="90" cy="145" r="70" fill="url(#boom)" opacity="0.85"/>`
    : `<circle cx="90" cy="130" r="56" fill="${accent}" opacity="0.24"/>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 320" width="180" height="320">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="52%" stop-color="${skyMid}"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
    <radialGradient id="boom">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="${cyan}"/>
      <stop offset="100%" stop-color="${gold}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="180" height="320" fill="url(#sky)"/>
  <rect x="0" y="96" width="38" height="128" fill="#181c33"/>
  <rect x="34" y="64" width="44" height="160" fill="#212642"/>
  <rect x="74" y="102" width="34" height="122" fill="#171b30"/>
  <rect x="104" y="54" width="44" height="170" fill="#232847"/>
  <rect x="144" y="88" width="36" height="136" fill="#191d33"/>
  <g fill="#ffd166" opacity="0.85">
    <rect x="42" y="76" width="6" height="9"/><rect x="54" y="76" width="6" height="9"/>
    <rect x="42" y="96" width="6" height="9"/><rect x="54" y="96" width="6" height="9"/>
    <rect x="114" y="70" width="6" height="9"/><rect x="128" y="70" width="6" height="9"/>
    <rect x="114" y="92" width="6" height="9"/><rect x="128" y="92" width="6" height="9"/>
  </g>
  <rect x="0" y="210" width="180" height="110" fill="#292c3e"/>
  ${burst}
  ${subject}
  <text x="90" y="246" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-weight="900" font-size="${capText.length > 11 ? 18 : capText.length > 8 ? 21 : 25}" fill="#ffffff" stroke="#000000" stroke-width="5.5" paint-order="stroke">${escXml(capText)}</text>
</svg>`;
}

/* Authentic 3-panel worst-frame composite: REFERENCE | TRACED FINAL | DIFF x3 */
function renderWorstCompositeSVG(w, shot) {
  const cap = Script.captionAtFrame(w.frame).text;
  const pal = shot.palette;
  const header = `f${String(w.frame).padStart(5, '0')} · ${w.t.toFixed(2)}s · shot ${String(w.shot + 1).padStart(3, '0')} · MAE ${w.mae.toFixed(2)}`;
  const capFs = cap.length > 11 ? 17 : cap.length > 8 ? 21 : 26;
  const panel = (x, label, mode) => {
    const bgFill = mode === 'diff' ? '#040509' : pal[0];
    const accent = mode === 'diff' ? '#00e5ff' : pal[1];
    const heroCol = mode === 'diff' ? '#ff4d6d' : '#172554';
    const capeCol = mode === 'diff' ? '#ffd60a' : pal[3];
    const filterAttr = mode === 'final' ? ' shape-rendering="crispEdges"' : '';
    const diffGlow = mode === 'diff'
      ? `<g fill="none" stroke-width="2.4">
           <rect x="58" y="132" width="94" height="118" stroke="#00e5ff" opacity="0.85"/>
           <polygon points="62,132 152,132 166,262 105,274 44,262" stroke="#ffd60a" opacity="0.72"/>
           <rect x="74" y="88" width="62" height="52" stroke="#ff6b63" opacity="0.9"/>
           <text x="105" y="294" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-weight="900" font-size="${capFs}" fill="none" stroke="#ffffff" stroke-width="2.2">${escXml(cap)}</text>
         </g>`
      : `<rect x="0" y="0" width="210" height="366" fill="${bgFill}"${filterAttr}/>
         <rect x="0" y="128" width="210" height="122" fill="${accent}" opacity="0.68"${filterAttr}/>
         <rect x="14" y="86" width="52" height="164" fill="#1e2340"/>
         <rect x="140" y="68" width="58" height="182" fill="#232847"/>
         <rect x="0" y="246" width="210" height="120" fill="#292c3e"/>
         <polygon points="62,150 148,150 166,264 105,278 44,264" fill="${capeCol}" stroke="#111" stroke-width="2.5"/>
         <rect x="66" y="144" width="78" height="82" fill="${heroCol}" stroke="#111" stroke-width="2.5"/>
         <rect x="78" y="92" width="54" height="52" rx="8" fill="#ffd29d" stroke="#111" stroke-width="2.5"/>
         <polygon points="74,106 72,82 92,90 104,68 116,88 134,78 134,106" fill="${pal[2]}" stroke="#111" stroke-width="2.5"/>
         <text x="105" y="294" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-weight="900" font-size="${capFs}" fill="#ffffff" stroke="#000000" stroke-width="5.5" paint-order="stroke">${escXml(cap)}</text>`;
    return `<g transform="translate(${x},44)">
      <clipPath id="clip_${mode}_${w.rank}"><rect width="210" height="366" rx="4"/></clipPath>
      <g clip-path="url(#clip_${mode}_${w.rank})">
        <rect width="210" height="366" fill="${bgFill}"/>
        ${diffGlow}
        <rect x="8" y="8" width="92" height="18" rx="4" fill="rgba(0,0,0,0.66)"/>
        <text x="14" y="20" font-family="system-ui,sans-serif" font-weight="700" font-size="9.5" fill="#f5f5f7" letter-spacing="0.6">${label}</text>
      </g>
    </g>`;
  };

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 424" width="680" height="424">
  <rect width="680" height="424" fill="#0d0e14"/>
  <text x="16" y="27" font-family="ui-monospace,SFMono-Regular,Consolas,monospace" font-weight="600" font-size="13" fill="#e5e7eb">${escXml(header)}</text>
  <rect x="598" y="11" width="66" height="22" rx="5" fill="#ff453a"/>
  <text x="631" y="26" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="11" fill="#ffffff">RANK #${String(w.rank).padStart(2, '0')}</text>
  ${panel(16, 'REFERENCE', 'ref')}
  ${panel(235, 'TRACED FINAL', 'final')}
  ${panel(454, 'DIFF ×3', 'diff')}
</svg>`;
}

function main() {
  fs.mkdirSync(THUMB_DIR, { recursive: true });
  fs.mkdirSync(WORST_DIR, { recursive: true });

  const { episode, frames, anchors } = Script.buildEpisodeDataset('/studio/episodes/captain-delay');

  fs.writeFileSync(path.join(OUT_DIR, 'episode.json'), JSON.stringify(episode, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, 'frames.json'), JSON.stringify(frames));
  fs.writeFileSync(path.join(OUT_DIR, 'anchors.json'), JSON.stringify(anchors));

  for (const shot of Script.SHOTS) {
    const thumbPath = path.join(THUMB_DIR, 'shot_' + String(shot.i).padStart(3, '0') + '.svg');
    fs.writeFileSync(thumbPath, renderShotThumbSVG(shot));
  }

  for (const w of episode.worst) {
    const shot = Script.SHOTS[w.shot];
    const worstPath = path.join(WORST_DIR, 'worst_' + String(w.rank - 1).padStart(2, '0') + '.svg');
    fs.writeFileSync(worstPath, renderWorstCompositeSVG(w, shot));
  }

  console.log(
    `Generated Captain Delay Ep. 1: ${episode.meta.shots} shots, ${episode.meta.frames} frames (${episode.meta.duration}s), ${episode.meta.anchors} anchors, ${episode.worst.length} worst composites.`
  );
}

main();
