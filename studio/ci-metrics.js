/* ============================================================================
 * CAPTAIN INSTANT — PURE VISUAL PARITY METRICS ENGINE (UMD: Browser + Node)
 * Computes deterministic quantitative parity metrics between Reference frames
 * and Live 3D Engine frames:
 *   1. Pixel MAE (0..255, lower is better) & normalized MAE score (0..100)
 *   2. Color & Brightness Histogram Match (16-bin RGB + Luma intersection, 0..100%)
 *   3. Edge & Silhouette Alignment (Sobel gradient magnitude cosine match, 0..100%)
 *   4. Composite Parity Score (weighted 0..100 index)
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CIMetrics = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  /**
   * Pixel Mean Absolute Error across RGB channels (0..255).
   * Ignores alpha channel.
   */
  function computePixelMAE(rgbaA, rgbaB) {
    const len = Math.min(rgbaA.length, rgbaB.length);
    if (len < 4) return { mae: 255, maeScore: 0 };
    const pixels = Math.floor(len / 4);
    let sum = 0;
    for (let i = 0; i < pixels * 4; i += 4) {
      sum += Math.abs(rgbaA[i] - rgbaB[i]);
      sum += Math.abs(rgbaA[i + 1] - rgbaB[i + 1]);
      sum += Math.abs(rgbaA[i + 2] - rgbaB[i + 2]);
    }
    const mae = sum / (pixels * 3);
    const maeScore = Math.max(0, Math.min(100, 100 * (1 - mae / 128)));
    return { mae: round2(mae), maeScore: round1(maeScore) };
  }

  /**
   * 16-bin Histogram Intersection across R, G, B and Rec.709 Luma (0..100%).
   */
  function computeColorHistMatch(rgbaA, rgbaB, bins) {
    const B = bins || 16;
    const len = Math.min(rgbaA.length, rgbaB.length);
    if (len < 4) return 0;
    const pixels = Math.floor(len / 4);
    const scale = B / 256;

    const hA = new Float64Array(B * 4);
    const hB = new Float64Array(B * 4);

    for (let i = 0; i < pixels * 4; i += 4) {
      const rA = rgbaA[i], gA = rgbaA[i + 1], bA = rgbaA[i + 2];
      const yA = 0.2126 * rA + 0.7152 * gA + 0.0722 * bA;
      hA[(rA * scale) | 0]++;
      hA[B + ((gA * scale) | 0)]++;
      hA[2 * B + ((bA * scale) | 0)]++;
      hA[3 * B + Math.min(B - 1, (yA * scale) | 0)]++;

      const rB = rgbaB[i], gB = rgbaB[i + 1], bB = rgbaB[i + 2];
      const yB = 0.2126 * rB + 0.7152 * gB + 0.0722 * bB;
      hB[(rB * scale) | 0]++;
      hB[B + ((gB * scale) | 0)]++;
      hB[2 * B + ((bB * scale) | 0)]++;
      hB[3 * B + Math.min(B - 1, (yB * scale) | 0)]++;
    }

    let interTotal = 0;
    for (let ch = 0; ch < 4; ch++) {
      let inter = 0;
      const off = ch * B;
      for (let b = 0; b < B; b++) {
        inter += Math.min(hA[off + b], hB[off + b]);
      }
      interTotal += inter / pixels;
    }
    return round1((interTotal / 4) * 100);
  }

  /**
   * Sobel Gradient Magnitude Cosine Similarity (0..100%) for edge/silhouette alignment.
   */
  function computeEdgeAlignment(rgbaA, rgbaB, w, h) {
    if (!w || !h || w < 3 || h < 3) return 0;
    const n = w * h;
    const lumA = new Float32Array(n);
    const lumB = new Float32Array(n);
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      lumA[p] = 0.2126 * rgbaA[i] + 0.7152 * rgbaA[i + 1] + 0.0722 * rgbaA[i + 2];
      lumB[p] = 0.2126 * rgbaB[i] + 0.7152 * rgbaB[i + 1] + 0.0722 * rgbaB[i + 2];
    }

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      const up = row - w;
      const dn = row + w;
      for (let x = 1; x < w - 1; x++) {
        const gxA = -lumA[up + x - 1] + lumA[up + x + 1] - 2 * lumA[row + x - 1] + 2 * lumA[row + x + 1] - lumA[dn + x - 1] + lumA[dn + x + 1];
        const gyA = -lumA[up + x - 1] - 2 * lumA[up + x] - lumA[up + x + 1] + lumA[dn + x - 1] + 2 * lumA[dn + x] + lumA[dn + x + 1];
        const magA = Math.sqrt(gxA * gxA + gyA * gyA);

        const gxB = -lumB[up + x - 1] + lumB[up + x + 1] - 2 * lumB[row + x - 1] + 2 * lumB[row + x + 1] - lumB[dn + x - 1] + lumB[dn + x + 1];
        const gyB = -lumB[up + x - 1] - 2 * lumB[up + x] - lumB[up + x + 1] + lumB[dn + x - 1] + 2 * lumB[dn + x] + lumB[dn + x + 1];
        const magB = Math.sqrt(gxB * gxB + gyB * gyB);

        dot += magA * magB;
        normA += magA * magA;
        normB += magB * magB;
      }
    }

    if (normA === 0 && normB === 0) return 100;
    if (normA === 0 || normB === 0) return 0;
    const cos = Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
    return round1(cos * 100);
  }

  function computeCompositeScore(m) {
    const score = 0.40 * m.maeScore + 0.35 * m.histMatch + 0.25 * m.edgeAlign;
    return round1(Math.max(0, Math.min(100, score)));
  }

  function compareFrames(rgbaA, rgbaB, w, h) {
    const { mae, maeScore } = computePixelMAE(rgbaA, rgbaB);
    const histMatch = computeColorHistMatch(rgbaA, rgbaB, 16);
    const edgeAlign = computeEdgeAlignment(rgbaA, rgbaB, w, h);
    const score = computeCompositeScore({ maeScore, histMatch, edgeAlign });
    return { mae, maeScore, histMatch, edgeAlign, score };
  }

  return {
    computePixelMAE,
    computeColorHistMatch,
    computeEdgeAlignment,
    computeCompositeScore,
    compareFrames
  };
}));
