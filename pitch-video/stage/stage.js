// Deterministic 1920x1080 30fps Animation Engine for AgroVerse 3-Minute Pitch Video
// Driven frame-by-frame by render_video.mjs via window.renderAt(t)

const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOutCubic = (x) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const range = (t, t0, t1) => clamp((t - t0) / (t1 - t0));

window.__SUBTITLES = [];
window.setSubtitles = (subs) => { window.__SUBTITLES = subs || []; };

const $ = (id) => document.getElementById(id);

const S1_KEYWORDS = [
  {
    t0: 1.5, t1: 9.5,
    label: 'CHALLENGE 01 / 04',
    title: 'Agricultural Challenges',
    sub: 'Rising cultivation costs and limited modern tools burden small-scale farmers.',
  },
  {
    t0: 9.5, t1: 17.5,
    label: 'CHALLENGE 02 / 04',
    title: 'Market Uncertainty',
    sub: 'Multi-intermediary supply chains create price volatility and thin farmer margins.',
  },
  {
    t0: 17.5, t1: 25.5,
    label: 'CHALLENGE 03 / 04',
    title: 'Limited Consumer Participation',
    sub: 'Millions of city residents have little opportunity to take part in how food is grown.',
  },
  {
    t0: 25.5, t1: 35.0,
    label: 'CHALLENGE 04 / 04',
    title: 'Disconnect Between Farmers and Consumers',
    sub: 'What if anyone could become part of real farming without owning an entire farm?',
  },
];

const S4_STEPS = [
  {
    t0: 85, t1: 90.5,
    vBadge: 'STEP 1 · PLOT SELECTION',
    vTitle: 'Select a Physical Farm Plot',
    vDesc: 'Customer browses available plots in Bangladesh and reserves Plot SAV-A04.',
    vStage: 'PLOT RESERVED',
    pct: 12, plantScale: 0.0, fruitOpacity: 0,
    rBadge: 'PHYSICAL FARM · SAVAR',
    rTitle: 'Demarcated Agricultural Plot Allocated',
    rDesc: 'A real physical plot is reserved exclusively for the customer’s upcoming crop cycle.',
    rImg: 1, proof: false,
  },
  {
    t0: 90.5, t1: 96.5,
    vBadge: 'STEP 2 · CROP SELECTION',
    vTitle: 'Choose Crops & Start Farming Cycle',
    vDesc: 'Customer picks Tomatoes and initiates a transparent virtual-to-real farming cycle.',
    vStage: 'CYCLE INITIATED',
    pct: 22, plantScale: 0.15, fruitOpacity: 0,
    rBadge: 'PLATFORM DISPATCH',
    rTitle: 'Cultivation Schedule Generated',
    rDesc: 'Crop-specific growing stages and field task plans are created automatically.',
    rImg: 1, proof: false,
  },
  {
    t0: 96.5, t1: 102.0,
    vBadge: 'STEP 3 · FARMER ASSIGNMENT',
    vTitle: 'Real Farmer Receives Daily Tasks',
    vDesc: 'Assigned field farmer receives structured soil preparation and planting tasks.',
    vStage: 'FARMER ASSIGNED',
    pct: 35, plantScale: 0.30, fruitOpacity: 0,
    rBadge: 'FIELD OPERATIONS',
    rTitle: 'Assigned Local Farmer On-Site',
    rDesc: 'Experienced Bangladeshi farmers manage every physical operation on the allocated land.',
    rImg: 2, proof: false,
  },
  {
    t0: 102.0, t1: 108.0,
    vBadge: 'STEP 4 · ACTIVE CULTIVATION',
    vTitle: 'Soil Prep, Planting & Daily Care',
    vDesc: 'Real-world soil tilling, seed planting, irrigation, and crop care happen on the farm.',
    vStage: 'PLANTING & CARE',
    pct: 52, plantScale: 0.58, fruitOpacity: 0,
    rBadge: 'ON-GROUND CULTIVATION',
    rTitle: 'Preparing Soil, Planting & Watering',
    rDesc: 'Farmers plant healthy seedlings, irrigate regularly, and monitor crop vitality.',
    rImg: 2, proof: false,
  },
  {
    t0: 108.0, t1: 114.0,
    vBadge: 'STEP 5 · FIELD DOCUMENTATION',
    vTitle: 'Farmer Uploads Real Evidence',
    vDesc: 'Every key milestone is documented with timestamped photos, videos, and field logs.',
    vStage: 'EVIDENCE UPLOADED',
    pct: 70, plantScale: 0.80, fruitOpacity: 0.35,
    rBadge: 'TRANSPARENT VERIFICATION',
    rTitle: 'Real Photos & Video Progress Submitted',
    rDesc: 'Field farmers capture live visual evidence directly from the plot for verification.',
    rImg: 3, proof: true,
  },
  {
    t0: 114.0, t1: 119.5,
    vBadge: 'STEP 6 · VERIFIED VIRTUAL SYNC',
    vTitle: 'Virtual Farm Reflects Real Growth',
    vDesc: 'Once verified, the customer’s interactive virtual plot mirrors real-world crop growth.',
    vStage: 'FRUITING · VERIFIED',
    pct: 88, plantScale: 1.0, fruitOpacity: 0.9,
    rBadge: 'DIGITAL-TO-REAL BRIDGE',
    rTitle: 'Verified Progress Synced Live',
    rDesc: 'No artificial shortcuts — virtual growth always matches real agricultural progress.',
    rImg: 3, proof: true,
  },
  {
    t0: 119.5, t1: 125.0,
    vBadge: 'STEP 7 · HARVEST READY',
    vTitle: 'Customer Receives Harvest Alert',
    vDesc: 'When real crops reach maturity, a harvest notification invites the customer to decide.',
    vStage: 'HARVEST READY!',
    pct: 100, plantScale: 1.08, fruitOpacity: 1.0,
    rBadge: 'HARVEST COMPLETE',
    rTitle: 'Fresh Ripe Produce Ready on Farm',
    rDesc: 'Peak-freshness crops are harvested and prepared according to customer choice.',
    rImg: 4, proof: true,
  },
];

