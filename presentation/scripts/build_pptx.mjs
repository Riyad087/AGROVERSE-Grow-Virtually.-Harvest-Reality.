import PptxGenJS from 'pptxgenjs';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = 'd:\\AGROVERSE\\presentation';
const P_ASSETS = path.join(OUT_DIR, 'assets');
const V_ASSETS = 'd:\\AGROVERSE\\pitch-video\\assets\\images';
const OUT_PPTX = path.join(OUT_DIR, 'AgroVerse_Presentation_Team_Charkol.pptx');

// Consistent AgroVerse Brand Palette
const C = {
  forestDark: '0B331B',
  forestMid: '14532D',
  forest: '15803D',
  emerald: '16A34A',
  emeraldLight: 'DCFCE7',
  mintText: 'BBF7D0',
  gold: 'FACC15',
  goldDark: 'B45309',
  goldSoft: 'FEF9C3',
  ivory: 'F6F5EF',
  white: 'FFFFFF',
  ink: '1C1917',
  muted: '57534E',
  border: 'E7E5E4',
  darkCard: '103D22',
  darkBorder: '235F3A',
  sdg2: 'DDA63A',
  sdg8: 'A21942',
  sdg12: 'BF8B2E',
  sky: '0284C7',
};

const FONT_HEAD = 'Segoe UI';
const FONT_BODY = 'Segoe UI';

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pptx.author = 'Team Charkol — Daffodil International University';
pptx.company = 'AgroVerse (Team Charkol)';
pptx.subject = 'AgroVerse — Grow Virtually. Harvest Reality.';
pptx.title = 'AgroVerse Startup Pitch Presentation';

const img = (dir, name) => {
  const p = path.join(dir, name);
  if (!fs.existsSync(p)) throw new Error(`Missing image: ${p}`);
  return p;
};

// Shared slide header & footer helper
function addChrome(slide, { dark = false, section = '', title = '', subtitle = '', num = 1 }) {
  slide.background = { color: dark ? C.forestDark : C.ivory };

  // Subtle top accent bar
  slide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 0, w: 13.333, h: 0.08,
    fill: { color: dark ? C.gold : C.emerald },
    line: { type: 'none' },
  });

  // Section pill
  if (section) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65, y: 0.34, w: 4.4, h: 0.34, rectRadius: 0.17,
      fill: { color: dark ? '15492A' : C.emeraldLight },
      line: { color: dark ? C.gold : '86EFAC', width: 0.75 },
    });
    slide.addText(section.toUpperCase(), {
      x: 0.75, y: 0.34, w: 4.2, h: 0.34,
      fontFace: FONT_HEAD, fontSize: 10, bold: true, charSpacing: 1.5,
      color: dark ? C.gold : C.forestMid, valign: 'middle',
    });
  }

  // Slide Title
  if (title) {
    slide.addText(title, {
      x: 0.65, y: 0.76, w: 12.0, h: 0.56,
      fontFace: FONT_HEAD, fontSize: 28, bold: true,
      color: dark ? C.white : C.forestDark,
    });
  }
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.65, y: 1.30, w: 11.8, h: 0.34,
      fontFace: FONT_BODY, fontSize: 12.5,
      color: dark ? C.mintText : C.muted,
    });
  }

  // Footer
  slide.addShape(pptx.ShapeType.line, {
    x: 0.65, y: 7.02, w: 12.03, h: 0,
    line: { color: dark ? '1F5133' : C.border, width: 0.75 },
  });
  slide.addText('AGROVERSE  ·  Grow Virtually. Harvest Reality.  |  Team Charkol · DIU Software Engineering', {
    x: 0.65, y: 7.08, w: 9.8, h: 0.3,
    fontFace: FONT_BODY, fontSize: 9.5,
    color: dark ? '86EFAC' : '78716C',
  });
  slide.addText(`${String(num).padStart(2, '0')} / 12`, {
    x: 11.4, y: 7.08, w: 1.28, h: 0.3, align: 'right',
    fontFace: FONT_HEAD, fontSize: 10, bold: true,
    color: dark ? C.gold : C.forest,
  });
}

// =========================================================================
// SLIDE 1 — COVER SLIDE
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.forestDark };
  s.addImage({ path: img(V_ASSETS, 's1_farmers_field.jpg'), x: 0, y: 0, w: 13.333, h: 7.5, sizing: { type: 'cover', w: 13.333, h: 7.5 } });
  // Deep forest gradient-like translucent overlay
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: '061E10', transparency: 24 }, line: { type: 'none' } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 7.8, h: 7.5, fill: { color: '061B0E', transparency: 14 }, line: { type: 'none' } });

  // Top gold accent strip
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.1, fill: { color: C.gold }, line: { type: 'none' } });

  // Emblem Box
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.8, y: 0.85, w: 0.9, h: 0.9, rectRadius: 0.2,
    fill: { color: C.emerald }, line: { color: C.gold, width: 2 },
  });
  s.addText('AV', {
    x: 0.8, y: 0.85, w: 0.9, h: 0.9, align: 'center', valign: 'middle',
    fontFace: FONT_HEAD, fontSize: 24, bold: true, color: C.white,
  });

  s.addText('AGRITECH INNOVATION PLATFORM', {
    x: 1.9, y: 0.95, w: 5.4, h: 0.32,
    fontFace: FONT_HEAD, fontSize: 11.5, bold: true, charSpacing: 2.5, color: C.gold,
  });
  s.addText('Bangladesh-Focused · Scalable Globally', {
    x: 1.9, y: 1.28, w: 5.4, h: 0.32,
    fontFace: FONT_BODY, fontSize: 12, color: C.mintText,
  });

  // Main Title
  s.addText('AGROVERSE', {
    x: 0.8, y: 2.15, w: 7.2, h: 1.1,
    fontFace: FONT_HEAD, fontSize: 58, bold: true, charSpacing: 4, color: C.white,
  });
  s.addShape(pptx.ShapeType.rect, { x: 0.8, y: 3.28, w: 2.8, h: 0.07, fill: { color: C.gold }, line: { type: 'none' } });
  s.addText('Grow Virtually. Harvest Reality.', {
    x: 0.8, y: 3.48, w: 7.0, h: 0.6,
    fontFace: FONT_HEAD, fontSize: 26, bold: true, color: C.gold,
  });
  s.addText('A Real-World Farming Platform with Virtual Farming Game Mechanics — connecting urban consumers directly with physical agricultural plots and verified farmers.', {
    x: 0.8, y: 4.18, w: 6.7, h: 1.05,
    fontFace: FONT_BODY, fontSize: 14, color: 'E2F3E8', lineSpacingMultiple: 1.3,
  });

  // Team Charkol Cover Card (Bottom Left)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.8, y: 5.55, w: 7.6, h: 1.35, rectRadius: 0.16,
    fill: { color: '0D331D', transparency: 10 },
    line: { color: C.gold, width: 1.2 },
  });
  s.addText('PRESENTED BY TEAM CHARKOL', {
    x: 1.05, y: 5.70, w: 4.0, h: 0.28,
    fontFace: FONT_HEAD, fontSize: 11, bold: true, charSpacing: 1.8, color: C.gold,
  });
  s.addText('Daffodil International University  ·  Department of Software Engineering', {
    x: 1.05, y: 5.98, w: 7.1, h: 0.30,
    fontFace: FONT_BODY, fontSize: 12.5, bold: true, color: C.white,
  });
  s.addText('Saiful Islam Riyad (Team Leader)  ·  Rajin Al Maruf Bin Asad Anada  ·  Akash Chandra Ray  ·  Bodiul Alam Badhon', {
    x: 1.05, y: 6.32, w: 7.1, h: 0.45,
    fontFace: FONT_BODY, fontSize: 10.5, color: C.mintText,
  });

  // Right Live Platform Preview Card
  s.addShape(pptx.ShapeType.roundRect, {
    x: 8.75, y: 1.35, w: 4.0, h: 5.55, rectRadius: 0.2,
    fill: { color: '0D331D', transparency: 14 },
    line: { color: '4ADE80', width: 1.2 },
  });
  s.addText('WORKING PROTOTYPE LIVE', {
    x: 8.95, y: 1.55, w: 3.6, h: 0.28, align: 'center',
    fontFace: FONT_HEAD, fontSize: 10.5, bold: true, charSpacing: 1.4, color: C.gold,
  });
  s.addImage({ path: img(P_ASSETS, 'vf_daylight.jpg'), x: 8.95, y: 1.95, w: 3.6, h: 2.38, sizing: { type: 'cover', w: 3.6, h: 2.38 } });
  s.addText('agroverse.iamriyad.xyz', {
    x: 8.95, y: 4.46, w: 3.6, h: 0.36, align: 'center',
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: C.white,
  });
  s.addText('• Real physical plot reservations\n• 2.5D Phaser isometric farm sync\n• Farmer evidence & admin verification\n• Delivery, buyback & marketplace', {
    x: 9.05, y: 4.90, w: 3.4, h: 1.8,
    fontFace: FONT_BODY, fontSize: 11.5, color: C.mintText, lineSpacingMultiple: 1.35,
  });

  s.addNotes('Welcome judges and guests. We are Team Charkol from the Department of Software Engineering at Daffodil International University. Today we present AgroVerse — Grow Virtually, Harvest Reality — an AgriTech platform bridging virtual farming engagement with real-world agricultural operations in Bangladesh.');
}

