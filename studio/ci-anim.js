/* ============================================================================
 * CAPTAIN INSTANT — PURE LIVING ANIMATION & CINEMATOGRAPHY MATH ENGINE
 * UMD module (Node + Browser) providing deterministic easing curves, impact
 * freeze-frames (hit-stop), volume-preserving squash & stretch, dynamic camera
 * arcs / whip-pans / decaying shake, and multi-harmonic cape cloth physics.
 * 100% pure & scrub-deterministic (any frameIdx yields identical output).
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CIAnim = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function clamp01(t) {
    return t <= 0 ? 0 : t >= 1 ? 1 : t;
  }

  /* --- Cinema Keyframe Easing Curves --- */
  function easeLinear(t) {
    return clamp01(t);
  }

  function easeInOutCubic(t) {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeOutExpo(t) {
    const x = clamp01(t);
    return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  }

  function easeInOutQuint(t) {
    const x = clamp01(t);
    return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
  }

  function easeOutBack(t, overshoot) {
    const x = clamp01(t);
    const c1 = overshoot != null ? overshoot : 1.55;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function easeByName(name, t) {
    switch (name) {
      case 'linear': return easeLinear(t);
      case 'outCubic': return easeOutCubic(t);
      case 'outExpo': return easeOutExpo(t);
      case 'inOutQuint': return easeInOutQuint(t);
      case 'outBack': return easeOutBack(t);
      case 'inOutCubic':
      default:
        return easeInOutCubic(t);
    }
  }

  /* --- Deterministic Impact Freeze-Frame (Hit-Stop) Remapper --- */
  /**
   * Holds animation progress cleanly during an impact window [freezeAt, freezeAt + freezeDur]
   * and returns an `impactPulse` (0..1) peaking right on impact for punch-zoom, hit-flash,
   * and trauma shake without any mutable state (100% scrub-safe!).
   */
  function applyImpactFreeze(u, freezeAt, freezeDur) {
    const t = clamp01(u);
    if (freezeAt == null || freezeAt < 0 || !freezeDur || freezeDur <= 0) {
      return { uEff: t, frozen: false, impactPulse: 0 };
    }
    const fStart = clamp01(freezeAt);
    const fDur = Math.min(0.45, Math.max(0.01, freezeDur));
    const fEnd = Math.min(1, fStart + fDur);

    if (t < fStart) {
      return { uEff: t, frozen: false, impactPulse: 0 };
    }
    if (t <= fEnd) {
      const local = (t - fStart) / Math.max(1e-5, fEnd - fStart);
      const pulse = Math.sin(local * Math.PI);
      return { uEff: fStart, frozen: true, impactPulse: Math.max(0.45, pulse) };
    }
    // Smooth catch-up from fStart -> 1 over remaining shot time
    const remSpan = Math.max(1e-5, 1 - fEnd);
    const remFrac = (t - fEnd) / remSpan;
    const afterPulse = Math.max(0, 1 - remFrac * 3.5) * 0.45;
    return {
      uEff: fStart + remFrac * (1 - fStart),
      frozen: false,
      impactPulse: afterPulse
    };
  }

  /* --- Volume-Preserving Squash & Stretch + Anticipation / Follow-Through --- */
  /**
   * Computes volume-preserving `[sx, sy, sz]` scale and vertical anticipation offset `dy`
   * so sx * sy * sz === 1.0 (true Pixar/Roblox cartoon elasticity).
   */
  function computeSquashStretch(poseName, uEff, localT, impactPulse) {
    let sy = 1.0;
    let dy = 0.0;
    const pulse = impactPulse || 0;

    if (poseName === 'sky_launch') {
      // 0..0.22 anticipation crouch squash -> 0.22..0.75 explosive vertical stretch -> settle
      if (uEff < 0.22) {
        const a = Math.sin((uEff / 0.22) * Math.PI);
        sy = 1.0 - 0.14 * a;
        dy = -0.18 * a;
      } else {
        const b = clamp01((uEff - 0.22) / 0.55);
        const env = Math.sin(b * Math.PI);
        sy = 1.0 + 0.15 * env;
      }
    } else if (poseName === 'punch_impact') {
      const strike = Math.exp(-Math.pow((uEff - 0.36) / 0.14, 2));
      sy = 1.0 - 0.10 * Math.max(strike, pulse);
      dy = -0.06 * strike;
    } else if (poseName === 'mech_hit') {
      const recoil = Math.exp(-Math.pow((uEff - 0.38) / 0.16, 2));
      sy = 1.0 - 0.12 * Math.max(recoil, pulse);
    } else if (poseName === 'mech_slam') {
      const slam = Math.max(0, Math.sin(localT * 5.2));
      sy = 1.0 - 0.07 * slam;
    } else if (poseName === 'run_flee') {
      const stride = Math.abs(Math.sin(localT * 11));
      sy = 1.0 + 0.05 * (stride - 0.5);
      dy = stride * 0.16;
    } else if (poseName === 'hover_idle' || poseName === 'hover_punch' || poseName === 'fly_brace') {
      sy = 1.0 + Math.sin(localT * 3.0) * 0.018;
    } else {
      // Subtle living breath compression/expansion on all grounded poses
      sy = 1.0 + Math.sin(localT * 2.6) * 0.012;
    }

    // Clamp sy safely and maintain exact volume preservation: sx = sz = 1 / sqrt(sy)
    sy = Math.max(0.80, Math.min(1.22, sy));
    const sxz = 1.0 / Math.sqrt(sy);
    return { sx: sxz, sy, sz: sxz, dy };
  }

  /* --- Dynamic Cinematography Camera Rig Evaluator --- */
  /**
   * Evaluates eased camera position, target, FOV punch, roll, decaying trauma shake,
   * and instantaneous whip-pan / surge velocity (used to drive speed lines).
   */
  function evaluateCameraRig(cam, u, frameIdx, impactPulse) {
    const basePos = (cam && cam.pos) ? cam.pos : [0, 3.2, 7.6];
    const baseTarget = (cam && cam.target) ? cam.target : [0, 2.7, 0];
    const baseFov = (cam && cam.fov) ? cam.fov : 45;

    const easeName = (cam && cam.ease) ? cam.ease : 'inOutCubic';
    const eu = easeByName(easeName, u);

    // Base eased dolly/pan offsets
    let px = basePos[0] + (cam && cam.panX ? cam.panX * eu : 0);
    let py = basePos[1] + (cam && cam.panY ? cam.panY * eu : 0);
    let pz = basePos[2] + (cam && cam.pushZ ? cam.pushZ * eu : 0);

    let tx = baseTarget[0] + (cam && cam.targetPanX ? cam.targetPanX * eu : 0);
    let ty = baseTarget[1] + (cam && cam.targetPanY ? cam.targetPanY * eu : 0);
    let tz = baseTarget[2] + (cam && cam.targetPanZ ? cam.targetPanZ * eu : 0);

    // Optional orbital camera arc around target (arcDeg in degrees)
    if (cam && cam.arcDeg) {
      const rad = (cam.arcDeg * Math.PI / 180) * (eu - 0.5);
      const dx = px - tx;
      const dz = pz - tz;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      px = tx + dx * c - dz * s;
      pz = tz + dx * s + dz * c;
    }

    // Optional dramatic whip-pan sweep (quintic velocity spike at mid-shot!)
    let whipVelocity = 0;
    if (cam && cam.whipPan) {
      const wu = easeInOutQuint(u);
      const offset = (wu - 0.5) * cam.whipPan;
      tx += offset;
      // Analytical peak around u = 0.5 for directional speed lines
      const bell = Math.exp(-Math.pow((u - 0.5) / 0.16, 2));
      whipVelocity = Math.min(1, Math.abs(cam.whipPan) * 0.18 * bell);
    }

    // Decaying multi-frequency cinema trauma shake + impact hit-stop jolt
    const pulse = impactPulse || 0;
    const baseShake = (cam && cam.shake) ? cam.shake : 0;
    const shakeEnv = baseShake * (0.65 + 0.35 * Math.sin(u * Math.PI)) + pulse * 0.22;
    let shakeX = 0, shakeY = 0;
    if (shakeEnv > 0.0005) {
      const f = frameIdx || 0;
      shakeX = (Math.sin(f * 2.71) * 0.65 + Math.cos(f * 6.13) * 0.35) * shakeEnv;
      shakeY = (Math.cos(f * 3.37) * 0.65 + Math.sin(f * 7.43) * 0.35) * shakeEnv;
    }

    // Dynamic FOV punch on impact freeze-frames or whip-pans
    const fovPunch = -pulse * 4.5 - whipVelocity * 2.2 + (cam && cam.fovDelta ? cam.fovDelta * eu : 0);
    const fov = Math.max(24, Math.min(82, baseFov + fovPunch));

    // Dutch angle roll (radians) + subtle whip/impact tilt
    const baseRoll = (cam && cam.roll) ? cam.roll : 0;
    const roll = baseRoll + whipVelocity * 0.04 * (cam && cam.whipPan < 0 ? -1 : 1) + shakeX * 0.06;

    return {
      pos: [px + shakeX, py + shakeY, pz],
      target: [tx + shakeX * 0.45, ty + shakeY * 0.45, tz],
      fov,
      roll,
      whipVelocity
    };
  }

  /* --- Multi-Harmonic Traveling Cape Cloth Wave --- */
  /**
   * Computes organic 3-harmonic cape cloth displacement `(dx, dz)` from shoulder (factor=0)
   * down to hem (factor=1) with traveling wind ripple + lateral flutter.
   */
  function computeCapeWave(bx, by, t, capeBoost) {
    const boost = Math.max(0.25, capeBoost != null ? capeBoost : 1.0);
    const factor = clamp01((1.525 - by) / 3.05);
    const f2 = factor * factor;
    // Traveling primary billow down cape length + faster cross-edge hem ripple
    const primary = Math.sin(t * 5.2 - factor * 4.6 + bx * 1.6) * 0.13 * factor * boost;
    const secondary = Math.sin(t * 9.4 - factor * 7.8 - bx * 2.8) * 0.048 * f2 * boost;
    const gust = Math.cos(t * 2.3 + bx * 0.9) * 0.055 * f2 * boost;
    const dz = primary + secondary + gust;
    const dx = Math.sin(t * 6.1 - factor * 5.0 + bx * 2.1) * 0.042 * f2 * boost;
    return { dx, dz };
  }

  return {
    clamp01,
    easeLinear,
    easeInOutCubic,
    easeOutCubic,
    easeOutExpo,
    easeInOutQuint,
    easeOutBack,
    easeByName,
    applyImpactFreeze,
    computeSquashStretch,
    evaluateCameraRig,
    computeCapeWave
  };
});
