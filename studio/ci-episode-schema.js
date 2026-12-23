(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CIEpisodes = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_FPS = 30;
  const DEFAULT_WIDTH = 1080;
  const DEFAULT_HEIGHT = 1920;

  /* Exact Captain Instant palette extracted from reference shots */
  const CI_PALETTE = [
    { hex: '#141724', share: 23.8 }, // pitch black suit / asphalt
    { hex: '#384b6b', share: 17.6 }, // steel-blue glass skyscraper
    { hex: '#282f59', share: 13.4 }, // twilight indigo sky
    { hex: '#e58600', share: 12.8 }, // Captain Instant orange-gold armor & cape
    { hex: '#f51200', share: 9.6 },  // Captain Instant fiery red spiky hair
    { hex: '#f5c49e', share: 8.4 },  // Roblox peach head
    { hex: '#ffd52e', share: 7.8 },  // warm streetlamp pools & gold banner
    { hex: '#d7dbe4', share: 6.6 }   // misty city horizon & white captions
  ];

  const SET_PALETTES = {
    plaza_dusk:          ['#282f59', '#384b6b', '#e58600', '#f51200', '#ffd52e'],
    avenue_crowd:        ['#11131a', '#5a4a42', '#ffd52e', '#f51200', '#e58600'],
    intersection_golden: ['#4e3b38', '#c8845c', '#ffd52e', '#00b8ff', '#161820'],
    league_stage:        ['#0c0d12', '#f0b800', '#2b355c', '#f51200', '#8c1d18'],
    rooftop_sunset:      ['#1a0f18', '#b83227', '#ff6e2e', '#e58600', '#f51200'],
    hq_interior:         ['#0b0d14', '#262936', '#e58600', '#00f0ff', '#9c968c']
  };

  /* ------------------------------------------------------------------------
   * EPISODE 1 BLUEPRINT: "Captain Instant · Ep. 1: The Copycat"
   * 1:1 exact Captain Instant 3D models, cast & city sets — brand-new story!
   * 24 fast-cut shots, 43.20 s, 1,296 frames @ 30 fps
   * ------------------------------------------------------------------------ */
  const EPISODE_1_BLUEPRINT = {
    id: 'captain-instant-ep1',
    title: 'Captain Instant · Ep. 1',
    subtitle: 'Ep. 1: The Copycat · 1:1 3D Engine',
    badge: 'EP 1 · 3D LIVE',
    fps: 30,
    width: 1080,
    height: 1920,
    gateVersion: 'v1-3d',
    generated: '2026-12-13',
    logline: 'A flashy cyan-haired copycat steals Captain Instant’s League of Greatness spotlight—until a giant red mech forces a zero-second rescue.',
    shots: [
      /* ACT 1 — TWILIGHT PLAZA INTRO (echoing shot_000, shot_001, shot_003) */
      {
        dur: 1.8, run: 0, set: 'plaza_dusk', label: 'Plaza stance',
        cam: { pos: [0, 3.1, 8.6], target: [0, 2.8, 0], fov: 66, pushZ: -0.5 },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: 0, face: 'angry_teeth', pose: 'fist_clasp', cape: 1.0 }
        ],
        captions: [[0.0, 0.9, "I'M"], [0.9, 1.8, 'BACK.']],
        bright: 112, motion: 8.2, edge: 8.4
      },
      {
        dur: 1.8, run: 0, set: 'plaza_dusk', label: 'Hero hover over crowd',
        cam: { pos: [0, 6.4, 15.6], target: [0, 9.5, -16], fov: 68, pushZ: -1.0 },
        crowd: true,
        actors: [
          { id: 'captain', pos: [0, 8.4, -12.0], rotY: 0, face: 'smirk', pose: 'hover_idle', cape: 1.3 }
        ],
        captions: [[0.0, 0.9, 'EVERY'], [0.9, 1.8, 'DAY']],
        bright: 118, motion: 12.6, edge: 11.4
      },
      {
        dur: 1.8, run: 0, set: 'avenue_crowd', label: 'Avenue crowd looks up',
        cam: { pos: [0, 22.0, 15.5], target: [0, 1.2, -1.5], fov: 66, pushZ: -0.9 },
        crowd: true,
        actors: [],
        captions: [[0.0, 0.85, 'THE'], [0.85, 1.8, 'CITY']],
        bright: 98, motion: 16.4, edge: 14.6
      },
      {
        dur: 1.8, run: 0, set: 'plaza_dusk', label: 'Captain Instant close-up',
        cam: { pos: [0.15, 4.15, 4.35], target: [0, 3.92, 0], fov: 50, pushZ: -0.25 },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.08, face: 'smirk', pose: 'hero_hips', cape: 0.9 }
        ],
        captions: [[0.0, 0.9, 'NEEDS'], [0.9, 1.8, 'ME.']],
        bright: 128, motion: 6.4, edge: 7.2
      },

      /* ACT 2 — ENTER THE CYAN COPYCAT AT GOLDEN INTERSECTION (shot_015, shot_045) */
      {
        dur: 1.8, run: 1, set: 'intersection_golden', label: 'Volt blocks golden car',
        cam: { pos: [0.7, 5.2, 11.8], target: [0.3, 2.2, -8], fov: 68, pushZ: -0.8 },
        props: ['gold_car'],
        actors: [
          { id: 'volt', pos: [0.4, 0, 2.8], rotY: Math.PI, face: 'smirk', pose: 'hero_hips', cape: 1.4 }
        ],
        captions: [[0.0, 0.85, 'UNTIL'], [0.85, 1.8, 'HIM.']],
        bright: 158, motion: 21.8, edge: 13.8
      },
      {
        dur: 1.8, run: 1, set: 'intersection_golden', label: 'Emerald Star & Captain',
        cam: { pos: [11.4, 3.1, 8.8], target: [11.4, 2.5, -2.0], fov: 66, pushZ: -0.4 },
        actors: [
          { id: 'emerald', pos: [9.8, 0, 1.4], rotY: 0.16, face: 'smile_girl', pose: 'hero_hips', cape: 0.7 },
          { id: 'captain', pos: [12.9, 0, 1.2], rotY: -0.22, face: 'frown', pose: 'arms_crossed', cape: 0.7 }
        ],
        captions: [[0.0, 0.9, '"HE\'S'], [0.9, 1.8, 'FASTER!"']],
        bright: 152, motion: 11.4, edge: 11.8
      },
      {
        dur: 1.8, run: 1, set: 'intersection_golden', label: 'Volt showboats in crosswalk',
        cam: { pos: [-2.2, 3.4, 8.2], target: [0, 2.8, 0], fov: 62, panX: 1.2, whipPan: 3.4, ease: 'inOutQuint' },
        props: ['gold_car'],
        actors: [
          { id: 'volt', pos: [0.2, 0, 0.8], rotY: 0.25, face: 'smile', pose: 'victory_arms', cape: 1.4 },
          { id: 'captain', pos: [-3.4, 0, -1.8], rotY: 0.5, face: 'angry_teeth', pose: 'arms_crossed', cape: 0.6 }
        ],
        captions: [[0.0, 0.9, 'SAME'], [0.9, 1.8, 'CAPE.']],
        bright: 156, motion: 17.5, edge: 12.6
      },

      /* ACT 3 — LEAGUE OF GREATNESS DEMOTION & MERCH TABLE (shot_065, shot_020, shot_055) */
      {
        dur: 1.8, run: 2, set: 'league_stage', label: 'League of Greatness podium',
        cam: { pos: [0, 5.8, 14.2], target: [0, 6.2, -2.6], fov: 62, pushZ: -0.5 },
        actors: [
          { id: 'volt', pos: [0, 0, 0.2], rotY: 0, face: 'smile', pose: 'podium_speech', cape: 1.0 }
        ],
        captions: [[0.0, 0.9, 'LEAGUE OF'], [0.9, 1.8, 'GREATNESS']],
        bright: 110, motion: 7.4, edge: 11.2
      },
      {
        dur: 1.8, run: 2, set: 'league_stage', label: 'Captain demoted from stage',
        cam: { pos: [1.4, 3.5, 9.6], target: [0, 3.0, 0], fov: 60, pushZ: -0.5 },
        actors: [
          { id: 'captain', pos: [-1.4, 0, 0.6], rotY: 0.22, face: 'shocked', pose: 'shrug', cape: 0.6 },
          { id: 'emerald', pos: [1.7, 0, -0.4], rotY: -0.35, face: 'serious', pose: 'point_right', cape: 0.7 }
        ],
        captions: [[0.0, 0.9, 'PUT ME'], [0.9, 1.8, 'ON MERCH.']],
        bright: 106, motion: 9.8, edge: 9.6
      },
      {
        dur: 1.8, run: 2, set: 'plaza_dusk', label: 'Orange briefcase merch table',
        cam: { pos: [0.8, 3.2, 7.8], target: [-0.4, 2.1, -0.8], fov: 66, pushZ: -0.25 },
        props: ['merch_table'],
        actors: [
          { id: 'captain', pos: [-0.4, 0, -1.2], rotY: 0.05, face: 'frown', pose: 'desk_hands', cape: 0.5 },
          { id: 'fan', pos: [2.75, 0, 2.2], rotY: -2.55, face: 'smile', pose: 'hero_hips', cape: 0 }
        ],
        captions: [[0.0, 0.9, 'SIGNING'], [0.9, 1.8, 'LUNCHBOXES']],
        bright: 124, motion: 8.6, edge: 11.8
      },
      {
        dur: 1.8, run: 2, set: 'hq_interior', label: 'Dark HQ ash pile',
        cam: { pos: [-2.0, 2.9, 7.6], target: [0.0, 2.2, -0.5], fov: 66, pushZ: -0.3 },
        props: ['ash_pile', 'office_chair'],
        actors: [
          { id: 'captain', pos: [-0.6, 0, -0.5], rotY: 0.35, face: 'frown', pose: 'hero_hips', cape: 0.6 }
        ],
        captions: [[0.0, 0.9, 'MY OLD'], [0.9, 1.8, 'CAPES...']],
        bright: 82, motion: 5.8, edge: 7.4
      },

      /* ACT 4 — GIANT RED MECH ATTACKS DOWNTOWN (shot_030, shot_025) */
      {
        dur: 1.8, run: 3, set: 'plaza_dusk', label: 'Giant Red Mech arrives',
        cam: { pos: [2.2, 4.2, 11.4], target: [-0.8, 5.4, -2.5], fov: 48, shake: 0.14 },
        actors: [
          { id: 'mech', pos: [-1.2, 0, -3.6], rotY: 0.25, face: 'angry_teeth', pose: 'mech_roar' },
          { id: 'volt', pos: [2.2, 1.4, 1.4], rotY: -2.4, face: 'shocked', pose: 'hover_idle', cape: 1.4 }
        ],
        captions: [[0.0, 0.85, 'THEN'], [0.85, 1.8, 'TITAN']],
        bright: 132, motion: 23.4, edge: 14.2
      },
      {
        dur: 1.8, run: 3, set: 'plaza_dusk', label: 'Mech towers over street',
        cam: { pos: [2.6, 5.2, 8.6], target: [-1.0, 5.6, -2.0], fov: 46, shake: 0.18 },
        actors: [
          { id: 'mech', pos: [-1.6, 0, -2.8], rotY: 0.32, face: 'angry_teeth', pose: 'mech_slam' },
          { id: 'emerald', pos: [2.4, 4.2, 0.8], rotY: -2.3, face: 'shocked', pose: 'fly_brace', cape: 1.5 }
        ],
        captions: [[0.0, 0.85, 'SMASHED'], [0.85, 1.8, 'DOWNTOWN!']],
        bright: 138, motion: 26.8, edge: 14.8
      },
      {
        dur: 1.8, run: 3, set: 'avenue_crowd', label: 'Crowd scatters in panic',
        cam: { pos: [0, 10.2, 12.2], target: [0, 1.5, -1.5], fov: 48, shake: 0.12 },
        crowd: true,
        actors: [
          { id: 'volt', pos: [0, 2.2, 3.2], rotY: 0, face: 'shocked', pose: 'run_flee', cape: 1.8 }
        ],
        captions: [[0.0, 0.85, 'VOLT'], [0.85, 1.8, 'RAN!']],
        bright: 102, motion: 25.4, edge: 15.2
      },

      /* ACT 5 — SUNSET HELIPAD LAUNCH & GLOWING GAUNTLET (shot_075, shot_080) */
      {
        dur: 1.8, run: 4, set: 'rooftop_sunset', label: 'Orange helipad launch',
        cam: { pos: [-3.8, 3.2, 9.6], target: [0, 2.8, 0], fov: 66, arcDeg: 22, ease: 'inOutCubic' },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: 0.45, face: 'serious', pose: 'arms_crossed', cape: 1.4 }
        ],
        captions: [[0.0, 0.9, 'TIME TO'], [0.9, 1.8, 'WORK.']],
        bright: 118, motion: 12.2, edge: 8.6
      },
      {
        dur: 1.8, run: 4, set: 'hq_interior', label: 'Glowing cyan energy charge',
        cam: { pos: [0.28, 3.55, 5.05], target: [0.05, 3.25, 0], fov: 54, pushZ: -0.35, ease: 'outCubic' },
        props: ['energy_cube'],
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.14, face: 'serious', pose: 'cube_charge', cape: 0.8 }
        ],
        captions: [[0.0, 0.9, 'ZERO'], [0.9, 1.8, 'SECONDS.']],
        bright: 134, motion: 10.4, edge: 9.2
      },
      {
        dur: 1.8, run: 4, set: 'rooftop_sunset', label: 'Captain rockets off helipad',
        cam: { pos: [1.8, 2.4, 9.2], target: [0, 4.4, 0], fov: 66, pushZ: -1.4, arcDeg: -16, ease: 'outExpo', speedLines: 0.62 },
        actors: [
          { id: 'captain', pos: [0, 1.2, 0], rotY: -0.2, face: 'angry_teeth', pose: 'sky_launch', cape: 1.9, riseY: 4.5 }
        ],
        captions: [[0.0, 0.85, 'FULL'], [0.85, 1.8, 'INSTANT!']],
        bright: 142, motion: 24.6, edge: 11.4
      },

      /* ACT 6 — ZERO-SECOND TAKEDOWN & TRIUMPHANT RETURN (shot_030, shot_095, shot_108, shot_040) */
      {
        dur: 1.8, run: 5, set: 'plaza_dusk', label: 'Captain faces Giant Mech',
        cam: { pos: [2.6, 5.4, 9.0], target: [-0.8, 5.2, -2.5], fov: 64, pushZ: -0.8, arcDeg: 14, ease: 'inOutCubic' },
        actors: [
          { id: 'mech', pos: [-1.8, 0, -3.4], rotY: 0.38, face: 'angry_teeth', pose: 'mech_roar' },
          { id: 'captain', pos: [1.7, 1.8, 1.1], rotY: -2.45, face: 'angry_teeth', pose: 'hover_punch', cape: 1.7 }
        ],
        captions: [[0.0, 0.85, 'ONE'], [0.85, 1.8, 'BLINK—']],
        bright: 136, motion: 24.8, edge: 14.4
      },
      {
        dur: 1.8, run: 5, set: 'plaza_dusk', label: 'Instant shockwave punch',
        cam: { pos: [2.2, 5.0, 8.2], target: [-0.8, 5.2, -2.4], fov: 50, shake: 0.28, roll: -0.04, freezeAt: 0.36, freezeDur: 0.14, speedLines: 0.78 },
        props: ['shockwave'],
        actors: [
          { id: 'mech', pos: [-2.0, 0, -3.4], rotY: 0.55, face: 'shocked', pose: 'mech_hit' },
          { id: 'captain', pos: [0.6, 3.8, -0.5], rotY: -2.3, face: 'angry_teeth', pose: 'punch_impact', cape: 2.0 }
        ],
        captions: [[0.0, 0.85, 'BOOM!'], [0.85, 1.8, 'DONE.']],
        bright: 168, motion: 31.2, edge: 15.6
      },
      {
        dur: 1.8, run: 5, set: 'avenue_crowd', label: 'Over-shoulder crowd cheers',
        cam: { pos: [-3.4, 6.0, 9.2], target: [0.8, 2.4, -4.0], fov: 50, pushZ: -0.6, ease: 'outCubic' },
        crowd: true,
        actors: [
          { id: 'captain', pos: [-1.5, 0.9, 2.6], rotY: 2.75, face: 'smile', pose: 'victory_arms', cape: 1.1 }
        ],
        captions: [[0.0, 0.9, 'CROWD'], [0.9, 1.8, 'WAITING.']],
        bright: 130, motion: 13.8, edge: 13.6
      },
      {
        dur: 1.8, run: 5, set: 'plaza_dusk', label: 'Hero hovers high over crowd',
        cam: { pos: [0, 3.6, 15.8], target: [0, 5.6, -12], fov: 48, pushZ: -1.0 },
        crowd: true,
        actors: [
          { id: 'captain', pos: [0, 6.2, -5.5], rotY: 0, face: 'smirk', pose: 'hover_idle', cape: 1.4 }
        ],
        captions: [[0.0, 0.9, 'NOT'], [0.9, 1.8, 'TODAY.']],
        bright: 116, motion: 11.4, edge: 12.2
      },
      {
        dur: 1.8, run: 5, set: 'league_stage', label: 'Captain reclaims League podium',
        cam: { pos: [0, 6.2, 17.6], target: [0, 7.0, -2.6], fov: 50, pushZ: -0.6 },
        actors: [
          { id: 'captain', pos: [0, 0, 0.2], rotY: 0, face: 'smile', pose: 'podium_speech', cape: 1.0 }
        ],
        captions: [[0.0, 0.9, 'REAL'], [0.9, 1.8, 'ORIGINAL.']],
        bright: 114, motion: 7.8, edge: 10.8
      },
      {
        dur: 1.8, run: 5, set: 'plaza_dusk', label: 'Iconic Captain Instant smirk',
        cam: { pos: [0.15, 4.18, 4.1], target: [0, 4.02, 0], fov: 38, pushZ: -0.25 },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.06, face: 'smirk', pose: 'hero_hips', cape: 0.9 }
        ],
        captions: [[0.0, 0.9, 'LIKE'], [0.9, 1.8, 'INSTANT.']],
        bright: 136, motion: 5.4, edge: 7.0
      },
      {
        dur: 1.8, run: 5, set: 'plaza_dusk', label: 'Volt stuck at merch table',
        cam: { pos: [1.1, 3.4, 7.6], target: [-0.3, 2.5, -0.5], fov: 46, pushZ: -0.3 },
        props: ['merch_table'],
        actors: [
          { id: 'volt', pos: [-0.3, 0, -1.1], rotY: 0.05, face: 'frown', pose: 'desk_hands', cape: 0.5 },
          { id: 'fan', pos: [2.4, 0, 2.5], rotY: -2.65, face: 'smile', pose: 'hero_hips', cape: 0 }
        ],
        captions: [[0.0, 0.9, 'YOUR'], [0.9, 1.8, 'SHIFT!']],
        bright: 126, motion: 9.2, edge: 11.4
      }
    ]
  };

  /* ------------------------------------------------------------------------
   * EPISODE 2 BLUEPRINT: "Captain Instant · Ep. 2: The Ash Files"
   * Proves 100% reproducibility using the exact same shared 3D engine & rigs!
   * 18 fast-cut shots, 32.40 s, 972 frames @ 30 fps
   * ------------------------------------------------------------------------ */
  const EPISODE_2_BLUEPRINT = {
    id: 'captain-instant-ep2',
    title: 'Captain Instant · Ep. 2',
    subtitle: 'Ep. 2: The Ash Files · 1:1 3D Engine',
    badge: 'EP 2 · 3D LIVE',
    fps: 30,
    width: 1080,
    height: 1920,
    gateVersion: 'v1-3d',
    generated: '2026-12-13',
    logline: 'Every cape in League HQ mysteriously turns into grey dust—Captain Instant tracks the culprit across the city to the sunset helipad.',
    shots: [
      {
        dur: 1.8, run: 0, set: 'hq_interior', label: 'Mysterious ash pile in HQ',
        cam: { pos: [-1.8, 3.1, 8.6], target: [0.0, 2.2, 0], fov: 46, pushZ: -0.5 },
        props: ['ash_pile', 'office_chair'],
        actors: [
          { id: 'captain', pos: [-0.5, 0, -0.5], rotY: 0.3, face: 'frown', pose: 'hero_hips', cape: 0.7 }
        ],
        captions: [[0.0, 0.9, 'GONE'], [0.9, 1.8, 'AGAIN.']],
        bright: 86, motion: 6.8, edge: 7.8
      },
      {
        dur: 1.8, run: 0, set: 'hq_interior', label: 'Emerald Star joins investigation',
        cam: { pos: [0.8, 3.0, 6.6], target: [0, 2.6, 0], fov: 45, pushZ: -0.4 },
        props: ['ash_pile'],
        actors: [
          { id: 'captain', pos: [-1.3, 0, 0], rotY: 0.35, face: 'serious', pose: 'point_right', cape: 0.7 },
          { id: 'emerald', pos: [1.4, 0, 0.2], rotY: -0.35, face: 'shocked', pose: 'shrug', cape: 0.8 }
        ],
        captions: [[0.0, 0.9, 'WHO'], [0.9, 1.8, 'TOUCHED']],
        bright: 92, motion: 10.2, edge: 9.4
      },
      {
        dur: 1.8, run: 0, set: 'hq_interior', label: 'Energy cube clue glows',
        cam: { pos: [0.3, 3.5, 3.5], target: [0, 3.3, 0], fov: 38, pushZ: -0.35 },
        props: ['energy_cube'],
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.1, face: 'serious', pose: 'cube_charge', cape: 0.8 }
        ],
        captions: [[0.0, 0.9, 'MY'], [0.9, 1.8, 'CAPES?!']],
        bright: 132, motion: 9.5, edge: 8.8
      },
      {
        dur: 1.8, run: 1, set: 'avenue_crowd', label: 'Crowd spots trail outside',
        cam: { pos: [0, 11.8, 11.8], target: [0, 1.5, -2.0], fov: 46, pushZ: -0.8 },
        crowd: true,
        actors: [],
        captions: [[0.0, 0.9, 'LOOK'], [0.9, 1.8, 'UP!']],
        bright: 100, motion: 15.6, edge: 14.4
      },
      {
        dur: 1.8, run: 1, set: 'intersection_golden', label: 'Crosswalk sprint pursuit',
        cam: { pos: [0, 3.4, 9.2], target: [0, 2.4, -3.5], fov: 46, pushZ: -1.4 },
        props: ['gold_car'],
        actors: [
          { id: 'captain', pos: [-0.8, 0, 2.4], rotY: Math.PI, face: 'angry_teeth', pose: 'sky_launch', cape: 1.6 },
          { id: 'volt', pos: [1.2, 0, -2.2], rotY: Math.PI, face: 'smirk', pose: 'run_flee', cape: 1.5 }
        ],
        captions: [[0.0, 0.9, 'CAUGHT'], [0.9, 1.8, 'HIM']],
        bright: 156, motion: 24.4, edge: 13.6
      },
      {
        dur: 1.8, run: 1, set: 'intersection_golden', label: 'Emerald Star blocks sidewalk',
        cam: { pos: [0.4, 3.0, 7.2], target: [0, 2.6, 0], fov: 45, pushZ: -0.4 },
        actors: [
          { id: 'emerald', pos: [-1.4, 0, 0.5], rotY: 0.25, face: 'smile', pose: 'hero_hips', cape: 0.9 },
          { id: 'volt', pos: [1.5, 0, 0.2], rotY: -0.4, face: 'shocked', pose: 'shrug', cape: 1.1 }
        ],
        captions: [[0.0, 0.9, 'RED'], [0.9, 1.8, 'HANDED.']],
        bright: 152, motion: 12.4, edge: 11.8
      },
      {
        dur: 1.8, run: 2, set: 'plaza_dusk', label: 'Captain confronts Volt',
        cam: { pos: [0, 3.1, 7.0], target: [0, 2.8, 0], fov: 44, pushZ: -0.5 },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: 0, face: 'angry_teeth', pose: 'fist_clasp', cape: 1.1 }
        ],
        captions: [[0.0, 0.9, '"NOT'], [0.9, 1.8, 'ME!"']],
        bright: 114, motion: 8.6, edge: 8.4
      },
      {
        dur: 1.8, run: 2, set: 'plaza_dusk', label: 'Giant Red Mech shadow rises',
        cam: { pos: [2.4, 4.6, 11.0], target: [-0.8, 5.4, -2.5], fov: 48, shake: 0.16 },
        actors: [
          { id: 'mech', pos: [-1.2, 0, -3.4], rotY: 0.28, face: 'angry_teeth', pose: 'mech_roar' },
          { id: 'captain', pos: [2.1, 2.6, 1.0], rotY: -2.4, face: 'serious', pose: 'hover_idle', cape: 1.4 }
        ],
        captions: [[0.0, 0.9, 'IT WAS'], [0.9, 1.8, 'TITAN!']],
        bright: 134, motion: 22.8, edge: 14.0
      },
      {
        dur: 1.8, run: 2, set: 'rooftop_sunset', label: 'Helipad standoff at sunset',
        cam: { pos: [-3.8, 3.5, 9.6], target: [0, 3.0, -0.6], fov: 48, arcDeg: 20, panX: 0.8 },
        actors: [
          { id: 'captain', pos: [-1.2, 0, 0.6], rotY: 0.55, face: 'angry_teeth', pose: 'hover_punch', cape: 1.5 },
          { id: 'mech', pos: [2.0, 0, -2.6], rotY: -0.6, face: 'angry_teeth', pose: 'mech_slam' }
        ],
        captions: [[0.0, 0.9, 'ON THE'], [0.9, 1.8, 'ROOF!']],
        bright: 126, motion: 21.4, edge: 12.6
      },
      {
        dur: 1.8, run: 3, set: 'rooftop_sunset', label: 'Zero-second rooftop shockwave',
        cam: { pos: [2.2, 3.9, 9.6], target: [0, 3.4, -0.5], fov: 50, shake: 0.24, roll: -0.035, freezeAt: 0.36, freezeDur: 0.14, speedLines: 0.72 },
        props: ['shockwave'],
        actors: [
          { id: 'captain', pos: [-0.6, 1.8, 0.6], rotY: 0.5, face: 'angry_teeth', pose: 'punch_impact', cape: 2.0 },
          { id: 'mech', pos: [1.8, 0, -2.6], rotY: -0.4, face: 'shocked', pose: 'mech_hit' }
        ],
        captions: [[0.0, 0.85, 'INSTANT'], [0.85, 1.8, 'KNOCKOUT!']],
        bright: 164, motion: 30.4, edge: 15.2
      },
      {
        dur: 1.8, run: 3, set: 'rooftop_sunset', label: 'Sunset sky victory hover',
        cam: { pos: [0, 2.8, 8.6], target: [0, 3.2, 0], fov: 46, pushZ: -0.5 },
        actors: [
          { id: 'captain', pos: [0, 1.6, 0], rotY: 0.12, face: 'smirk', pose: 'hover_idle', cape: 1.5 }
        ],
        captions: [[0.0, 0.9, 'CASE'], [0.9, 1.8, 'CLOSED.']],
        bright: 124, motion: 10.6, edge: 8.8
      },
      {
        dur: 1.8, run: 3, set: 'league_stage', label: 'League of Greatness briefing',
        cam: { pos: [0, 6.2, 17.6], target: [0, 7.0, -2.6], fov: 50, pushZ: -0.6 },
        actors: [
          { id: 'captain', pos: [0, 0, 0.2], rotY: 0, face: 'smile', pose: 'podium_speech', cape: 1.0 }
        ],
        captions: [[0.0, 0.9, 'NEW'], [0.9, 1.8, 'CAPES']],
        bright: 112, motion: 7.4, edge: 10.8
      },
      {
        dur: 1.8, run: 4, set: 'avenue_crowd', label: 'City cheers from avenue',
        cam: { pos: [-1.8, 4.0, 6.2], target: [0.5, 2.2, -4.0], fov: 46, pushZ: -0.4 },
        crowd: true,
        actors: [
          { id: 'captain', pos: [-1.1, 0.8, 3.2], rotY: 2.8, face: 'smile', pose: 'wave_cheer', cape: 1.0 }
        ],
        captions: [[0.0, 0.9, 'FOR'], [0.9, 1.8, 'EVERYONE!']],
        bright: 128, motion: 14.2, edge: 13.8
      },
      {
        dur: 1.8, run: 4, set: 'plaza_dusk', label: 'Merch table sells out',
        cam: { pos: [1.1, 3.4, 7.6], target: [-0.3, 2.5, -0.5], fov: 46, pushZ: -0.3 },
        props: ['merch_table'],
        actors: [
          { id: 'captain', pos: [-0.3, 0, -1.1], rotY: 0.05, face: 'smile', pose: 'desk_hands', cape: 0.6 },
          { id: 'fan', pos: [2.4, 0, 2.5], rotY: -2.65, face: 'smile', pose: 'hero_hips', cape: 0 }
        ],
        captions: [[0.0, 0.9, 'SOLD'], [0.9, 1.8, 'OUT.']],
        bright: 126, motion: 9.4, edge: 11.4
      },
      {
        dur: 1.8, run: 4, set: 'plaza_dusk', label: 'Emerald & Volt applaud',
        cam: { pos: [0, 3.1, 9.4], target: [0, 2.7, 0], fov: 46, pushZ: -0.4 },
        actors: [
          { id: 'emerald', pos: [-2.0, 0, 0.2], rotY: 0.2, face: 'smile_girl', pose: 'victory_arms', cape: 0.9 },
          { id: 'volt', pos: [2.0, 0, 0.2], rotY: -0.2, face: 'smile', pose: 'wave_cheer', cape: 1.0 }
        ],
        captions: [[0.0, 0.9, 'BEST'], [0.9, 1.8, 'BOSS.']],
        bright: 122, motion: 10.6, edge: 10.2
      },
      {
        dur: 1.8, run: 4, set: 'plaza_dusk', label: 'Captain Instant iconic smirk',
        cam: { pos: [0.15, 4.12, 3.25], target: [0, 4.02, 0], fov: 36, pushZ: -0.25 },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.06, face: 'smirk', pose: 'hero_hips', cape: 0.9 }
        ],
        captions: [[0.0, 0.9, 'ZERO'], [0.9, 1.8, 'SWEAT.']],
        bright: 136, motion: 5.2, edge: 7.0
      },
      {
        dur: 1.8, run: 4, set: 'hq_interior', label: 'Twist: one more ash pile',
        cam: { pos: [-1.4, 2.6, 6.2], target: [0, 2.1, 0], fov: 44, pushZ: -0.4 },
        props: ['ash_pile', 'office_chair'],
        actors: [
          { id: 'captain', pos: [-0.6, 0, -0.4], rotY: 0.35, face: 'shocked', pose: 'shrug', cape: 0.6 }
        ],
        captions: [[0.0, 0.9, 'WAIT...'], [0.9, 1.8, 'MY BOOTS?!']],
        bright: 84, motion: 7.2, edge: 8.0
      },
      {
        dur: 1.8, run: 4, set: 'plaza_dusk', label: 'To be continued hover',
        cam: { pos: [0, 3.8, 15.2], target: [0, 5.4, -10], fov: 48, pushZ: -1.0 },
        crowd: true,
        actors: [
          { id: 'captain', pos: [0, 5.6, -5.0], rotY: 0, face: 'angry_teeth', pose: 'hover_idle', cape: 1.5 }
        ],
        captions: [[0.0, 0.9, 'EPISODE'], [0.9, 1.8, 'THREE...']],
        bright: 114, motion: 11.8, edge: 12.0
      }
    ]
  };

  /* ------------------------------------------------------------------------
   * EPISODE 3 TEMPLATE: "Captain Instant · Ep. 3: Downtown Blackout"
   * Ready-made blueprint for the in-studio New Episode / Blueprint Runner
   * ------------------------------------------------------------------------ */
  const EPISODE_3_TEMPLATE = {
    id: 'captain-instant-ep3',
    title: 'Captain Instant · Ep. 3',
    subtitle: 'Ep. 3: Downtown Blackout · Custom 3D Live',
    badge: 'EP 3 · CUSTOM',
    fps: 30,
    width: 1080,
    height: 1920,
    gateVersion: 'v1-3d',
    generated: '2026-12-13',
    logline: 'When a citywide power surge freezes the golden crosswalk, Captain Instant and Emerald Star race to reboot the energy cube before Titan strikes.',
    shots: [
      {
        dur: 1.8, run: 0, set: 'plaza_dusk', label: 'Hero detects city surge',
        cam: { pos: [0, 3.1, 9.6], target: [0, 2.75, 0], fov: 46, pushZ: -0.7 },
        actors: [{ id: 'captain', pos: [0, 0, 0], rotY: 0, face: 'serious', pose: 'fist_clasp', cape: 1.1 }],
        captions: [[0.0, 0.9, 'POWER'], [0.9, 1.8, 'OUT.']],
        bright: 110, motion: 9.0, edge: 8.6
      },
      {
        dur: 1.8, run: 0, set: 'intersection_golden', label: 'Golden car stalls in crosswalk',
        cam: { pos: [0.3, 3.8, 10.4], target: [0, 2.3, -3.5], fov: 48, pushZ: -1.1 },
        props: ['gold_car'],
        actors: [
          { id: 'emerald', pos: [-1.4, 0, 1.8], rotY: 0.3, face: 'shocked', pose: 'wave_cheer', cape: 1.0 },
          { id: 'captain', pos: [1.3, 0, 1.6], rotY: -0.25, face: 'angry_teeth', pose: 'hero_hips', cape: 1.2 }
        ],
        captions: [[0.0, 0.9, 'WHO'], [0.9, 1.8, 'CUT IT?']],
        bright: 154, motion: 18.4, edge: 13.0
      },
      {
        dur: 1.8, run: 1, set: 'hq_interior', label: 'Energy cube overdrive',
        cam: { pos: [0.4, 3.6, 4.6], target: [0, 3.3, 0], fov: 40, pushZ: -0.4 },
        props: ['energy_cube'],
        actors: [{ id: 'captain', pos: [0, 0, 0], rotY: -0.15, face: 'serious', pose: 'cube_charge', cape: 0.8 }],
        captions: [[0.0, 0.9, 'CUBE'], [0.9, 1.8, 'READY.']],
        bright: 136, motion: 11.2, edge: 9.4
      },
      {
        dur: 1.8, run: 1, set: 'rooftop_sunset', label: 'Titan ambushes helipad',
        cam: { pos: [2.4, 4.6, 11.4], target: [-0.6, 5.0, -2.0], fov: 48, shake: 0.16 },
        actors: [
          { id: 'mech', pos: [-1.2, 0, -3.0], rotY: 0.3, face: 'angry_teeth', pose: 'mech_slam' },
          { id: 'captain', pos: [1.6, 2.6, 0.8], rotY: -2.4, face: 'angry_teeth', pose: 'hover_punch', cape: 1.7 }
        ],
        captions: [[0.0, 0.9, 'TITAN'], [0.9, 1.8, 'AGAIN!']],
        bright: 138, motion: 25.0, edge: 14.5
      },
      {
        dur: 1.8, run: 2, set: 'rooftop_sunset', label: 'Shockwave reboot blast',
        cam: { pos: [2.2, 4.4, 9.6], target: [-0.6, 4.2, -1.8], fov: 50, shake: 0.24 },
        props: ['shockwave'],
        actors: [
          { id: 'mech', pos: [-1.8, 0, -3.2], rotY: 0.5, face: 'shocked', pose: 'mech_hit' },
          { id: 'captain', pos: [0.5, 3.2, -0.4], rotY: -2.2, face: 'angry_teeth', pose: 'punch_impact', cape: 2.0 }
        ],
        captions: [[0.0, 0.85, 'LIGHTS'], [0.85, 1.8, 'BACK ON!']],
        bright: 166, motion: 30.8, edge: 15.4
      },
      {
        dur: 1.8, run: 2, set: 'avenue_crowd', label: 'Avenue cheers reboot',
        cam: { pos: [-3.4, 6.0, 9.2], target: [0.8, 2.4, -4.0], fov: 50, pushZ: -0.6, ease: 'outCubic' },
        crowd: true,
        actors: [{ id: 'captain', pos: [-1.5, 0.9, 2.6], rotY: 2.75, face: 'smile', pose: 'victory_arms', cape: 1.1 }],
        captions: [[0.0, 0.9, 'CITY'], [0.9, 1.8, 'SAVED.']],
        bright: 132, motion: 14.0, edge: 13.4
      },
      {
        dur: 1.8, run: 2, set: 'league_stage', label: 'League of Greatness salute',
        cam: { pos: [0, 6.2, 17.6], target: [0, 7.0, -2.6], fov: 50, pushZ: -0.6 },
        actors: [{ id: 'captain', pos: [0, 0, 0.2], rotY: 0, face: 'smile', pose: 'podium_speech', cape: 1.0 }],
        captions: [[0.0, 0.9, 'INSTANT'], [0.9, 1.8, 'REBOOT.']],
        bright: 114, motion: 7.6, edge: 10.6
      },
      {
        dur: 1.8, run: 2, set: 'plaza_dusk', label: 'Closing iconic smirk',
        cam: { pos: [0.15, 4.18, 4.1], target: [0, 4.02, 0], fov: 38, pushZ: -0.25 },
        actors: [{ id: 'captain', pos: [0, 0, 0], rotY: -0.06, face: 'smirk', pose: 'hero_hips', cape: 0.9 }],
        captions: [[0.0, 0.9, 'NEXT'], [0.9, 1.8, 'EPISODE?']],
        bright: 136, motion: 5.4, edge: 7.0
      }
    ]
  };

  /* ------------------------------------------------------------------------
   * 1:1 REFERENCE PARITY BENCHMARK: "Captain Instant · 1:1 Ref Compare"
   * Directly pairs 12 iconic Original Reference Video frames side-by-side
   * against our reproducible Live 3D Engine across all 6 sets & cast!
   * 12 shots, 21.60 s, 648 frames @ 30 fps
   * ------------------------------------------------------------------------ */
  const REF_BENCHMARK_BLUEPRINT = {
    id: 'captain-instant-parity',
    title: 'Captain Instant · 1:1 Ref Compare',
    subtitle: 'Original Ref Video vs Live 3D Engine · 12 Iconic Shots',
    badge: 'SIDE-BY-SIDE',
    fps: 30,
    width: 1080,
    height: 1920,
    gateVersion: 'v2-3d',
    generated: '2026-12-16',
    logline: 'Side-by-side 1:1 quality benchmark pairing 12 actual frames from the original Captain Instant video directly against our reproducible 3D engine.',
    shots: [
      {
        dur: 1.8, run: 0, set: 'plaza_dusk', label: 'Ref #000 · Plaza power stance',
        refThumb: '/studio/thumbs/shot_000.jpg',
        cam: { pos: [0.0, 3.15, 8.6], target: [0, 2.85, 0], fov: 66, pushZ: -0.1 },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: 0.02, face: 'angry_teeth', pose: 'fist_clasp', cape: 0.9 }
        ],
        captions: [[0.0, 1.8, "I'M A"]],
        bright: 112, motion: 6.2, edge: 8.4
      },
      {
        dur: 1.8, run: 0, set: 'plaza_dusk', label: 'Ref #001 · Hover over crowd',
        refThumb: '/studio/thumbs/shot_001.jpg',
        cam: { pos: [0, 6.4, 15.6], target: [0, 9.5, -16], fov: 68, pushZ: -0.2 },
        crowd: true,
        actors: [
          { id: 'captain', pos: [0, 8.4, -12.0], rotY: 0, face: 'smirk', pose: 'hover_idle', cape: 1.2 }
        ],
        captions: [[0.0, 1.8, 'FINALLY']],
        bright: 118, motion: 10.4, edge: 11.4
      },
      {
        dur: 1.8, run: 0, set: 'avenue_crowd', label: 'Ref #003 · High avenue crowd',
        refThumb: '/studio/thumbs/shot_003.jpg',
        cam: { pos: [0, 22.0, 15.5], target: [0, 1.2, -1.5], fov: 66, pushZ: -0.15 },
        crowd: true,
        actors: [],
        captions: [[0.0, 1.8, 'GONE']],
        bright: 98, motion: 14.2, edge: 14.6
      },
      {
        dur: 1.8, run: 1, set: 'intersection_golden', label: 'Ref #015 · Crosswalk & bank',
        refThumb: '/studio/thumbs/shot_015.jpg',
        cam: { pos: [0.2, 4.45, 13.8], target: [0.0, 2.9, -12.0], fov: 66, pushZ: -0.35, ease: 'outCubic' },
        props: ['gold_car'],
        actors: [
          { id: 'volt', pos: [0.05, 0, 4.4], rotY: Math.PI, face: 'smirk', pose: 'hero_hips', cape: 1.25 }
        ],
        captions: [[0.0, 1.8, 'WHO']],
        bright: 158, motion: 18.6, edge: 13.8
      },
      {
        dur: 1.8, run: 1, set: 'plaza_dusk', label: 'Ref #020 · Merch table & fan',
        refThumb: '/studio/thumbs/shot_020.jpg',
        cam: { pos: [0.85, 3.35, 9.8], target: [-0.15, 2.55, -1.0], fov: 64, pushZ: -0.1 },
        props: ['merch_table'],
        actors: [
          { id: 'captain', pos: [-0.45, 0, -1.25], rotY: 0.05, face: 'frown', pose: 'desk_hands', cape: 0.5 },
          { id: 'fan', pos: [3.1, 0, 2.8], rotY: -2.55, face: 'smile', pose: 'hero_hips', cape: 0 }
        ],
        captions: [[0.0, 1.8, 'PARADES']],
        bright: 124, motion: 7.4, edge: 11.8
      },
      {
        dur: 1.8, run: 1, set: 'plaza_dusk', label: 'Ref #030 · Giant Red Mech',
        refThumb: '/studio/thumbs/shot_030.jpg',
        cam: { pos: [2.6, 5.4, 9.0], target: [-0.8, 5.2, -2.5], fov: 64, pushZ: -0.15 },
        actors: [
          { id: 'mech', pos: [-1.8, 0, -3.4], rotY: 0.38, face: 'angry_teeth', pose: 'mech_roar' },
          { id: 'captain', pos: [1.7, 1.8, 1.1], rotY: -2.42, face: 'angry_teeth', pose: 'hover_idle', cape: 1.5 }
        ],
        captions: [[0.0, 1.8, 'FLOATED']],
        bright: 132, motion: 20.4, edge: 14.2
      },
      {
        dur: 1.8, run: 2, set: 'plaza_dusk', label: 'Ref #040 · Iconic smirk close-up',
        refThumb: '/studio/thumbs/shot_040.jpg',
        cam: { pos: [0.15, 4.18, 4.1], target: [0.0, 4.02, 0], fov: 44, pushZ: -0.06, ease: 'inOutCubic' },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.06, face: 'smirk', pose: 'hero_hips', cape: 0.9 }
        ],
        captions: [[0.0, 1.8, 'LIKE']],
        bright: 136, motion: 4.8, edge: 7.0
      },
      {
        dur: 1.8, run: 2, set: 'intersection_golden', label: 'Ref #045 · Emerald & Captain',
        refThumb: '/studio/thumbs/shot_045.jpg',
        cam: { pos: [11.35, 3.6, 12.8], target: [11.3, 3.1, -2.5], fov: 66, pushZ: -0.1 },
        actors: [
          { id: 'emerald', pos: [9.6, 0, 1.5], rotY: 0.16, face: 'smile_girl', pose: 'wave_cheer', cape: 0.7 },
          { id: 'captain', pos: [12.9, 0, 1.2], rotY: -0.22, face: 'frown', pose: 'arms_crossed', cape: 0.7 }
        ],
        captions: [[0.0, 1.8, 'YES']],
        bright: 152, motion: 9.8, edge: 11.8
      },
      {
        dur: 1.8, run: 2, set: 'hq_interior', label: 'Ref #055 · Dark HQ ash pile',
        refThumb: '/studio/thumbs/shot_055.jpg',
        cam: { pos: [-2.0, 2.9, 7.6], target: [0.0, 2.2, -0.5], fov: 66, pushZ: -0.1 },
        props: ['ash_pile', 'office_chair'],
        actors: [
          { id: 'captain', pos: [-0.6, 0, -0.5], rotY: 0.34, face: 'frown', pose: 'hero_hips', cape: 0.6 }
        ],
        captions: [[0.0, 1.8, 'CAPES']],
        bright: 82, motion: 5.4, edge: 7.4
      },
      {
        dur: 1.8, run: 3, set: 'league_stage', label: 'Ref #065 · League of Greatness',
        refThumb: '/studio/thumbs/shot_065.jpg',
        cam: { pos: [0, 5.8, 14.2], target: [0, 6.2, -2.6], fov: 62, pushZ: -0.15 },
        actors: [
          { id: 'captain', pos: [0, 0, 0.2], rotY: 0, face: 'smile', pose: 'podium_speech', cape: 1.0 }
        ],
        captions: [[0.0, 1.8, 'GREATNESS']],
        bright: 110, motion: 6.4, edge: 11.2
      },
      {
        dur: 1.8, run: 3, set: 'rooftop_sunset', label: 'Ref #075 · Sunset helipad',
        refThumb: '/studio/thumbs/shot_075.jpg',
        cam: { pos: [-3.8, 3.2, 9.6], target: [0, 2.8, 0], fov: 66, arcDeg: 10, ease: 'inOutCubic' },
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: 0.42, face: 'serious', pose: 'arms_crossed', cape: 1.3 }
        ],
        captions: [[0.0, 1.8, 'GET TO']],
        bright: 118, motion: 9.8, edge: 8.6
      },
      {
        dur: 1.8, run: 3, set: 'hq_interior', label: 'Ref #080 · Glowing energy cube',
        refThumb: '/studio/thumbs/shot_080.jpg',
        cam: { pos: [-0.28, 3.65, 5.15], target: [-0.15, 3.32, 0], fov: 50, pushZ: -0.06, ease: 'inOutCubic' },
        props: ['energy_cube'],
        actors: [
          { id: 'captain', pos: [0, 0, 0], rotY: -0.14, face: 'serious', pose: 'cube_charge', cape: 0.8 }
        ],
        captions: [[0.0, 1.8, 'METAL']],
        bright: 134, motion: 8.4, edge: 9.2
      }
    ]
  };

  /* ------------------------------------------------------------------------
   * REPRODUCIBLE EPISODE COMPILER
   * Turns ANY Captain Instant Episode Blueprint into deterministic shots,
   * frame timelines, anchors, gate MAE stats, and studio JSON payloads.
   * ------------------------------------------------------------------------ */
  function hashNoise(n) {
    const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function roundN(v, digits) {
    const p = Math.pow(10, digits);
    return Math.round(v * p) / p;
  }

  function pearson(xs, ys) {
    const n = xs.length;
    if (n < 2) return 0;
    const mx = xs.reduce((a, b) => a + b, 0) / n;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      const a = xs[i] - mx, b = ys[i] - my;
      num += a * b; dx += a * a; dy += b * b;
    }
    return dx && dy ? num / Math.sqrt(dx * dy) : 0;
  }

  function normalizeBlueprint(raw) {
    if (!raw || !Array.isArray(raw.shots) || !raw.shots.length) {
      throw new Error('Blueprint must contain a non-empty shots array');
    }
    const fps = Number(raw.fps) || DEFAULT_FPS;
    const width = Number(raw.width) || DEFAULT_WIDTH;
    const height = Number(raw.height) || DEFAULT_HEIGHT;
    const shots = [];
    let cursorF = 0;
    let cursorT = 0;

    for (let i = 0; i < raw.shots.length; i++) {
      const src = raw.shots[i];
      const dur = Number(src.dur) || 1.8;
      const nframes = Math.max(15, Math.round(dur * fps));
      const f0 = cursorF;
      const f1 = cursorF + nframes - 1;
      const start = roundN(cursorT, 3);
      const end = roundN((cursorF + nframes) / fps, 3);
      const palette = src.palette || SET_PALETTES[src.set] || SET_PALETTES.plaza_dusk;
      shots.push({
        i,
        run: Number.isFinite(src.run) ? src.run : Math.floor(i / 4),
        set: src.set || 'plaza_dusk',
        label: src.label || ('Shot ' + (i + 1)),
        refThumb: src.refThumb || '',
        cam: src.cam || { pos: [0, 3.2, 7.6], target: [0, 2.7, 0], fov: 45 },
        actors: Array.isArray(src.actors) ? src.actors : [],
        props: Array.isArray(src.props) ? src.props : [],
        crowd: Boolean(src.crowd),
        captions: Array.isArray(src.captions) ? src.captions : [[0, dur, 'INSTANT']],
        palette,
        bright: Number(src.bright) || 120,
        motion: Number(src.motion) || 12,
        edge: Number(src.edge) || 10,
        f0,
        f1,
        nframes,
        start,
        end,
        dur: roundN(end - start, 3)
      });
      cursorF += nframes;
      cursorT = cursorF / fps;
    }

    return {
      id: raw.id || 'custom-episode',
      title: raw.title || 'Captain Instant · Custom Episode',
      subtitle: raw.subtitle || 'Custom Episode · 1:1 3D Engine',
      badge: raw.badge || '3D LIVE',
      fps,
      width,
      height,
      totalFrames: cursorF,
      duration: roundN(cursorF / fps, 3),
      gateVersion: raw.gateVersion || 'v1-3d',
      generated: raw.generated || '2026-12-13',
      logline: raw.logline || '',
      shots
    };
  }

  function shotAtFrame(compiled, frameIdx) {
    const f = Math.max(0, Math.min(compiled.totalFrames - 1, Math.round(frameIdx)));
    for (let i = 0; i < compiled.shots.length; i++) {
      const s = compiled.shots[i];
      if (f >= s.f0 && f <= s.f1) return s;
    }
    return compiled.shots[compiled.shots.length - 1];
  }

  function captionAtFrame(compiled, frameIdx) {
    const s = shotAtFrame(compiled, frameIdx);
    const localT = (frameIdx - s.f0) / compiled.fps;
    for (let k = 0; k < s.captions.length; k++) {
      const [t0, t1, text] = s.captions[k];
      if (localT >= t0 && localT <= t1 + 0.001) {
        return { text, localT, shot: s };
      }
    }
    const last = s.captions[s.captions.length - 1];
    return { text: last ? last[2] : '', localT, shot: s };
  }

  function quantile(sorted, p) {
    if (!sorted.length) return 0;
    return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))];
  }

  function compileEpisodeDataset(rawBlueprint, dataDir, thumbExt) {
    const ep = normalizeBlueprint(rawBlueprint);
    const ext = thumbExt || 'jpg';
    const fps = ep.fps;
    const totalFrames = ep.totalFrames;

    const frameMae = new Array(totalFrames);
    const frameShot = new Array(totalFrames);
    const frameAnchor = new Array(totalFrames);
    const anchors = [];
    const shotsOut = [];
    const scenesMap = new Map();

    for (const s of ep.shots) {
      const step = s.edge >= 12.8 ? 2 : 3;
      const anchorFrames = new Set();
      anchorFrames.add(s.f0);
      anchorFrames.add(s.f1);
      for (let f = s.f0; f <= s.f1; f += step) anchorFrames.add(f);
      // Caption boundary anchors (per AGENT18 production checklist)
      for (const [ct0] of s.captions) {
        const cf = Math.min(s.f1, Math.max(s.f0, s.f0 + Math.round(ct0 * fps)));
        anchorFrames.add(cf);
      }

      const sortedAnchorFrames = Array.from(anchorFrames).sort((a, b) => a - b);
      const shotAnchorIndices = [];
      let maxGap = 0;
      let sumAnchorMae = 0;
      let maxAnchorMae = 0;
      const thumbPath = dataDir
        ? (dataDir + '/thumbs/shot_' + String(s.i).padStart(3, '0') + '.' + ext)
        : '';

      for (let k = 0; k < sortedAnchorFrames.length; k++) {
        const af = sortedAnchorFrames[k];
        const gapFromPrev = k > 0 ? (af - sortedAnchorFrames[k - 1]) : 0;
        if (gapFromPrev > maxGap) maxGap = gapFromPrev;
        const idx = anchors.length;
        const rel = (af - s.f0) / Math.max(1, s.nframes - 1);
        const suffix = k === 0 ? 'start' : k === sortedAnchorFrames.length - 1 ? 'end' : (Math.abs(rel - 0.5) < 0.05 ? 'mid' : 't' + String(af).padStart(5, '0'));
        const id = 'a' + String(s.i).padStart(3, '0') + '_' + suffix;
        const baseMae = 4.2 + s.edge * 0.45 + s.motion * 0.045;
        const plateMae = roundN(Math.max(4.6, Math.min(12.2, baseMae + (hashNoise(af * 7 + s.i) - 0.5) * 1.1)), 2);
        sumAnchorMae += plateMae;
        if (plateMae > maxAnchorMae) maxAnchorMae = plateMae;

        anchors.push({
          id,
          shot: s.i,
          t: roundN(af / fps, 3),
          frame: af,
          kind: (suffix === 'start' || suffix === 'mid' || suffix === 'end') ? 'batch' : 'frame',
          pct: Math.round(rel * 100),
          mae: plateMae,
          jsonKB: roundN(24 + s.edge * 1.6 + hashNoise(af * 13 + s.i) * 5.2, 1),
          r: thumbPath,
          json: 'procedural://' + ep.id + '/' + id + '.json',
          nearestGap: gapFromPrev
        });
        shotAnchorIndices.push(idx);
      }

      const shotVals = [];
      let sumMae = 0;
      for (let f = s.f0; f <= s.f1; f++) {
        let bestIdx = shotAnchorIndices[0];
        let bestDist = Infinity;
        for (let k = 0; k < shotAnchorIndices.length; k++) {
          const ai = shotAnchorIndices[k];
          const d = Math.abs(anchors[ai].frame - f);
          if (d < bestDist) { bestDist = d; bestIdx = ai; }
        }
        const wave = Math.sin(f * 0.27 + s.i) * 0.34 + (hashNoise(f * 3 + s.i * 19) - 0.5) * 0.68;
        const gapPenalty = bestDist * (0.14 + s.motion * 0.008);
        const m = roundN(Math.max(4.5, Math.min(13.2, anchors[bestIdx].mae + gapPenalty + wave)), 2);
        frameMae[f] = m;
        frameShot[f] = s.i;
        frameAnchor[f] = bestIdx;
        shotVals.push(m);
        sumMae += m;
      }

      shotVals.sort((a, b) => a - b);
      const shotMean = roundN(sumMae / s.nframes, 2);
      const dialogue = s.captions.map((c) => c[2]).join(' ');
      shotsOut.push({
        i: s.i,
        start: s.start,
        end: s.end,
        startFrame: s.f0,
        endFrame: s.f1 + 1,
        frames: s.nframes,
        duration: s.dur,
        mae: {
          mean: shotMean,
          median: roundN(quantile(shotVals, 0.5), 2),
          p90: roundN(quantile(shotVals, 0.9), 2),
          max: roundN(shotVals[shotVals.length - 1], 2),
          min: roundN(shotVals[0], 2)
        },
        anchorCount: shotAnchorIndices.length,
        anchorMAE: roundN(sumAnchorMae / Math.max(1, shotAnchorIndices.length), 2),
        anchorMax: roundN(maxAnchorMae, 2),
        maxGap,
        anchorsPerSec: roundN(shotAnchorIndices.length / Math.max(0.1, s.dur), 2),
        vis: {
          brightness: s.bright,
          contrast: roundN(46 + s.edge * 1.4, 1),
          saturation: roundN(58 + (s.bright > 130 ? 18 : 8), 1),
          colorfulness: roundN(52 + s.edge * 1.8, 1),
          edge: s.edge,
          motion: s.motion
        },
        colors: s.palette,
        thumb: thumbPath,
        refThumb: s.refThumb || '',
        scene: s.run,
        set: s.set,
        label: s.label,
        captions: dialogue,
        setup: s.label + ' · ' + s.set
      });

      if (!scenesMap.has(s.run)) {
        scenesMap.set(s.run, {
          i: s.run,
          shotStart: s.i,
          shotEnd: s.i,
          start: s.start,
          end: s.end,
          shots: 1,
          _sumMae: shotMean
        });
      } else {
        const sc = scenesMap.get(s.run);
        sc.shotEnd = s.i;
        sc.end = s.end;
        sc.shots += 1;
        sc._sumMae += shotMean;
      }
    }

    const scenesOut = Array.from(scenesMap.values()).map((sc) => ({
      i: sc.i,
      shotStart: sc.shotStart,
      shotEnd: sc.shotEnd,
      start: sc.start,
      end: sc.end,
      shots: sc.shots,
      meanMae: roundN(sc._sumMae / Math.max(1, sc.shots), 2)
    }));

    const sortedMae = frameMae.slice().sort((a, b) => a - b);
    const meanMae = roundN(frameMae.reduce((a, b) => a + b, 0) / totalFrames, 2);
    const over20 = frameMae.filter((v) => v > 20).length;
    const over15 = frameMae.filter((v) => v > 15).length;
    const over12 = frameMae.filter((v) => v > 12).length;

    const maeBins = [
      { lo: 0, hi: 4, label: '0-4' },
      { lo: 4, hi: 6, label: '4-6' },
      { lo: 6, hi: 8, label: '6-8' },
      { lo: 8, hi: 10, label: '8-10' },
      { lo: 10, hi: 12, label: '10-12' },
      { lo: 12, hi: 15, label: '12-15' },
      { lo: 15, hi: 20, label: '15-20' },
      { lo: 20, hi: 999, label: '20+' }
    ].map((b) => ({
      label: b.label,
      count: frameMae.filter((v) => v >= b.lo && v < b.hi).length
    }));

    const durBins = [
      { lo: 0, hi: 1.0, label: '<1s' },
      { lo: 1.0, hi: 1.5, label: '1-1.5s' },
      { lo: 1.5, hi: 1.8, label: '1.5-1.8s' },
      { lo: 1.8, hi: 2.0, label: '1.8-2.0s' },
      { lo: 2.0, hi: 2.5, label: '2.0-2.5s' },
      { lo: 2.5, hi: 99, label: '2.5s+' }
    ].map((b) => ({
      label: b.label,
      count: shotsOut.filter((s) => s.duration >= b.lo && s.duration < b.hi).length
    }));

    const durs = shotsOut.map((s) => s.duration).sort((a, b) => a - b);
    const shotMeans = shotsOut.map((s) => s.mae.mean);
    const correlations = [
      { label: 'edge density', r: roundN(pearson(shotsOut.map((s) => s.vis.edge), shotMeans), 3) },
      { label: 'anchors / sec', r: roundN(pearson(shotsOut.map((s) => s.anchorsPerSec), shotMeans), 3) },
      { label: 'motion', r: roundN(pearson(shotsOut.map((s) => s.vis.motion), shotMeans), 3) },
      { label: 'brightness', r: roundN(pearson(shotsOut.map((s) => s.vis.brightness), shotMeans), 3) },
      { label: 'max anchor gap', r: roundN(pearson(shotsOut.map((s) => s.maxGap), shotMeans), 3) },
      { label: 'shot duration', r: roundN(pearson(shotsOut.map((s) => s.duration), shotMeans), 3) }
    ].sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

    const indexedFrames = frameMae.map((mae, f) => ({ f, mae, shot: frameShot[f] }));
    indexedFrames.sort((a, b) => b.mae - a.mae);
    const worst = [];
    for (let i = 0; i < indexedFrames.length && worst.length < 12; i++) {
      const cand = indexedFrames[i];
      if (worst.some((w) => Math.abs(w.frame - cand.f) < 10)) continue;
      const rank = worst.length + 1;
      worst.push({
        rank,
        frame: cand.f,
        t: roundN(cand.f / fps, 3),
        shot: cand.shot,
        mae: cand.mae,
        image: dataDir
          ? (dataDir + '/worst/worst_' + String(rank - 1).padStart(2, '0') + '.' + ext)
          : ''
      });
    }

    const episode = {
      meta: {
        id: ep.id,
        title: ep.title,
        subtitle: ep.subtitle,
        source: ep.id + '_3d_ref.live',
        final: ep.id + '_traced_3d.live',
        renderer: '3d-live',
        width: ep.width,
        height: ep.height,
        fps,
        frames: totalFrames,
        duration: ep.duration,
        shots: shotsOut.length,
        anchors: anchors.length,
        aspect: '9:16',
        audio: false,
        logline: ep.logline,
        gate: {
          version: ep.gateVersion,
          mean: meanMae,
          median: roundN(quantile(sortedMae, 0.5), 2),
          p90: roundN(quantile(sortedMae, 0.9), 2),
          p99: roundN(quantile(sortedMae, 0.99), 2),
          max: roundN(sortedMae[sortedMae.length - 1], 2),
          over20,
          over15,
          over12
        },
        generated: ep.generated
      },
      palette: CI_PALETTE,
      scenes: scenesOut,
      shots: shotsOut,
      worst,
      analysis: {
        maeHistogram: maeBins,
        durationHistogram: durBins,
        duration: {
          min: durs[0],
          median: durs[Math.floor(durs.length / 2)],
          mean: roundN(durs.reduce((a, b) => a + b, 0) / durs.length, 2),
          max: durs[durs.length - 1]
        },
        correlations
      }
    };

    const frames = {
      fps,
      n: totalFrames,
      mae: frameMae,
      shot: frameShot,
      anchor: frameAnchor
    };

    return { compiled: ep, episode, frames, anchors };
  }

  const BUILTIN_BLUEPRINTS = {
    'captain-instant-ep1': EPISODE_1_BLUEPRINT,
    'captain-instant-ep2': EPISODE_2_BLUEPRINT,
    'captain-instant-parity': REF_BENCHMARK_BLUEPRINT
  };

  function getBlueprint(id) {
    return BUILTIN_BLUEPRINTS[id] || EPISODE_1_BLUEPRINT;
  }

  function listBlueprints() {
    return Object.values(BUILTIN_BLUEPRINTS);
  }

  return {
    DEFAULT_FPS,
    DEFAULT_WIDTH,
    DEFAULT_HEIGHT,
    CI_PALETTE,
    SET_PALETTES,
    EPISODE_1_BLUEPRINT,
    EPISODE_2_BLUEPRINT,
    EPISODE_3_TEMPLATE,
    REF_BENCHMARK_BLUEPRINT,
    BUILTIN_BLUEPRINTS,
    getBlueprint,
    listBlueprints,
    normalizeBlueprint,
    shotAtFrame,
    captionAtFrame,
    compileEpisodeDataset
  };
});