// =========================================================================
// SLIDE 2 — THE PROBLEM
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: false,
    section: '01 · The Problem',
    title: 'Traditional Agriculture & Urban Disconnection',
    subtitle: 'Both farmers in rural Bangladesh and consumers in growing cities face systemic structural gaps.',
    num: 2,
  });

  // Left Documentary Images
  s.addImage({ path: img(V_ASSETS, 's1_dhaka_bazaar.jpg'), x: 0.65, y: 1.82, w: 5.05, h: 2.48, sizing: { type: 'cover', w: 5.05, h: 2.48 } });
  s.addShape(pptx.ShapeType.rect, { x: 0.65, y: 3.92, w: 5.05, h: 0.38, fill: { color: '0B331B', transparency: 20 }, line: { type: 'none' } });
  s.addText('Traditional Urban Markets & Multi-Layer Intermediaries', {
    x: 0.78, y: 3.94, w: 4.8, h: 0.34, fontFace: FONT_BODY, fontSize: 10.5, bold: true, color: C.gold, valign: 'middle',
  });

  s.addImage({ path: img(V_ASSETS, 's1_urban_youth.jpg'), x: 0.65, y: 4.45, w: 5.05, h: 2.38, sizing: { type: 'cover', w: 5.05, h: 2.38 } });
  s.addShape(pptx.ShapeType.rect, { x: 0.65, y: 6.45, w: 5.05, h: 0.38, fill: { color: '0B331B', transparency: 20 }, line: { type: 'none' } });
  s.addText('Urban Citizens Disconnected from Food Production', {
    x: 0.78, y: 6.47, w: 4.8, h: 0.34, fontFace: FONT_BODY, fontSize: 10.5, bold: true, color: C.gold, valign: 'middle',
  });

  // Right 4 Problem Cards (2x2)
  const problems = [
    {
      tag: '01 · FARMER PAIN',
      title: 'Agricultural Challenges',
      body: 'Small-scale farmers face rising input costs, unpredictable seasonal expenses, and limited access to structured pre-financed cultivation.',
    },
    {
      tag: '02 · PRICE VOLATILITY',
      title: 'Market Uncertainty',
      body: 'Multiple intermediaries between farm and retail create price fluctuations, reducing farmer income while raising consumer prices.',
    },
    {
      tag: '03 · URBAN GAP',
      title: 'Limited Consumer Participation',
      body: 'Millions living in cities want safe, traceable produce but cannot own land or manage a physical farm themselves.',
    },
    {
      tag: '04 · TRANSPARENCY GAP',
      title: 'Farmer–Consumer Disconnect',
      body: 'Buyers rarely know where or how their food was grown, and farmers lack direct relationships with end consumers.',
    },
  ];
  problems.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 6.0 + col * 3.42;
    const y = 1.82 + row * 1.98;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 3.26, h: 1.82, rectRadius: 0.14,
      fill: { color: C.white }, line: { color: C.border, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, { x, y: y + 0.18, w: 0.08, h: 1.46, fill: { color: C.gold }, line: { type: 'none' } });
    s.addText(p.tag, { x: x + 0.22, y: y + 0.14, w: 2.9, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: C.goldDark });
    s.addText(p.title, { x: x + 0.22, y: y + 0.38, w: 2.9, h: 0.36, fontFace: FONT_HEAD, fontSize: 14, bold: true, color: C.forestDark });
    s.addText(p.body, { x: x + 0.22, y: y + 0.78, w: 2.9, h: 0.94, fontFace: FONT_BODY, fontSize: 10.8, color: C.muted, lineSpacingMultiple: 1.2 });
  });

  // Bottom Supply Chain Callout Strip (Right)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.0, y: 5.86, w: 6.68, h: 0.96, rectRadius: 0.14,
    fill: { color: C.forestDark }, line: { type: 'none' },
  });
  s.addText('CURRENT FRAGMENTED SUPPLY CHAIN', {
    x: 6.22, y: 5.96, w: 6.2, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, charSpacing: 1.4, color: C.gold,
  });
  s.addText('Farmer   →   Collector   →   Wholesale Mandi   →   Distributor   →   Urban Consumer', {
    x: 6.22, y: 6.24, w: 6.25, h: 0.44, fontFace: FONT_HEAD, fontSize: 12.2, bold: true, color: C.white, valign: 'middle',
  });

  s.addNotes('Agriculture is the backbone of Bangladesh, yet small-scale farmers struggle with cultivation costs and uncertain market prices caused by multi-layer intermediaries. Meanwhile, urban citizens have almost no way to participate in agriculture or see how their food is produced. This raises our core question: what if anyone could take part in real farming without owning an entire farm?');
}

