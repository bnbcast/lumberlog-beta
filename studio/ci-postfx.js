/* ============================================================================
 * CAPTAIN INSTANT — PURE POST-FX: SELECTIVE BLOOM & CINEMATIC COLOR GRADING
 * UMD module (Node + Browser) powering Roblox Future Lighting highlight bloom,
 * per-set golden-hour/dusk/sunset/dark-HQ LUT color grading, and vignette.
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CIPostFX = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const GRADE_PRESETS = {
    plaza_dusk: {
      liftR: -1, liftG: -1, liftB: 3,
      gamma: 1.00,
      gainR: 1.02, gainG: 1.01, gainB: 1.02,
      contrast: 1.06,
      sat: 1.04,
      vignette: 0.11,
      bloomThreshold: 176,
      bloomKnee: 68,
      bloomStrength: 0.46
    },
    avenue_crowd: {
      liftR: -7, liftG: -6, liftB: -2,
      gamma: 0.93,
      gainR: 1.04, gainG: 1.01, gainB: 1.00,
      contrast: 1.14,
      sat: 1.06,
      vignette: 0.22,
      bloomThreshold: 172,
      bloomKnee: 68,
      bloomStrength: 0.46
    },
    intersection_golden: {
      liftR: 2, liftG: -2, liftB: -7,
      gamma: 0.98,
      gainR: 1.09, gainG: 1.03, gainB: 0.90,
      contrast: 1.11,
      sat: 1.09,
      vignette: 0.16,
      bloomThreshold: 168,
      bloomKnee: 64,
      bloomStrength: 0.60
    },
    league_stage: {
      liftR: -4, liftG: -4, liftB: -3,
      gamma: 0.97,
      gainR: 1.05, gainG: 1.02, gainB: 0.97,
      contrast: 1.10,
      sat: 1.06,
      vignette: 0.16,
      bloomThreshold: 174,
      bloomKnee: 68,
      bloomStrength: 0.46
    },
    rooftop_sunset: {
      liftR: -2, liftG: -3, liftB: 0,
      gamma: 0.99,
      gainR: 1.03, gainG: 1.00, gainB: 1.02,
      contrast: 1.09,
      sat: 1.06,
      vignette: 0.15,
      bloomThreshold: 170,
      bloomKnee: 66,
      bloomStrength: 0.54
    },
    hq_interior: {
      liftR: -7, liftG: -7, liftB: -6,
      gamma: 0.95,
      gainR: 1.03, gainG: 1.01, gainB: 1.02,
      contrast: 1.13,
      sat: 1.06,
      vignette: 0.18,
      bloomThreshold: 168,
      bloomKnee: 66,
      bloomStrength: 0.56
    }
  };

  function clampByte(v) {
    return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
  }

  /**
   * Precompute a 256-entry tone-curve LUT for a single color channel.
   * Applies lift (black-point offset), gamma, gain (white-point scale), and
   * S-curve midtone contrast around 0.5 for punchy Roblox Future Lighting depth.
   */
  function buildChannelLUT(lift, gamma, gain, contrast) {
    const lut = new Uint8Array(256);
    const invGamma = 1 / Math.max(0.25, gamma || 1);
    const c = contrast || 1;
    const g = gain || 1;
    const lf = (lift || 0) / 255;

    for (let i = 0; i < 256; i++) {
      let v = i / 255;
      // Lift + gain
      v = v * g + lf;
      if (v < 0) v = 0;
      else if (v > 1) v = 1;
      // Gamma curve
      v = Math.pow(v, invGamma);
      // Smooth contrast pivot around midtone 0.48
      v = (v - 0.48) * c + 0.48;
      lut[i] = clampByte(v * 255);
    }
    return lut;
  }

  const lutCache = new Map();

  function getPresetLUTs(preset) {
    const key = [
      preset.liftR, preset.liftG, preset.liftB,
      preset.gamma, preset.gainR, preset.gainG, preset.gainB,
      preset.contrast
    ].join('|');
    let cached = lutCache.get(key);
    if (!cached) {
      cached = {
        r: buildChannelLUT(preset.liftR, preset.gamma, preset.gainR, preset.contrast),
        g: buildChannelLUT(preset.liftG, preset.gamma, preset.gainG, preset.contrast),
        b: buildChannelLUT(preset.liftB, preset.gamma, preset.gainB, preset.contrast)
      };
      lutCache.set(key, cached);
    }
    return cached;
  }

  /**
   * Extract bright emissive & high-saturation highlights into dstRgba for
   * multi-radius additive Roblox Future Lighting bloom.
   */
  function extractBloomHighlights(srcRgba, dstRgba, threshold, knee) {
    const thr = threshold != null ? threshold : 172;
    const kn = Math.max(12, knee != null ? knee : 66);
    const len = srcRgba.length;

    for (let i = 0; i < len; i += 4) {
      const r = srcRgba[i];
      const g = srcRgba[i + 1];
      const b = srcRgba[i + 2];

      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const chroma = maxC - minC;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      // Combine luminance + strong chroma boost so blazing yellow/orange/cyan/red emissives bloom cleanly
      const energy = maxC * 0.72 + luma * 0.28 + chroma * 0.16;
      const excess = energy - thr;

      if (excess > 0) {
        const t = Math.min(1, excess / kn);
        const k = t * t * (3 - 2 * t); // smoothstep knee
        dstRgba[i] = Math.round(r * k);
        dstRgba[i + 1] = Math.round(g * k);
        dstRgba[i + 2] = Math.round(b * k);
        dstRgba[i + 3] = 255;
      } else {
        dstRgba[i] = 0;
        dstRgba[i + 1] = 0;
        dstRgba[i + 2] = 0;
        dstRgba[i + 3] = 255;
      }
    }
    return dstRgba;
  }

  /**
   * Apply per-set LUT color grading, gentle saturation boost, and subtle
   * elliptical cinema vignette in-place on an RGBA buffer.
   */
  function applyColorGradeAndVignette(rgba, w, h, preset) {
    const p = preset || GRADE_PRESETS.plaza_dusk;
    const luts = getPresetLUTs(p);
    const lutR = luts.r;
    const lutG = luts.g;
    const lutB = luts.b;
    const sat = p.sat != null ? p.sat : 1.0;
    const doSat = Math.abs(sat - 1.0) > 0.005;
    const vig = p.vignette != null ? p.vignette : 0.0;
    const doVig = vig > 0.001 && w > 0 && h > 0;

    const invHalfW = w > 1 ? 2 / (w - 1) : 0;
    const invHalfH = h > 1 ? 2 / (h - 1) : 0;

    let idx = 0;
    for (let y = 0; y < h; y++) {
      const ny = y * invHalfH - 1;
      const ny2 = ny * ny;
      for (let x = 0; x < w; x++, idx += 4) {
        let r = lutR[rgba[idx]];
        let g = lutG[rgba[idx + 1]];
        let b = lutB[rgba[idx + 2]];

        if (doSat) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          r = lum + (r - lum) * sat;
          g = lum + (g - lum) * sat;
          b = lum + (b - lum) * sat;
        }

        if (doVig) {
          const nx = x * invHalfW - 1;
          const dist2 = nx * nx + ny2; // 0 at center, 2 at corners
          if (dist2 > 0.42) {
            const vFactor = Math.max(0.55, 1 - vig * ((dist2 - 0.42) * 0.64));
            r *= vFactor;
            g *= vFactor;
            b *= vFactor;
          }
        }

        rgba[idx] = r <= 0 ? 0 : r >= 255 ? 255 : (r + 0.5) | 0;
        rgba[idx + 1] = g <= 0 ? 0 : g >= 255 ? 255 : (g + 0.5) | 0;
        rgba[idx + 2] = b <= 0 ? 0 : b >= 255 ? 255 : (b + 0.5) | 0;
      }
    }
    return rgba;
  }

  function getGradePreset(setId) {
    return GRADE_PRESETS[setId] || GRADE_PRESETS.plaza_dusk;
  }

  return {
    GRADE_PRESETS,
    buildChannelLUT,
    extractBloomHighlights,
    applyColorGradeAndVignette,
    getGradePreset
  };
});