function setSceneOpacity(id, t, tStart, tEnd, fade = 0.7) {
  const el = $(id);
  let op = 0;
  if (t >= tStart - fade && t <= tEnd + fade) {
    if (t < tStart) op = easeInOutCubic((t - (tStart - fade)) / fade);
    else if (t > tEnd) op = 1 - easeInOutCubic((t - tEnd) / fade);
    else op = 1;
  }
  el.style.opacity = op.toFixed(4);
  return op;
}

function kenBurns(el, p, s0 = 1.0, s1 = 1.11, x0 = 0, x1 = -18, y0 = 0, y1 = -10) {
  const s = lerp(s0, s1, p);
  const x = lerp(x0, x1, p);
  const y = lerp(y0, y1, p);
  el.style.transform = `scale(${s.toFixed(4)}) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
}

// Deterministic floating golden bokeh particles for cinematic polish
const PARTICLES = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 197.3) % 1920),
  y: ((i * 113.7) % 1080),
  r: 2 + (i % 5) * 1.4,
  vy: 14 + (i % 4) * 7,
  vx: ((i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 3)),
  phase: i * 0.7,
  gold: i % 3 !== 0,
}));

function drawParticles(t) {
  const canvas = $('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1920, 1080);

  // Active during Scene 3 reveal/showcase, Scene 5B business model, and Scene 6 end screen
  let intensity = 0;
  if (t >= 55 && t <= 65) intensity = 0.85;
  else if (t >= 141 && t <= 156) intensity = 0.45;
  else if (t >= 167.5) intensity = Math.min(0.9, range(t, 167.5, 170) * 0.9);
  if (intensity <= 0.01) return;

  for (const p of PARTICLES) {
    const px = ((p.x + t * p.vx + Math.sin(t * 0.7 + p.phase) * 18) % 1920 + 1920) % 1920;
    const py = ((p.y - t * p.vy) % 1080 + 1080) % 1080;
    const alpha = intensity * (0.28 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2 + p.phase)));
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.gold ? `rgba(250, 204, 21, ${alpha.toFixed(3)})` : `rgba(134, 239, 172, ${alpha.toFixed(3)})`;
    ctx.fill();
  }
}

window.renderAt = function renderAt(t) {
  // Timeline bar
  $('timeline-fill').style.width = `${clamp(t / 180) * 100}%`;
  drawParticles(t);

  // Watermark visibility (hide during opening 1.5s, Scene 3 logo reveal 55-64s, and Scene 6 end screen 168-180s)
  const wm = $('brand-watermark');
  let wmOp = 1;
  if (t < 1.5) wmOp = easeOutCubic(t / 1.5);
  else if (t >= 54.5 && t <= 64.5) wmOp = 0;
  else if (t >= 167.8) wmOp = 1 - easeOutCubic(range(t, 167.8, 169.0));
  wm.style.opacity = clamp(wmOp).toFixed(4);

  const wmLabel = $('wm-scene-label');
  if (t < 34.4) wmLabel.textContent = '01 · THE PROBLEM';
  else if (t < 55) wmLabel.textContent = '02 · GLOBAL GOALS';
  else if (t < 85) wmLabel.textContent = '03 · INTRODUCING AGROVERSE';
  else if (t < 125) wmLabel.textContent = '04 · HOW IT WORKS';
  else if (t < 153.6) wmLabel.textContent = '05 · HARVEST & BUSINESS MODEL';
  else wmLabel.textContent = '06 · VISION & CLOSING';

  // ==================== SCENE 1 (0 - 34.4s) ====================
  if (setSceneOpacity('scene1', t, 0, 34.4, 0.75) > 0) {
    const img1 = $('s1-img-1');
    const img2 = $('s1-img-2');
    const img3 = $('s1-img-3');
    kenBurns(img1, range(t, 0, 14), 1.02, 1.13, 0, -24, 0, -10);
    kenBurns(img2, range(t, 10, 25), 1.12, 1.02, -20, 15, -8, 6);
    kenBurns(img3, range(t, 21, 35.5), 1.02, 1.12, 14, -18, 0, -12);

    img2.style.opacity = easeInOutCubic(range(t, 10.5, 12.2)).toFixed(4);
    img3.style.opacity = easeInOutCubic(range(t, 21.5, 23.2)).toFixed(4);

    // Active keyword card
    const kwCard = $('s1-kw-card');
    let activeKw = S1_KEYWORDS[0];
    for (const k of S1_KEYWORDS) {
      if (t >= k.t0 && t < k.t1) { activeKw = k; break; }
    }
    $('s1-kw-label').textContent = activeKw.label;
    $('s1-kw-title').textContent = activeKw.title;
    $('s1-kw-sub').textContent = activeKw.sub;

    const kwIn = easeOutCubic(range(t, activeKw.t0, activeKw.t0 + 0.65));
    const kwOut = 1 - easeInOutCubic(range(t, activeKw.t1 - 0.55, activeKw.t1));
    const kwOp = t < 1.5 ? 0 : Math.min(kwIn, kwOut);
    kwCard.style.opacity = kwOp.toFixed(4);
    kwCard.style.transform = `translateY(${lerp(28, 0, kwIn).toFixed(2)}px)`;

    // Supply chain bar visible during middle beat (10.5 - 22.5s)
    const scBar = $('s1-supply-bar');
    const scOp = Math.min(easeOutCubic(range(t, 11.2, 12.2)), 1 - easeOutCubic(range(t, 21.2, 22.2)));
    scBar.style.opacity = scOp.toFixed(4);
    scBar.style.transform = `translateY(${lerp(20, 0, scOp).toFixed(2)}px)`;
  }

  // ==================== SCENE 2 (34.4 - 55s) ====================
  if (setSceneOpacity('scene2', t, 34.4, 55, 0.75) > 0) {
    kenBurns($('s2-img'), range(t, 34.0, 55.5), 1.04, 1.14, 0, -24, 0, -10);
    const hIn = easeOutCubic(range(t, 34.6, 35.8));
    $('s2-header').style.opacity = hIn.toFixed(4);
    $('s2-header').style.transform = `translateY(${lerp(24, 0, hIn).toFixed(2)}px)`;

    const cardStarts = [35.4, 38.6, 42.0];
    const ids = ['sdg-card-1', 'sdg-card-2', 'sdg-card-3'];
    const glowColors = ['rgba(221,166,58,0.65)', 'rgba(162,25,66,0.75)', 'rgba(191,139,46,0.65)'];
    ids.forEach((cid, i) => {
      const el = $(cid);
      const p = easeOutCubic(range(t, cardStarts[i], cardStarts[i] + 0.9));
      const isFocused = (i === 0 && t >= 38 && t < 44) || (i === 1 && t >= 44 && t < 49) || (i === 2 && t >= 49);
      el.style.opacity = p.toFixed(4);
      el.style.transform = `translateY(${lerp(45, isFocused ? -10 : 0, p).toFixed(2)}px) scale(${isFocused ? '1.025' : '1'})`;
      el.style.borderColor = isFocused ? glowColors[i] : 'rgba(255,255,255,0.14)';
    });
  }

  // ==================== SCENE 3 (55 - 85s) ====================
  if (setSceneOpacity('scene3', t, 55, 85, 0.7) > 0) {
    kenBurns($('s3-bg'), range(t, 55, 85), 1.05, 1.14, 0, 18, 0, -10);

    // Part 3A: Logo Reveal (55.0 - 64.2s)
    const logoWrap = $('s3-logo-reveal');
    const logoFadeOut = 1 - easeInOutCubic(range(t, 63.0, 64.2));
    const emIn = easeOutCubic(range(t, 55.2, 56.5));
    const wmIn = easeOutCubic(range(t, 56.0, 57.2));
    const divIn = easeOutCubic(range(t, 56.8, 57.8));
    const tagIn = easeOutCubic(range(t, 57.4, 58.6));

    logoWrap.style.opacity = logoFadeOut.toFixed(4);
    $('s3-emblem').style.opacity = emIn.toFixed(4);
    $('s3-emblem').style.transform = `scale(${lerp(0.65, 1, emIn).toFixed(4)})`;
    $('s3-wordmark').style.opacity = wmIn.toFixed(4);
    $('s3-wordmark').style.transform = `translateY(${lerp(28, 0, wmIn).toFixed(2)}px)`;
    $('s3-divider').style.transform = `scaleX(${divIn.toFixed(4)})`;
    $('s3-tagline').style.opacity = tagIn.toFixed(4);
    $('s3-tagline').style.transform = `translateY(${lerp(20, 0, tagIn).toFixed(2)}px)`;
    const teamPill = $('s3-team-pill');
    if (teamPill) {
      const tpIn = easeOutCubic(range(t, 58.2, 59.4));
      teamPill.style.opacity = tpIn.toFixed(4);
      teamPill.style.transform = `translateY(${lerp(18, 0, tpIn).toFixed(2)}px)`;
    }

    // Part 3B: Smartphone + Interactive Virtual Farm Dashboard (63.8 - 85.0s)
    const prod = $('s3-product-stage');
    const pIn = easeOutCubic(range(t, 63.8, 65.2));
    prod.style.opacity = pIn.toFixed(4);
    $('s3-phone').style.transform = `translateX(${lerp(-60, 0, pIn).toFixed(2)}px) translateY(${(Math.sin(t * 1.4) * 5).toFixed(2)}px)`;
    $('s3-dashboard').style.transform = `translateX(${lerp(60, 0, pIn).toFixed(2)}px)`;

    // Cycle highlighted crop chip every ~3.5s on smartphone
    const activeChip = Math.floor(clamp((t - 65) / 3.8, 0, 3.99));
    for (let c = 0; c < 4; c++) {
      const ch = $(`crop-chip-${c}`);
      const isOn = c === activeChip && t >= 65;
      ch.style.borderColor = isOn ? '#16a34a' : '#e7e5e4';
      ch.style.background = isOn ? '#f0fdf4' : '#ffffff';
      ch.style.transform = isOn ? 'scale(1.04)' : 'scale(1)';
    }

    // Subtle growth progress sweep on dashboard
    const barPct = lerp(38, 84, easeInOutCubic(range(t, 65, 83)));
    $('s3-prog-bar').style.width = `${barPct.toFixed(1)}%`;
  }

  // ==================== SCENE 4 (85 - 125s) ====================
  if (setSceneOpacity('scene4', t, 85, 125, 0.7) > 0) {
    let stepIdx = 0;
    for (let i = 0; i < S4_STEPS.length; i++) {
      if (t >= S4_STEPS[i].t0 && t < S4_STEPS[i].t1) { stepIdx = i; break; }
      if (t >= S4_STEPS[S4_STEPS.length - 1].t0) stepIdx = S4_STEPS.length - 1;
    }
    const st = S4_STEPS[stepIdx];
    const stepLocal = range(t, st.t0, st.t1);

    // Update top 7-step bar
    for (let i = 0; i < 7; i++) {
      const pill = $(`sp-${i + 1}`);
      pill.className = 'step-pill' + (i < stepIdx ? ' done' : i === stepIdx ? ' active' : '');
    }

    // Left virtual panel content
    $('s4-v-badge').textContent = st.vBadge;
    $('s4-v-title').textContent = st.vTitle;
    $('s4-v-desc').textContent = st.vDesc;
    $('s4-v-stage-tag').textContent = st.vStage;

    const prevPct = stepIdx > 0 ? S4_STEPS[stepIdx - 1].pct : 8;
    const curPct = Math.round(lerp(prevPct, st.pct, easeOutCubic(clamp(stepLocal * 2.2))));
    $('s4-v-pct').textContent = `${curPct}%`;
    $('s4-v-bar').style.width = `${curPct}%`;

    // Smooth plant growth scale & fruit ripening
    const prevScale = stepIdx > 0 ? S4_STEPS[stepIdx - 1].plantScale : 0;
    const pScale = lerp(prevScale, st.plantScale, easeOutCubic(clamp(stepLocal * 2.0)));
    const prevFruit = stepIdx > 0 ? S4_STEPS[stepIdx - 1].fruitOpacity : 0;
    const fOp = lerp(prevFruit, st.fruitOpacity, easeOutCubic(clamp(stepLocal * 2.0)));

    document.querySelectorAll('#s4-plants-group .v-plant').forEach((g) => {
      const baseTx = g.getAttribute('transform').replace(/\s*scale\([^)]*\)/, '');
      g.setAttribute('transform', `${baseTx} scale(${pScale.toFixed(3)})`);
      g.style.opacity = pScale > 0.02 ? '1' : '0';
    });
    document.querySelectorAll('#s4-plants-group .v-fruit').forEach((f) => {
      f.style.opacity = fOp.toFixed(3);
    });

    // Harvest Toast on Step 7
    const toastOp = stepIdx === 6 ? easeOutCubic(range(t, 120.2, 121.2)) : 0;
    $('s4-harvest-toast').style.opacity = toastOp.toFixed(4);
    $('s4-harvest-toast').style.transform = `translateY(${lerp(-24, 0, toastOp).toFixed(2)}px)`;

    // Center orb pulse
    const orbScale = 1 + 0.08 * Math.sin(t * 4.5);
    $('s4-sync-orb').style.transform = `scale(${orbScale.toFixed(3)})`;

    // Right real-world panel images & captions
    $('s4-r-badge').textContent = st.rBadge;
    $('s4-r-title').textContent = st.rTitle;
    $('s4-r-desc').textContent = st.rDesc;
    for (let k = 1; k <= 4; k++) {
      const im = $(`s4-r-img-${k}`);
      const isCur = st.rImg === k;
      im.style.opacity = isCur ? '1' : '0';
      if (isCur) kenBurns(im, stepLocal, 1.02, 1.09, 0, -14, 0, -6);
    }
    const proofEl = $('s4-proof-badge');
    const proofOp = st.proof ? easeOutCubic(clamp(stepLocal * 3.0)) : 0;
    proofEl.style.opacity = proofOp.toFixed(4);
  }

  // ==================== SCENE 5 (125 - 153.6s) ====================
  if (setSceneOpacity('scene5', t, 125, 153.6, 0.75) > 0) {
    // Part 5A: 125 - 139s (Harvest & 3 Options)
    const partA = $('s5-part-a');
    const partB = $('s5-part-b');
    const switchP = easeInOutCubic(range(t, 138.4, 139.6));
    partA.style.opacity = (1 - switchP).toFixed(4);
    partB.style.opacity = switchP.toFixed(4);

    if (switchP < 1) {
      kenBurns($('s5-img-1'), range(t, 125, 134), 1.02, 1.11, 0, -20, 0, -8);
      kenBurns($('s5-img-2'), range(t, 131, 140), 1.10, 1.02, -16, 12, 0, -8);
      $('s5-img-2').style.opacity = easeInOutCubic(range(t, 131.5, 133.0)).toFixed(4);

      const optStarts = [126.2, 129.6, 133.0];
      optStarts.forEach((st0, idx) => {
        const el = $(`opt-card-${idx + 1}`);
        const p = easeOutCubic(range(t, st0, st0 + 0.85));
        el.style.opacity = p.toFixed(4);
        el.style.transform = `translateY(${lerp(36, 0, p).toFixed(2)}px)`;
      });
    }

    // Part 5B: 139 - 153.6s (Business Model & 5 Revenue Streams)
    if (switchP > 0) {
      for (let r = 0; r < 5; r++) {
        const el = $(`rev-${r + 1}`);
        const rStart = 139.6 + r * 0.9;
        const p = easeOutCubic(range(t, rStart, rStart + 0.8));
        el.style.opacity = p.toFixed(4);
        el.style.transform = `translateY(${lerp(30, 0, p).toFixed(2)}px)`;
      }
    }
  }

  // ==================== SCENE 6 (153.6 - 180s) ====================
  if (setSceneOpacity('scene6', t, 153.6, 180, 0.8) > 0) {
    const montage = $('s6-montage');
    const endScr = $('s6-endscreen');
    const endP = easeInOutCubic(range(t, 167.8, 169.2));
    montage.style.opacity = (1 - endP).toFixed(4);
    endScr.style.opacity = endP.toFixed(4);

    if (endP < 1) {
      kenBurns($('s6-img-1'), range(t, 153.6, 158.0), 1.02, 1.10, 0, -14, 0, -8);
      kenBurns($('s6-img-2'), range(t, 157.2, 161.8), 1.08, 1.02, -12, 10, 0, -6);
      kenBurns($('s6-img-3'), range(t, 161.0, 165.4), 1.02, 1.10, 10, -12, 0, -6);
      kenBurns($('s6-img-4'), range(t, 164.4, 169.5), 1.02, 1.10, 0, 0, 8, -10);

      $('s6-img-2').style.opacity = easeInOutCubic(range(t, 157.2, 158.2)).toFixed(4);
      $('s6-img-3').style.opacity = easeInOutCubic(range(t, 161.0, 162.0)).toFixed(4);
      $('s6-img-4').style.opacity = easeInOutCubic(range(t, 164.4, 165.4)).toFixed(4);

      const vp = easeOutCubic(range(t, 154.2, 155.2));
      $('s6-vision-pill').style.opacity = vp.toFixed(4);
      $('s6-vision-pill').style.transform = `translateY(${lerp(24, 0, vp).toFixed(2)}px)`;
    }

    if (endP > 0) {
      const ls = lerp(0.94, 1.0, easeOutCubic(range(t, 168.0, 170.5)));
      $('s6-logo-box').style.transform = `scale(${ls.toFixed(4)})`;

      const tp = easeOutCubic(range(t, 168.8, 170.2));
      const teamPanel = $('s6-team-panel');
      if (teamPanel) {
        teamPanel.style.opacity = tp.toFixed(4);
        teamPanel.style.transform = `translateY(${lerp(28, 0, tp).toFixed(2)}px)`;
      }
      for (let m = 1; m <= 4; m++) {
        const mc = $(`tm-${m}`);
        if (mc) {
          const mp = easeOutCubic(range(t, 169.4 + (m - 1) * 0.35, 170.2 + (m - 1) * 0.35));
          mc.style.opacity = mp.toFixed(4);
          mc.style.transform = `translateY(${lerp(20, 0, mp).toFixed(2)}px)`;
        }
      }
    }
  }

  // ==================== SUBTITLES ====================
  const subBox = $('subtitle-box');
  let activeSub = null;
  for (let i = 0; i < window.__SUBTITLES.length; i++) {
    const s = window.__SUBTITLES[i];
    if (t >= s.start && t <= s.end) { activeSub = s; break; }
  }
  if (activeSub && t < 178.8) {
    subBox.textContent = activeSub.text;
    const sIn = easeOutCubic(range(t, activeSub.start, activeSub.start + 0.16));
    const sOut = 1 - easeOutCubic(range(t, activeSub.end - 0.14, activeSub.end));
    subBox.style.opacity = Math.min(sIn, sOut).toFixed(4);
  } else {
    subBox.style.opacity = '0';
  }

  // ==================== CINEMATIC FADE-IN & FADE-OUT ====================
  const curtain = $('black-curtain');
  let cOp = 0;
  if (t < 0.85) cOp = 1 - easeInOutCubic(t / 0.85);
  else if (t > 178.8) cOp = easeInOutCubic((t - 178.8) / 1.15);
  curtain.style.opacity = clamp(cOp).toFixed(4);
};