// =========================================================================
// SLIDE 3 — UNITED NATIONS SUSTAINABLE DEVELOPMENT GOALS
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: true,
    section: '02 · Global Alignment',
    title: 'Aligned With United Nations Sustainable Development Goals',
    subtitle: 'AgroVerse is designed to support inclusive agriculture, farmer empowerment, and responsible food systems.',
    num: 3,
  });

  const sdgs = [
    {
      num: '02',
      color: C.sdg2,
      title: 'Zero Hunger',
      targets: 'Targets 2.3 & 2.4',
      desc: 'Supports inclusive, resilient, and higher-productivity agriculture by enabling structured small-scale plot cultivation and direct farm management.',
      bullets: [
        'Productive utilization of mapped farmland',
        'Structured stage-by-stage agronomy practices',
        'Improved food traceability from plot to plate',
      ],
    },
    {
      num: '08',
      color: C.sdg8,
      title: 'Decent Work &\nEconomic Growth',
      targets: 'Target 8.3',
      desc: 'Promotes dignified economic opportunities for local field farmers, farm managers, and emerging agricultural entrepreneurs.',
      bullets: [
        'Consistent operational roles for local farmers',
        'Reduced vulnerability to volatile middlemen',
        'Digital AgriTech skill & livelihood enablement',
      ],
    },
    {
      num: '12',
      color: C.sdg12,
      title: 'Responsible Consumption\n& Production',
      targets: 'Target 12.2',
      desc: 'Encourages sustainable resource use, transparent agricultural inputs, and demand-linked crop cultivation.',
      bullets: [
        'Logged watering, fertilizer & crop care activities',
        'Direct farm-to-door & marketplace distribution',
        'Lower supply-chain waste through planned harvests',
      ],
    },
  ];

  sdgs.forEach((g, i) => {
    const x = 0.65 + i * 4.12;
    const y = 1.92;
    const w = 3.80;
    const h = 4.82;

    // Card background
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w, h, rectRadius: 0.18,
      fill: { color: C.darkCard },
      line: { color: g.color, width: 1.8 },
    });
    // Official SDG Colored Top Banner
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w, h: 1.25, rectRadius: 0.16,
      fill: { color: g.color }, line: { type: 'none' },
    });
    s.addShape(pptx.ShapeType.rect, {
      x, y: y + 1.0, w, h: 0.25,
      fill: { color: g.color }, line: { type: 'none' },
    });
    s.addText(`UN SDG`, {
      x: x + 0.25, y: y + 0.16, w: 1.5, h: 0.24,
      fontFace: FONT_HEAD, fontSize: 10, bold: true, charSpacing: 1.4, color: C.white,
    });
    s.addText(g.num, {
      x: x + 0.25, y: y + 0.38, w: 1.5, h: 0.72,
      fontFace: FONT_HEAD, fontSize: 40, bold: true, color: C.white,
    });
    s.addText(g.targets, {
      x: x + 1.7, y: y + 0.44, w: 1.85, h: 0.36, align: 'right',
      fontFace: FONT_HEAD, fontSize: 11.5, bold: true, color: C.white,
    });

    // Body
    s.addText(g.title, {
      x: x + 0.26, y: y + 1.42, w: w - 0.52, h: 0.68,
      fontFace: FONT_HEAD, fontSize: 18, bold: true, color: C.white, valign: 'top',
    });
    s.addText(g.desc, {
      x: x + 0.26, y: y + 2.16, w: w - 0.52, h: 1.05,
      fontFace: FONT_BODY, fontSize: 11.2, color: C.mintText, lineSpacingMultiple: 1.22,
    });
    s.addText(g.bullets.map((b) => `✓  ${b}`).join('\n'), {
      x: x + 0.26, y: y + 3.30, w: w - 0.52, h: 1.35,
      fontFace: FONT_BODY, fontSize: 10.8, color: 'E2F3E8', lineSpacingMultiple: 1.35,
    });
  });

  s.addNotes('AgroVerse aligns directly with three United Nations Sustainable Development Goals: SDG 2 Zero Hunger (Targets 2.3 and 2.4), SDG 8 Decent Work and Economic Growth (Target 8.3), and SDG 12 Responsible Consumption and Production (Target 12.2).');
}

// =========================================================================
// SLIDE 4 — INTRODUCING AGROVERSE (OUR SOLUTION)
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: false,
    section: '03 · Our Solution',
    title: 'Introducing AgroVerse — Grow Virtually. Harvest Reality.',
    subtitle: 'Connecting interactive virtual farming directly with verified real-world agricultural production.',
    num: 4,
  });

  // Left 3 Value Pillars
  const pillars = [
    {
      num: '01',
      title: 'Accessible Real Farming',
      body: 'Anyone can reserve a demarcated portion of a real managed farm (starting from 100 sq ft) without owning agricultural land.',
    },
    {
      num: '02',
      title: 'Engaging Interactive Experience',
      body: 'Customers choose crops like Tomatoes, Potatoes, Cucumbers, and Chili and track them inside a living 2D isometric virtual farm.',
    },
    {
      num: '03',
      title: 'Verified Real-World Transparency',
      body: 'Every virtual crop stage is synchronized strictly with real farmer field operations backed by photo/video proof and admin verification.',
    },
  ];
  pillars.forEach((p, idx) => {
    const y = 1.85 + idx * 1.32;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65, y, w: 5.55, h: 1.18, rectRadius: 0.14,
      fill: { color: C.white }, line: { color: C.border, width: 1 },
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.82, y: y + 0.22, w: 0.62, h: 0.62, rectRadius: 0.12,
      fill: { color: C.forestMid }, line: { type: 'none' },
    });
    s.addText(p.num, {
      x: 0.82, y: y + 0.22, w: 0.62, h: 0.62, align: 'center', valign: 'middle',
      fontFace: FONT_HEAD, fontSize: 16, bold: true, color: C.gold,
    });
    s.addText(p.title, {
      x: 1.60, y: y + 0.14, w: 4.45, h: 0.34,
      fontFace: FONT_HEAD, fontSize: 14.5, bold: true, color: C.forestDark,
    });
    s.addText(p.body, {
      x: 1.60, y: y + 0.48, w: 4.45, h: 0.64,
      fontFace: FONT_BODY, fontSize: 10.8, color: C.muted, lineSpacingMultiple: 1.2,
    });
  });

  // Core Integrity Guarantee Box
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 5.84, w: 5.55, h: 0.98, rectRadius: 0.14,
    fill: { color: C.emeraldLight }, line: { color: C.emerald, width: 1.2 },
  });
  s.addText('CORE INTEGRITY PRINCIPLE', {
    x: 0.85, y: 5.94, w: 5.15, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, charSpacing: 1.3, color: C.forestMid,
  });
  s.addText('Zero Artificial Acceleration — customers cannot click buttons to fake crop growth. Virtual states mirror verified real-world agriculture.', {
    x: 0.85, y: 6.20, w: 5.15, h: 0.52, fontFace: FONT_BODY, fontSize: 10.8, color: C.forestDark,
  });

  // Right Live Platform Screenshot Frame
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.45, y: 1.85, w: 6.23, h: 4.97, rectRadius: 0.18,
    fill: { color: C.forestDark }, line: { color: C.forest, width: 1.5 },
  });
  s.addText('●  ●  ●     AGROVERSE LIVE WEB PLATFORM  (agroverse.iamriyad.xyz)', {
    x: 6.65, y: 1.96, w: 5.85, h: 0.30,
    fontFace: FONT_HEAD, fontSize: 10, bold: true, color: C.mintText,
  });
  s.addImage({
    path: img(P_ASSETS, 'live_landing.jpg'),
    x: 6.62, y: 2.34, w: 5.89, h: 3.70,
    sizing: { type: 'cover', w: 5.89, h: 3.70 },
  });
  s.addText('Responsive web platform built for customers, field farmers, and farm administrators.', {
    x: 6.65, y: 6.18, w: 5.85, h: 0.48, align: 'center', valign: 'middle',
    fontFace: FONT_BODY, fontSize: 11, color: C.gold,
  });

  s.addNotes('AgroVerse makes farming accessible, engaging, and transparent. Customers reserve a real portion of land, select crops, and follow their cycle through an interactive platform. Crucially, unlike ordinary games, AgroVerse never allows artificial crop acceleration — every virtual update is strictly backed by real verified field work.');
}

