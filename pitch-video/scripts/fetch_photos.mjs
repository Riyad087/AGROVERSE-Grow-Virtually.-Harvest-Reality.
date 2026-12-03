import fs from 'node:fs';
import path from 'node:path';

const IMG_DIR = 'd:\\AGROVERSE\\pitch-video\\assets\\images';

// First try verified direct images.unsplash.com agricultural/farm photography URLs (from AgroVerse seed + Unsplash agricultural collection), falling back to Wikimedia Commons API if any URL fails.
const DIRECT_CANDIDATES = {
  s2_sdg_agri: [
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&h=1080&fit=crop&q=88&fm=jpg',
    'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1920&h=1080&fit=crop&q=88&fm=jpg',
  ],
  s4_soil_prep: [
    'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1920&h=1080&fit=crop&q=88&fm=jpg',
    'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=1920&h=1080&fit=crop&q=88&fm=jpg',
  ],
  s4_farmer_photo: [
    'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=1920&h=1080&fit=crop&q=88&fm=jpg',
    'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=1920&h=1080&fit=crop&q=88&fm=jpg',
  ],
  s5_harvest_basket: [
    'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=1920&h=1080&fit=crop&q=88&fm=jpg',
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1920&h=1080&fit=crop&q=88&fm=jpg',
  ],
  s5_doorstep_delivery: [
    'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1920&h=1080&fit=crop&q=88&fm=jpg',
    'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=1920&h=1080&fit=crop&q=88&fm=jpg',
  ],
  s6_vision_sunrise: [
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1920&h=1080&fit=crop&q=88&fm=jpg',
    'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=1920&h=1080&fit=crop&q=88&fm=jpg',
  ],
};

async function main() {
  for (const [name, urls] of Object.entries(DIRECT_CANDIDATES)) {
    let saved = false;
    for (const u of urls) {
      try {
        const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) continue;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('image')) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 30000) continue;
        const out = path.join(IMG_DIR, `${name}.jpg`);
        fs.writeFileSync(out, buf);
        console.log(`OK ${name}.jpg (${buf.length} bytes) <- ${u}`);
        saved = true;
        break;
      } catch (e) {
        console.log(`TRY FAIL ${name}:`, e.message);
      }
    }
    if (!saved) throw new Error(`Could not fetch photo for ${name}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