// =========================================================================
// SLIDE 5 — HOW IT WORKS (7-STEP VIRTUAL-TO-REAL JOURNEY)
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: true,
    section: '04 · How It Works',
    title: '7-Step End-to-End Customer & Field Operations Flow',
    subtitle: 'Every digital action in the AgroVerse app links directly to documented real-world farm operations.',
    num: 5,
  });

  const steps = [
    { n: '01', track: 'VIRTUAL APP', title: 'Select Farm Plot', desc: 'Customer explores available farms in Bangladesh and reserves an open physical plot.' },
    { n: '02', track: 'VIRTUAL APP', title: 'Choose Crops & Start', desc: 'Customer picks crops (Tomato, Potato, Cucumber, Chili, etc.) to launch a farming cycle.' },
    { n: '03', track: 'DISPATCH', title: 'Farmer Receives Tasks', desc: 'Platform automatically generates stage-wise daily tasks for the assigned local farmer.' },
    { n: '04', track: 'PHYSICAL FARM', title: 'Real Field Cultivation', desc: 'Farmer prepares soil, plants seeds, waters crops, applies nutrients, and tends plants.' },
    { n: '05', track: 'EVIDENCE', title: 'Upload Real Proof', desc: 'Farmer documents every key milestone with field photos, videos, and activity logs.' },
    { n: '06', track: 'VERIFIED SYNC', title: 'Virtual Farm Updates', desc: 'After admin verification, the customer’s 2D virtual farm advances to match real growth.' },
    { n: '07', track: 'HARVEST', title: 'Harvest Notification', desc: 'When crops mature, the customer receives a harvest alert to deliver, sell back, or list.' },
  ];

  // Top row: Steps 1-4
  steps.slice(0, 4).forEach((st, idx) => {
    const x = 0.65 + idx * 3.06;
    const y = 1.90;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 2.86, h: 2.22, rectRadius: 0.16,
      fill: { color: C.darkCard }, line: { color: C.darkBorder, width: 1.2 },
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.18, y: y + 0.18, w: 0.52, h: 0.42, rectRadius: 0.1,
      fill: { color: C.emerald }, line: { type: 'none' },
    });
    s.addText(st.n, { x: x + 0.18, y: y + 0.18, w: 0.52, h: 0.42, align: 'center', valign: 'middle', fontFace: FONT_HEAD, fontSize: 13, bold: true, color: C.white });
    s.addText(st.track, { x: x + 0.80, y: y + 0.24, w: 1.9, h: 0.28, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, charSpacing: 1.0, color: C.gold });
    s.addText(st.title, { x: x + 0.18, y: y + 0.72, w: 2.5, h: 0.36, fontFace: FONT_HEAD, fontSize: 15, bold: true, color: C.white });
    s.addText(st.desc, { x: x + 0.18, y: y + 1.12, w: 2.5, h: 0.96, fontFace: FONT_BODY, fontSize: 10.8, color: C.mintText, lineSpacingMultiple: 1.22 });
  });

  // Bottom row: Steps 5-7 + Verified Sync Bridge Callout
  steps.slice(4, 7).forEach((st, idx) => {
    const x = 0.65 + idx * 3.06;
    const y = 4.38;
    const isFinal = idx === 2;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 2.86, h: 2.28, rectRadius: 0.16,
      fill: { color: isFinal ? '174B2C' : C.darkCard },
      line: { color: isFinal ? C.gold : C.darkBorder, width: isFinal ? 1.8 : 1.2 },
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.18, y: y + 0.18, w: 0.52, h: 0.42, rectRadius: 0.1,
      fill: { color: isFinal ? C.gold : C.emerald }, line: { type: 'none' },
    });
    s.addText(st.n, { x: x + 0.18, y: y + 0.18, w: 0.52, h: 0.42, align: 'center', valign: 'middle', fontFace: FONT_HEAD, fontSize: 13, bold: true, color: isFinal ? C.forestDark : C.white });
    s.addText(st.track, { x: x + 0.80, y: y + 0.24, w: 1.9, h: 0.28, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, charSpacing: 1.0, color: C.gold });
    s.addText(st.title, { x: x + 0.18, y: y + 0.72, w: 2.5, h: 0.36, fontFace: FONT_HEAD, fontSize: 15, bold: true, color: C.white });
    s.addText(st.desc, { x: x + 0.18, y: y + 1.12, w: 2.5, h: 1.0, fontFace: FONT_BODY, fontSize: 10.8, color: C.mintText, lineSpacingMultiple: 1.22 });
  });

  // 4th card bottom-right: Documentary Field Image + Verification Stamp
  s.addShape(pptx.ShapeType.roundRect, {
    x: 9.83, y: 4.38, w: 2.85, h: 2.28, rectRadius: 0.16,
    fill: { color: C.darkCard }, line: { color: C.emerald, width: 1.4 },
  });
  s.addImage({ path: img(V_ASSETS, 's4_soil_prep.jpg'), x: 9.95, y: 4.50, w: 2.61, h: 1.42, sizing: { type: 'cover', w: 2.61, h: 1.42 } });
  s.addText('✓ VERIFIED REAL SYNC', {
    x: 9.95, y: 6.00, w: 2.61, h: 0.26, align: 'center', fontFace: FONT_HEAD, fontSize: 10.5, bold: true, color: C.gold,
  });
  s.addText('Virtual progress updates only after admin-verified farmer proof.', {
    x: 9.95, y: 6.26, w: 2.61, h: 0.34, align: 'center', fontFace: FONT_BODY, fontSize: 9.2, color: C.mintText,
  });

  s.addNotes('Here is our 7-step workflow. A customer books a physical plot and selects crops in the app. Behind the scenes, our assigned Bangladeshi farmer receives tasks, performs soil prep and planting, and uploads photo/video proof. Only after verification does the virtual farm update, ending in a Harvest Ready notification.');
}

// =========================================================================
// SLIDE 6 — INTERACTIVE 2D VIRTUAL FARM & GAMIFICATION
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: false,
    section: '05 · Virtual Farm Experience',
    title: 'Interactive 2.5D Isometric Virtual Farm (Phaser.js)',
    subtitle: 'Living game-like visualization synchronized strictly to real-world crop stages and farmer activity logs.',
    num: 6,
  });

  // Main Daylight Screenshot
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 1.82, w: 7.45, h: 4.98, rectRadius: 0.16,
    fill: { color: C.white }, line: { color: C.border, width: 1.2 },
  });
  s.addImage({ path: img(P_ASSETS, 'vf_daylight.jpg'), x: 0.78, y: 1.94, w: 7.19, h: 4.35, sizing: { type: 'cover', w: 7.19, h: 4.35 } });
  s.addText('Live AgroVerse 2D Virtual Farm: 3D-extruded plots, crop-specific art, field farmer NPC, windmill & canal.', {
    x: 0.78, y: 6.36, w: 7.19, h: 0.36, fontFace: FONT_BODY, fontSize: 10.5, bold: true, color: C.forestMid, valign: 'middle',
  });

  // Right Column: Golden Hour mini preview + Feature & Gamification Cards
  s.addImage({ path: img(P_ASSETS, 'vf_golden.jpg'), x: 8.35, y: 1.82, w: 4.33, h: 1.95, sizing: { type: 'cover', w: 4.33, h: 1.95 } });
  s.addShape(pptx.ShapeType.rect, { x: 8.35, y: 3.44, w: 4.33, h: 0.33, fill: { color: C.forestDark, transparency: 15 }, line: { type: 'none' } });
  s.addText('Dynamic Skies: Morning · Daylight · Golden Hour · Monsoon', {
    x: 8.45, y: 3.45, w: 4.13, h: 0.30, fontFace: FONT_BODY, fontSize: 9.5, bold: true, color: C.gold, valign: 'middle',
  });

  // Feature Highlights Card
  s.addShape(pptx.ShapeType.roundRect, {
    x: 8.35, y: 3.92, w: 4.33, h: 1.62, rectRadius: 0.14,
    fill: { color: C.white }, line: { color: C.border, width: 1 },
  });
  s.addText('VISUAL & INTERACTIVE FEATURES', {
    x: 8.53, y: 4.04, w: 4.0, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: C.forest,
  });
  s.addText('• 9 authentic visual growth stages per crop\n• Animated farmer NPC & hover plot tooltips\n• Replay watering, nutrients & health scans\n• Camera zoom & live verified field evidence', {
    x: 8.53, y: 4.32, w: 4.0, h: 1.15, fontFace: FONT_BODY, fontSize: 10.5, color: C.ink, lineSpacingMultiple: 1.28,
  });

  // Gamification Card
  s.addShape(pptx.ShapeType.roundRect, {
    x: 8.35, y: 5.66, w: 4.33, h: 1.14, rectRadius: 0.14,
    fill: { color: C.forestDark }, line: { type: 'none' },
  });
  s.addText('ENGAGEMENT GAMIFICATION', {
    x: 8.53, y: 5.76, w: 4.0, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: C.gold,
  });
  s.addText('Farming XP · 5 Levels (Beginner → Agri-Entrepreneur) · Badges · Seasonal Challenges · Leaderboards (rewards engagement, not guaranteed yields).', {
    x: 8.53, y: 6.02, w: 4.0, h: 0.70, fontFace: FONT_BODY, fontSize: 9.8, color: C.mintText, lineSpacingMultiple: 1.2,
  });

  s.addNotes('Our Phaser.js 2D isometric virtual farm brings real agriculture to life. Users can switch time-of-day and monsoon weather, inspect all 9 verified growth stages, replay verified watering or nutrient animations, and earn XP, levels, and achievement badges for engagement.');
}

// =========================================================================
// SLIDE 7 — PHYSICAL FARMS, PLOTS & DYNAMIC CROP CATALOG
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: false,
    section: '06 · Physical Operations & Catalog',
    title: 'Mapped Farms, Flexible Plots & 12-Crop Catalog',
    subtitle: 'Configurable plot sizes and crop-specific 9-stage lifecycles tailored to Bangladesh’s agro-ecological zones.',
    num: 7,
  });

  // Left: Live Farms & Leaflet Map screenshot + Plot Specs
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 1.82, w: 6.1, h: 3.65, rectRadius: 0.16,
    fill: { color: C.white }, line: { color: C.border, width: 1.2 },
  });
  s.addImage({ path: img(P_ASSETS, 'live_farms.jpg'), x: 0.78, y: 1.94, w: 5.84, h: 3.08, sizing: { type: 'cover', w: 5.84, h: 3.08 } });
  s.addText('Interactive GPS Farm Explorer (Leaflet): Savar · Bogura · Gazipur · Jashore', {
    x: 0.78, y: 5.08, w: 5.84, h: 0.30, fontFace: FONT_BODY, fontSize: 10.2, bold: true, color: C.forestMid, valign: 'middle',
  });

  // Configurable Plot Sizes strip
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 5.62, w: 6.1, h: 1.18, rectRadius: 0.14,
    fill: { color: C.forestDark }, line: { type: 'none' },
  });
  s.addText('CONFIGURABLE PLOT MODELS (OVERLAP-PROTECTED)', {
    x: 0.85, y: 5.74, w: 5.7, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: C.gold,
  });
  s.addText('100 sq ft   ·   250 sq ft   ·   500 sq ft   ·   1,000+ sq ft\nSupports dedicated physical plots & allocated shared farming models with clear crop ownership.', {
    x: 0.85, y: 6.02, w: 5.7, h: 0.68, fontFace: FONT_BODY, fontSize: 10.5, color: C.mintText, lineSpacingMultiple: 1.28,
  });

  // Right: 12 Supported Crops Grid
  s.addShape(pptx.ShapeType.roundRect, {
    x: 7.0, y: 1.82, w: 5.68, h: 3.45, rectRadius: 0.16,
    fill: { color: C.white }, line: { color: C.border, width: 1 },
  });
  s.addText('DYNAMIC CROP CATALOG (12 INITIAL BANGLADESH CROPS)', {
    x: 7.22, y: 1.96, w: 5.25, h: 0.26, fontFace: FONT_HEAD, fontSize: 10, bold: true, color: C.forest,
  });

  const crops = [
    'Tomato', 'Potato', 'Cucumber', 'Eggplant',
    'Chili', 'Spinach', 'Cauliflower', 'Cabbage',
    'Carrot', 'Radish', 'Pumpkin', 'Rice',
  ];
  crops.forEach((cr, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = 7.22 + col * 1.78;
    const cy = 2.34 + row * 0.68;
    s.addShape(pptx.ShapeType.roundRect, {
      x: cx, y: cy, w: 1.66, h: 0.54, rectRadius: 0.1,
      fill: { color: C.ivory }, line: { color: 'D6D3D1', width: 0.75 },
    });
    s.addText(`🌱  ${cr}`, {
      x: cx + 0.1, y: cy, w: 1.46, h: 0.54, valign: 'middle',
      fontFace: FONT_HEAD, fontSize: 11.5, bold: true, color: C.forestDark,
    });
  });

  // Right Bottom: 9-Stage Lifecycle Box
  s.addShape(pptx.ShapeType.roundRect, {
    x: 7.0, y: 5.42, w: 5.68, h: 1.38, rectRadius: 0.14,
    fill: { color: C.emeraldLight }, line: { color: C.emerald, width: 1 },
  });
  s.addText('9 CONFIGURABLE CROP GROWING STAGES', {
    x: 7.22, y: 5.54, w: 5.25, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.8, bold: true, color: C.forestMid,
  });
  s.addText('1. Land Preparation  →  2. Seed Planting  →  3. Germination  →  4. Seedling  →  5. Vegetative Growth  →  6. Flowering  →  7. Fruiting  →  8. Harvest Ready  →  9. Harvest Completed', {
    x: 7.22, y: 5.84, w: 5.25, h: 0.82, fontFace: FONT_BODY, fontSize: 10.6, bold: true, color: C.forestDark, lineSpacingMultiple: 1.32,
  });

  s.addNotes('Administrators register multiple physical farms with GPS coordinates, soil metadata, irrigation facilities, and configurable plot sizes while preventing conflicting reservations. Our crop catalog starts with 12 high-demand Bangladesh crops, each configured across 9 growing stages.');
}

// =========================================================================
// SLIDE 8 — HARVEST FREEDOM & POST-HARVEST OPTIONS
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: true,
    section: '07 · Harvest Freedom',
    title: 'Flexible Post-Harvest Choices for Every Customer',
    subtitle: 'Once real crops are harvested and weighed, customers decide exactly what happens to their produce.',
    num: 8,
  });

  // Top Dual Harvest Photography Banner
  s.addImage({ path: img(V_ASSETS, 's5_harvest_basket.jpg'), x: 0.65, y: 1.84, w: 5.85, h: 2.15, sizing: { type: 'cover', w: 5.85, h: 2.15 } });
  s.addImage({ path: img(V_ASSETS, 's5_doorstep_delivery.jpg'), x: 6.83, y: 1.84, w: 5.85, h: 2.15, sizing: { type: 'cover', w: 5.85, h: 2.15 } });

  // 3 Customer Harvest Option Cards
  const opts = [
    {
      num: 'OPTION 01',
      accent: '4ADE80',
      title: 'Doorstep Delivery\nor Farm Collection',
      desc: 'Receive freshly harvested, traceable vegetables delivered directly to your doorstep—or visit the physical farm to collect your harvest firsthand.',
      tag: 'Farm-to-Table Freshness',
    },
    {
      num: 'OPTION 02',
      accent: C.gold,
      title: 'Sell Directly Back\nto AgroVerse',
      desc: 'Prefer not to take home the full harvest? Sell harvested produce directly back to AgroVerse at transparent agreed buyback terms with wallet credit.',
      tag: 'Hassle-Free Liquidity',
    },
    {
      num: 'OPTION 03',
      accent: '38BDF8',
      title: 'List on AgroVerse\nMarketplace',
      desc: 'Publish harvested crops onto the AgroVerse agricultural marketplace so urban buyers and local businesses can purchase fresh produce directly.',
      tag: 'Peer-to-Buyer Commerce',
    },
  ];

  opts.forEach((o, i) => {
    const x = 0.65 + i * 4.12;
    const y = 4.22;
    const w = 3.80;
    const h = 2.60;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w, h, rectRadius: 0.16,
      fill: { color: C.darkCard }, line: { color: o.accent, width: 1.5 },
    });
    s.addText(o.num, { x: x + 0.24, y: y + 0.18, w: 2.0, h: 0.24, fontFace: FONT_HEAD, fontSize: 10, bold: true, charSpacing: 1.4, color: o.accent });
    s.addText(o.title, { x: x + 0.24, y: y + 0.44, w: w - 0.48, h: 0.66, fontFace: FONT_HEAD, fontSize: 16.5, bold: true, color: C.white });
    s.addText(o.desc, { x: x + 0.24, y: y + 1.14, w: w - 0.48, h: 0.96, fontFace: FONT_BODY, fontSize: 10.6, color: C.mintText, lineSpacingMultiple: 1.22 });
    s.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.24, y: y + 2.14, w: 2.4, h: 0.30, rectRadius: 0.15,
      fill: { color: '072212' }, line: { color: o.accent, width: 0.75 },
    });
    s.addText(o.tag, { x: x + 0.24, y: y + 2.14, w: 2.4, h: 0.30, align: 'center', valign: 'middle', fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: o.accent });
  });

  s.addNotes('When the harvest is ready, customers have complete flexibility: take fresh doorstep delivery or collect directly at the farm, sell back to AgroVerse under agreed conditions, or list their crops on the AgroVerse marketplace for other buyers.');
}

// =========================================================================
// SLIDE 9 — ROLE-BASED PLATFORM ECOSYSTEM (4 PORTALS)
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: false,
    section: '08 · Role-Based Ecosystem',
    title: 'Four Integrated Portals Powered by RBAC',
    subtitle: 'Strict Role-Based Access Control keeps customer experiences engaging and field operations accountable.',
    num: 9,
  });

  const roles = [
    {
      badge: 'CUSTOMER',
      color: C.emerald,
      title: 'Urban & Digital Farmer',
      items: [
        'Browse farms & reserve real plots',
        'Select crops & launch farming cycles',
        'Explore 2D Phaser virtual farm',
        'Inspect farmer photos & field logs',
        'Choose delivery, buyback, or marketplace',
        'Manage BDT wallet, XP & badges',
      ],
    },
    {
      badge: 'FIELD FARMER',
      color: C.goldDark,
      title: 'On-Ground Operations',
      items: [
        'Dedicated field dashboard (assigned plots only)',
        'Receive daily planting & care tasks',
        'Log watering, fertilizer & pest care',
        'Upload real photo & video proof',
        'Report crop diseases or field issues',
        'Record actual harvested quantities',
      ],
    },
    {
      badge: 'ADMINISTRATOR',
      color: C.sky,
      title: 'Farm & Ops Management',
      items: [
        'Manage farms, plots & crop catalog',
        'Assign farmers to active cycles',
        'Verify farmer-submitted photo evidence',
        'Approve harvest & delivery workflows',
        'Verify manual bKash/Nagad payments',
        'Monitor analytics, revenue & orders',
      ],
    },
    {
      badge: 'SUPER ADMIN',
      color: '7E22CE',
      title: 'Platform Governance',
      items: [
        'Manage administrators & RBAC roles',
        'Configure payment gateways & modes',
        'Control platform commission rates',
        'Configure system-wide settings',
        'Access complete financial oversight',
        'Review immutable security audit logs',
      ],
    },
  ];

  roles.forEach((r, i) => {
    const x = 0.65 + i * 3.06;
    const y = 1.90;
    const w = 2.86;
    const h = 4.90;

    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w, h, rectRadius: 0.16,
      fill: { color: C.white }, line: { color: C.border, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, { x, y, w, h: 0.14, fill: { color: r.color }, line: { type: 'none' } });
    s.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.20, y: y + 0.30, w: 1.55, h: 0.30, rectRadius: 0.15,
      fill: { color: r.color }, line: { type: 'none' },
    });
    s.addText(r.badge, {
      x: x + 0.20, y: y + 0.30, w: 1.55, h: 0.30, align: 'center', valign: 'middle',
      fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: C.white,
    });
    s.addText(r.title, {
      x: x + 0.20, y: y + 0.72, w: w - 0.40, h: 0.40,
      fontFace: FONT_HEAD, fontSize: 15, bold: true, color: C.forestDark,
    });
    s.addText(r.items.map((it) => `•  ${it}`).join('\n'), {
      x: x + 0.20, y: y + 1.20, w: w - 0.40, h: 3.50,
      fontFace: FONT_BODY, fontSize: 10.8, color: C.muted, lineSpacingMultiple: 1.42,
    });
  });

  s.addNotes('AgroVerse runs four distinct role-based portals: Customer, Field Farmer, Administrator, and Super Administrator. Farmers only see their assigned farms and tasks, while administrators verify every piece of field evidence before virtual progress advances.');
}

// =========================================================================
// SLIDE 10 — BUSINESS MODEL & REVENUE STREAMS
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: true,
    section: '09 · Business Model',
    title: 'Multi-Stream Sustainable AgriTech Revenue Model',
    subtitle: 'Connecting farmers, urban consumers, and agricultural businesses through one integrated ecosystem.',
    num: 10,
  });

  const streams = [
    { n: 'STREAM 01', color: C.gold, title: 'Farm Plot Booking &\nReservation Fees', desc: 'Seasonal physical plot allocation fees scaled by plot size (100 to 1,000+ sq ft) and farm tier.' },
    { n: 'STREAM 02', color: '4ADE80', title: 'Farming Service\nCharges', desc: 'End-to-end cultivation management covering seeds, inputs, irrigation, field labor, and verification.' },
    { n: 'STREAM 03', color: '38BDF8', title: 'Agricultural Marketplace\nCommissions', desc: 'Transparent platform commission on verified produce listed and sold to city buyers.' },
    { n: 'STREAM 04', color: 'FB923C', title: 'Crop Buyback &\nResale Margins', desc: 'Direct harvest buyback from customers with structured wholesale and retail resale channels.' },
    { n: 'STREAM 05', color: 'C084FC', title: 'Delivery &\nLogistics Fees', desc: 'Fresh farm-to-door packaging, cold-chain handling, and last-mile urban fulfillment charges.' },
  ];

  // Top 3 streams
  streams.slice(0, 3).forEach((st, i) => {
    const x = 0.65 + i * 4.12;
    const y = 1.92;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 3.80, h: 1.85, rectRadius: 0.16,
      fill: { color: C.darkCard }, line: { color: st.color, width: 1.4 },
    });
    s.addText(st.n, { x: x + 0.24, y: y + 0.16, w: 2.0, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: st.color });
    s.addText(st.title, { x: x + 0.24, y: y + 0.42, w: 3.32, h: 0.58, fontFace: FONT_HEAD, fontSize: 15.5, bold: true, color: C.white });
    s.addText(st.desc, { x: x + 0.24, y: y + 1.04, w: 3.32, h: 0.72, fontFace: FONT_BODY, fontSize: 10.5, color: C.mintText, lineSpacingMultiple: 1.2 });
  });

  // Bottom 2 streams centered
  streams.slice(3, 5).forEach((st, i) => {
    const x = 2.71 + i * 4.12;
    const y = 3.98;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 3.80, h: 1.85, rectRadius: 0.16,
      fill: { color: C.darkCard }, line: { color: st.color, width: 1.4 },
    });
    s.addText(st.n, { x: x + 0.24, y: y + 0.16, w: 2.0, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: st.color });
    s.addText(st.title, { x: x + 0.24, y: y + 0.42, w: 3.32, h: 0.58, fontFace: FONT_HEAD, fontSize: 15.5, bold: true, color: C.white });
    s.addText(st.desc, { x: x + 0.24, y: y + 1.04, w: 3.32, h: 0.72, fontFace: FONT_BODY, fontSize: 10.5, color: C.mintText, lineSpacingMultiple: 1.2 });
  });

  // Integrated Ecosystem Bar
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 6.06, w: 12.03, h: 0.76, rectRadius: 0.14,
    fill: { color: '144D2B' }, line: { color: C.gold, width: 1.2 },
  });
  s.addText('🌾  Empowered Farmers     ⇄     AGROVERSE INTEGRATED ECOSYSTEM     ⇄     🏡  Urban Consumers & Agri-Businesses', {
    x: 0.85, y: 6.06, w: 11.63, h: 0.76, align: 'center', valign: 'middle',
    fontFace: FONT_HEAD, fontSize: 13.5, bold: true, color: C.white,
  });

  s.addNotes('Our commercial business model is built on five complementary revenue streams: plot reservation fees, farming service charges, marketplace commissions, crop buyback and resale margins, and delivery logistics fees — creating value across farmers, consumers, and agricultural businesses.');
}

// =========================================================================
// SLIDE 11 — TECHNOLOGY ARCHITECTURE & LIVE PROTOTYPE
// =========================================================================
{
  const s = pptx.addSlide();
  addChrome(s, {
    dark: false,
    section: '10 · Technology Stack',
    title: 'Clean Modular Monolithic Architecture',
    subtitle: 'Scalable, maintainable engineering built for rapid commercial rollout in Bangladesh and beyond.',
    num: 11,
  });

  const layers = [
    {
      tag: 'FRONTEND & 2D ENGINE',
      color: C.emerald,
      items: [
        'React 19 + Vite + Tailwind CSS v4',
        'Phaser.js 2.5D Isometric Virtual Farm',
        'Framer Motion smooth UI animations',
        'Leaflet interactive GPS farm maps',
        'Recharts real-time admin analytics',
      ],
    },
    {
      tag: 'BACKEND & REAL-TIME',
      color: C.forestDark,
      items: [
        'Node.js + Express RESTful API',
        'Socket.IO live farming notifications',
        'JWT Auth & 4-role RBAC middleware',
        'Shared-hosting PHP 8.3 API parity build',
        'Modular monolith (zero microservice bloat)',
      ],
    },
    {
      tag: 'DATABASE & INTEGRITY',
      color: C.sky,
      items: [
        'MySQL / MariaDB 31-table relational schema',
        'Atomic plot booking overlap prevention',
        'Ledger-based BDT wallet & transactions',
        'Idempotent payment verification pipeline',
        'Immutable audit logs for governance',
      ],
    },
    {
      tag: 'LOCAL & CLOUD INTEGRATIONS',
      color: C.goldDark,
      items: [
        'bKash, Nagad & SSLCommerz gateways',
        'Manual payment verification support',
        'Cloudinary media storage for field proofs',
        'Bangladesh division weather telemetry',
        'Push notification readiness (FCM)',
      ],
    },
  ];

  layers.forEach((l, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.65 + col * 6.14;
    const y = 1.88 + row * 2.02;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 5.89, h: 1.86, rectRadius: 0.14,
      fill: { color: C.white }, line: { color: C.border, width: 1 },
    });
    s.addShape(pptx.ShapeType.rect, { x, y, w: 0.12, h: 1.86, fill: { color: l.color }, line: { type: 'none' } });
    s.addText(l.tag, { x: x + 0.30, y: y + 0.14, w: 5.3, h: 0.28, fontFace: FONT_HEAD, fontSize: 11.5, bold: true, color: l.color });
    s.addText(l.items.map((it) => `✓  ${it}`).join('\n'), {
      x: x + 0.30, y: y + 0.46, w: 5.4, h: 1.32,
      fontFace: FONT_BODY, fontSize: 10.6, color: C.ink, lineSpacingMultiple: 1.24,
    });
  });

  // Live Deployed Prototype Banner
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 6.00, w: 12.03, h: 0.84, rectRadius: 0.14,
    fill: { color: C.forestDark }, line: { color: C.gold, width: 1.4 },
  });
  s.addText('LIVE WORKING PROTOTYPE:', {
    x: 0.90, y: 6.12, w: 3.1, h: 0.28, fontFace: FONT_HEAD, fontSize: 10, bold: true, charSpacing: 1.2, color: C.gold,
  });
  s.addText('https://agroverse.iamriyad.xyz', {
    x: 0.90, y: 6.38, w: 4.5, h: 0.34, fontFace: FONT_HEAD, fontSize: 16, bold: true, color: C.white,
  });
  s.addText('Demo Logins (Password123!):  tanvir@agroverse.bd (Customer)  ·  karim.farmer@agroverse.bd (Farmer)  ·  admin@agroverse.bd (Admin)', {
    x: 5.25, y: 6.14, w: 7.2, h: 0.56, valign: 'middle',
    fontFace: FONT_BODY, fontSize: 10.5, color: C.mintText,
  });

  s.addNotes('We engineered AgroVerse as a clean modular monolithic system using React, Tailwind CSS, Phaser.js, Node.js/Express, and a 31-table MySQL/MariaDB relational database with Bangladesh payment support for bKash, Nagad, and SSLCommerz. Judges can test our live deployed prototype right now at agroverse.iamriyad.xyz.');
}

// =========================================================================
// SLIDE 12 — TEAM CHARKOL, VISION & THANK YOU
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.forestDark };
  s.addImage({ path: img(V_ASSETS, 's6_vision_sunrise.jpg'), x: 0, y: 0, w: 13.333, h: 7.5, sizing: { type: 'cover', w: 13.333, h: 7.5 } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: '061B0E', transparency: 14 }, line: { type: 'none' } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.1, fill: { color: C.gold }, line: { type: 'none' } });

  // Vision Headline
  s.addText('OUR VISION', {
    x: 0.8, y: 0.42, w: 11.73, h: 0.28, align: 'center',
    fontFace: FONT_HEAD, fontSize: 11, bold: true, charSpacing: 2.8, color: C.gold,
  });
  s.addText('AGROVERSE', {
    x: 0.8, y: 0.72, w: 11.73, h: 0.88, align: 'center',
    fontFace: FONT_HEAD, fontSize: 50, bold: true, charSpacing: 4, color: C.white,
  });
  s.addShape(pptx.ShapeType.rect, { x: 5.16, y: 1.62, w: 3.0, h: 0.05, fill: { color: C.gold }, line: { type: 'none' } });
  s.addText('GROW VIRTUALLY. HARVEST REALITY.', {
    x: 0.8, y: 1.76, w: 11.73, h: 0.44, align: 'center',
    fontFace: FONT_HEAD, fontSize: 20, bold: true, charSpacing: 1.6, color: C.gold,
  });
  s.addText('“AgroVerse is more than a farming game. It is a bridge between the digital world and real agriculture.”', {
    x: 1.4, y: 2.24, w: 10.53, h: 0.48, align: 'center',
    fontFace: FONT_BODY, fontSize: 14.5, italic: true, color: 'E2F3E8',
  });

  // Team Charkol Showcase Box
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65, y: 2.95, w: 12.03, h: 3.35, rectRadius: 0.2,
    fill: { color: '0A2917', transparency: 12 },
    line: { color: C.gold, width: 1.5 },
  });
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.90, y: 3.16, w: 2.15, h: 0.38, rectRadius: 0.19,
    fill: { color: C.gold }, line: { type: 'none' },
  });
  s.addText('TEAM CHARKOL', {
    x: 0.90, y: 3.16, w: 2.15, h: 0.38, align: 'center', valign: 'middle',
    fontFace: FONT_HEAD, fontSize: 11.5, bold: true, charSpacing: 1.2, color: C.forestDark,
  });
  s.addText('Daffodil International University  ·  Department of Software Engineering', {
    x: 3.22, y: 3.16, w: 9.2, h: 0.38, valign: 'middle',
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: C.white,
  });

  const members = [
    { name: 'Saiful Islam Riyad', role: '★ TEAM LEADER', leader: true },
    { name: 'Rajin Al Maruf Bin Asad Anada', role: 'TEAM MEMBER', leader: false },
    { name: 'Akash Chandra Ray', role: 'TEAM MEMBER', leader: false },
    { name: 'Bodiul Alam Badhon', role: 'TEAM MEMBER', leader: false },
  ];

  members.forEach((m, idx) => {
    const x = 0.90 + idx * 2.93;
    const y = 3.78;
    const w = 2.75;
    const h = 2.26;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w, h, rectRadius: 0.14,
      fill: { color: m.leader ? '154A2B' : '0E351E' },
      line: { color: m.leader ? C.gold : '3B7C55', width: m.leader ? 1.6 : 1 },
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.18, y: y + 0.20, w: 1.50, h: 0.30, rectRadius: 0.15,
      fill: { color: m.leader ? C.gold : '1B5E36' }, line: { type: 'none' },
    });
    s.addText(m.role, {
      x: x + 0.18, y: y + 0.20, w: 1.50, h: 0.30, align: 'center', valign: 'middle',
      fontFace: FONT_HEAD, fontSize: 9, bold: true, color: m.leader ? C.forestDark : C.mintText,
    });
    s.addText(m.name, {
      x: x + 0.18, y: y + 0.62, w: w - 0.36, h: 0.72,
      fontFace: FONT_HEAD, fontSize: 14.5, bold: true, color: C.white, valign: 'top',
    });
    s.addText('Daffodil International University\nSoftware Engineering', {
      x: x + 0.18, y: y + 1.44, w: w - 0.36, h: 0.62,
      fontFace: FONT_BODY, fontSize: 10.2, color: C.mintText, lineSpacingMultiple: 1.25,
    });
  });

  // Thank You / Live URL Footer
  s.addText('Thank You  ·  Questions & Live Demo Welcome   |   https://agroverse.iamriyad.xyz', {
    x: 0.65, y: 6.62, w: 12.03, h: 0.45, align: 'center', valign: 'middle',
    fontFace: FONT_HEAD, fontSize: 14, bold: true, color: C.gold,
  });

  s.addNotes('Our vision is to make agriculture accessible, transparent, and engaging for everyone—empowering farmers while reconnecting urban communities with their food. Thank you from Team Charkol at Daffodil International University. We welcome your questions and would love to walk you through our live platform.');
}

await pptx.writeFile({ fileName: OUT_PPTX });
console.log('SUCCESS! Generated PPTX:', OUT_PPTX);
