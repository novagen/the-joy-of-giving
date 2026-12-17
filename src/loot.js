import * as THREE from 'three';

// A steaming mug of glögg, dropped by monsters. Walk over it to heal (only when hurt).
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, flatShading: true, ...o });
let parts = null;
export function makeGlogg() {
  parts ||= {
    mug: new THREE.CylinderGeometry(0.13, 0.11, 0.26, 10, 1, true), base: new THREE.CircleGeometry(0.11, 10),
    handle: new THREE.TorusGeometry(0.07, 0.022, 6, 10, Math.PI * 1.2), wine: new THREE.CircleGeometry(0.12, 10),
    steam: new THREE.SphereGeometry(0.05, 6, 4),
    red: std(0xb01010, { side: THREE.DoubleSide }), white: std(0xfff4e8), glogg: std(0x5a0008, { emissive: 0x500000, roughness: 0.1 }),
    puff: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  const P = parts, g = new THREE.Group(); g.name = 'glogg';
  const cup = new THREE.Group(); g.add(cup);
  const m = new THREE.Mesh(P.mug, P.red); m.position.y = 0.13; m.castShadow = true; cup.add(m);
  const b = new THREE.Mesh(P.base, P.white); b.rotation.x = -Math.PI / 2; b.position.y = 0.005; cup.add(b);
  const h = new THREE.Mesh(P.handle, P.white); h.position.set(0.14, 0.14, 0); h.rotation.z = -Math.PI / 2 - 0.3; cup.add(h);
  const w = new THREE.Mesh(P.wine, P.glogg); w.rotation.x = -Math.PI / 2; w.position.y = 0.22; cup.add(w);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.125, 0.05, 10, 1, true), P.white); stripe.position.y = 0.12; cup.add(stripe);
  const puffs = [0, 1, 2].map((i) => { const s = new THREE.Mesh(P.steam, P.puff); cup.add(s); return s; });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), P.glow); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; g.add(glow);
  cup.scale.setScalar(1.4);
  const t0 = Math.random() * 10;
  g.userData.update = (dt, t) => {
    cup.position.y = 0.08 + Math.sin((t + t0) * 3) * 0.04; cup.rotation.y += dt * 1.5;
    puffs.forEach((s, i) => { const k = ((t + t0) * 0.6 + i / 3) % 1; s.position.set(Math.sin(k * 6 + i) * 0.04, 0.25 + k * 0.4, 0); s.scale.setScalar(0.6 + k); s.material.opacity = 0.35; });
    glow.material.opacity = 0.25 + Math.sin(t * 4) * 0.1;
  };
  return g;
}

// ---------- loot: junk and healing items that go into the bag ----------
// kind 'heal': heal is a share of max health (so it still matters after levelling up).
// kind 'junk': does nothing, it just sits in the bag being disgusting until Fat Lasse buys it.
// price: what the shop charges (heal items). value: what Lasse pays you for junk (default 3 kr).
// icon: an emoji for the bag, model: what lies on the floor. zones: where it drops (none = anywhere).
export const ITEM_RARITY = {
  junk: { label: 'Junk', color: '#9a9488', hex: 0x9a9488 },
  common: { label: 'Common', color: '#e8e0d0', hex: 0xe8e0d0 },
  magic: { label: 'Magic', color: '#7aa0ff', hex: 0x6a90ff },
  rare: { label: 'Rare', color: '#ffe04a', hex: 0xffd030 },
};
export const ITEMS = {
  // ----- healing -----
  glogg: { price: 15, name: 'Mug of Glögg', kind: 'heal', heal: 0.35, rarity: 'common', icon: '🍷', model: 'mug', desc: 'Hot, red, spiced. Tastes exactly the same coming back up.' },
  meatballs: { price: 10, name: "Mom's Leftover Meatballs", kind: 'heal', heal: 0.2, rarity: 'common', icon: '🧆', model: 'bowl', desc: 'Been on the counter since the 19th. Builds character.' },
  herring: { price: 14, name: 'Pickled Herring (Questionable)', kind: 'heal', heal: 0.25, rarity: 'common', icon: '🐟', model: 'jar', desc: 'The jar is bulging. That means it is working.' },
  brandybutter: { price: 18, name: 'Brandy Butter, Eaten Raw', kind: 'heal', heal: 0.3, rarity: 'common', icon: '🧈', model: 'tub', desc: 'With a spoon. In the dark. Like a professional.' },
  snaps: { price: 45, name: 'Hip Flask of Snaps', kind: 'heal', heal: 0.55, rarity: 'magic', icon: '🥃', model: 'flask', desc: 'Grandpa\'s. Engraved "TO NOBODY, FROM NOBODY". 80% proof, 20% regret.' },
  ham: { price: 120, name: 'An Entire Christmas Ham', kind: 'heal', heal: 1, rarity: 'rare', icon: '🍖', model: 'ham', desc: 'You eat it in one go, bone and all. The family will never know.' },
  // ----- junk, anywhere -----
  coal: { value: 1, name: 'Lump of Coal', kind: 'junk', icon: '🪨', desc: 'Your annual performance review.' },
  tissue: { value: 1, name: 'Festive Tissue, Used', kind: 'junk', icon: '🧻', desc: 'Has holly on it. Also something else on it.' },
  mitten: { value: 2, name: 'One Mitten, Damp', kind: 'junk', icon: '🧤', desc: 'Damp with what? Do not smell it. You smelled it.' },
  bauble: { value: 6, name: 'Smashed Bauble', kind: 'junk', icon: '🔴', desc: 'Grandma\'s. From 1962. You are going to hell.' },
  minced: { value: 1, name: 'Half a Mince Pie', kind: 'junk', icon: '🥧', desc: 'Somebody bit it, looked at it, and put it back.' },
  fruitcake: { value: 4, name: 'Regifted Fruitcake', kind: 'junk', icon: '🍰', desc: 'Has been regifted since 1974. Load-bearing.' },
  sweater: { value: 5, name: 'Crusty Christmas Jumper', kind: 'junk', icon: '🧶', desc: 'The reindeer is crusty. The whole reindeer.' },
  lights: { value: 4, name: 'Tangled Fairy Lights', kind: 'junk', icon: '💡', desc: 'Six metres of pure rage. One bulb is out.' },
  elfear: { value: 8, name: 'Elf Ear', kind: 'junk', icon: '👂', desc: 'Pointy. Warm. Still listening.' },
  toenail: { value: 6, name: "Santa's Toenail Clipping", kind: 'junk', icon: '🦶', desc: 'Yellow, thick, and curled like a sleigh runner.' },
  condom: { value: 7, name: 'Novelty Condom, Candy Cane', kind: 'junk', icon: '🍬', desc: 'Peppermint flavoured. Ribbed for her pleasure. Expired 2009.' },
  // ----- junk, from one zone -----
  receipt: { value: 2, name: 'Four-Metre Receipt', kind: 'junk', icon: '🧾', zones: ['mall'], desc: '1x Waffle Iron. 1x Second Waffle Iron. 1x Divorce.' },
  giftcard: { value: 1, name: 'Gift Card (£0.00)', kind: 'junk', icon: '💳', zones: ['mall'], desc: 'It\'s the thought that counts. The thought was "fuck you".' },
  beard: { value: 9, name: 'Mall Santa Beard, Lice Included', kind: 'junk', icon: '🧔', zones: ['mall'], desc: 'The lice are also wearing tiny Santa hats.' },
  giblets: { value: 4, name: 'Bag of Giblets', kind: 'junk', icon: '🫀', zones: ['kitchen'], desc: 'Found inside the turkey. Found inside YOU later, probably.' },
  baster: { value: 6, name: 'Turkey Baster (Used, Don\'t Ask)', kind: 'junk', icon: '💉', zones: ['kitchen'], desc: 'Aunt Linda says it was for the turkey. Aunt Linda has no turkey.' },
  gravyskin: { value: 2, name: 'Gravy Skin', kind: 'junk', icon: '🟫', zones: ['kitchen'], desc: 'Peels off in one piece. Like a little brown blanket.' },
  gingerhead: { value: 5, name: 'Severed Gingerbread Head', kind: 'junk', icon: '🍪', zones: ['bakery'], desc: 'The icing eyes still follow you round the room.' },
  gumdrop: { value: 2, name: 'Gumdrop, Fluff-Coated', kind: 'junk', icon: '🍬', zones: ['bakery'], desc: 'Fell under the oven in 1998. Still chewy.' },
  ballgag: { value: 12, name: 'Candy Cane Ball Gag', kind: 'junk', icon: '🔴', zones: ['dungeon'], desc: 'Mrs Claus\' spare. Minty, with notes of drool.' },
  cuffs: { value: 14, name: 'Furry Handcuffs (Sticky)', kind: 'junk', icon: '⛓️', zones: ['dungeon'], desc: 'Red fur, white trim. The key is somewhere in an elf.' },
  safeword: { value: 5, name: 'Safe Word Card: "MISTLETOE"', kind: 'junk', icon: '🃏', zones: ['dungeon'], desc: 'Laminated. Has never once been used.' },
  tassel: { value: 10, name: 'Tinsel Nipple Tassel', kind: 'junk', icon: '✨', zones: ['dungeon'], desc: 'Just the one. The other one is on Rudolph.' },
  teeth: { value: 9, name: 'Jar of Floor Teeth', kind: 'junk', icon: '🦷', zones: ['basement'], desc: 'Collected from beneath the fucking floor. Some are still biting.' },
  sock: { value: 8, name: 'Haunted Stocking', kind: 'junk', icon: '🧦', zones: ['basement'], desc: 'Something inside it whispers your search history.' },
  dentures: { value: 10, name: 'Dentures (Still Chewing)', kind: 'junk', icon: '😬', zones: ['retirement'], desc: 'They will not stop. They will never stop.' },
  bingocard: { value: 3, name: 'Losing Bingo Card', kind: 'junk', icon: '🎱', zones: ['retirement'], desc: 'One number off. A woman was stabbed over this.' },
  pad: { value: 4, name: 'Incontinence Pad (Unused, Thank God)', kind: 'junk', icon: '🩹', zones: ['retirement'], desc: 'Unused. You checked. Why did you check?' },
  peas: { value: 3, name: 'Bag of Frozen Peas', kind: 'junk', icon: '🫛', zones: ['hoarfrost', 'freezer'], desc: 'For the swelling. All of the swelling.' },
  yellowsnow: { value: 1, name: 'Yellow Snow Cone', kind: 'junk', icon: '🍧', zones: ['hoarfrost', 'freezer'], desc: 'Lemon flavour. It is not lemon flavour.' },
  wafer: { value: 6, name: 'Bitten Communion Wafer', kind: 'junk', icon: '⚪', zones: ['church', 'crypt'], desc: 'Body of Christ, with a bite mark. Sorry, Jesus.' },
  crosskey: { value: 8, name: 'Upside-Down Crucifix Keyring', kind: 'junk', icon: '✝️', zones: ['church', 'crypt'], desc: 'Hail Santa. Opens nothing.' },
  krampushorn: { value: 400, name: "Krampus' Left Horn", kind: 'junk', rarity: 'rare', icon: '🐐', zones: ['nowhere'], desc: 'Proof. Nobody will believe you anyway.' },
  hymnal: { value: 5, name: 'Hymn Book, Pages Stuck Together', kind: 'junk', icon: '📕', zones: ['church', 'crypt'], desc: 'Stuck on "O Come All Ye Faithful". Of course it is.' },
};
for (const [id, it] of Object.entries(ITEMS)) { it.id = id; it.rarity ||= 'junk'; it.model ||= 'gift'; if (it.kind === 'junk') it.value ??= 3; }

// ---------- money: kronor ----------
// Monsters drop little piles of coins; Fat Lasse's shop in town buys and sells. What he pays you:
export const sellPrice = (it) => (it.kind === 'heal' ? Math.max(1, Math.round(it.price * 0.3)) : it.value || 0);
// weapons by rarity: what he charges, and what he pays (a quarter)
export const WEAPON_PRICE = { common: 60, magic: 160, rare: 380, unique: 950 };
export const weaponSellPrice = (w) => Math.round(WEAPON_PRICE[w.rarity] * 0.25);
// a pile of coins on the floor; bigger pile, more coins
export function makeCoins(amount) {
  const g = new THREE.Group(); g.name = 'coins';
  const gold = std(0xe0b030, { metalness: 0.85, roughness: 0.3, emissive: 0x302000 });
  const n = Math.min(14, 3 + Math.floor(Math.sqrt(amount) * 1.2));
  const geo = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10);
  const body = new THREE.Group(); g.add(body);
  for (let i = 0; i < n; i++) {
    const c = new THREE.Mesh(geo, gold), a = i * 2.4, r = 0.03 + (i % 5) * 0.03;
    c.position.set(Math.cos(a) * r, 0.012 + Math.floor(i / 5) * 0.02, Math.sin(a) * r); c.rotation.set((i % 3) * 0.2, a, (i % 2) * 0.25); c.castShadow = true; body.add(c);
  }
  const ph = Math.random() * 6;
  g.userData = { coins: amount, glow: { color: 0xffc040, power: 0.8, dist: 2, y: 0.4 }, update(dt, t) { body.rotation.y = Math.sin(t * 1.5 + ph) * 0.2; } };
  return g;
}

// ---------- boss trophies ----------
// One per zone boss, keyed by the boss's monster type (so it doesn't matter where the boss stands).
// They don't take bag space. With all of them, the altar on the town square summons Krampus.
ITEM_RARITY.unique = { label: 'Boss trophy', color: '#ff8a2a', hex: 0xff7a1a };
export const TROPHIES = {
  mallsanta: { name: "Mall Santa's Naughty List", icon: '📜', boss: 'Mall Santa', desc: 'Your name is on it. So is your mom. Underlined twice.' },
  beast: { name: "The Beast's Wishbone", icon: '🦴', boss: 'THE BEAST', desc: 'Make a wish. Wish for antacids.' },
  muffinking: { name: "The Muffin King's Crown", icon: '👑', boss: 'The Muffin King', desc: 'Made of muffin tops. Still warm. Still moist. Sorry.' },
  dungeonmaster: { name: "The Head Elf's Golden Leash", icon: '🔗', boss: "Mrs Claus' Head Elf", desc: 'Mrs Claus wants it back. She can come and ask nicely. On her knees.' },
  futureghost: { name: 'Your Own Tombstone, Pocket Size', icon: '🪦', boss: 'Ghost of Christmas Yet To Come', desc: 'Date of death: tomorrow. Cause: glögg.' },
  jenkins: { name: "Jenkins' Golden Bedpan", icon: '🏆', boss: 'Old Man Jenkins', desc: 'Polished to a shine. Do not look inside. You looked inside.' },
  rudolph: { name: "Rudolph's Nose", icon: '🔴', boss: 'Rudolph', desc: 'Still glowing. Still sniffling. Still warm.' },
  satanclaus: { name: "Satan Claus' Sack", icon: '🎒', boss: 'Satan Claus', desc: 'Holds every soul on the naughty list. Smells of brimstone and cheap aftershave.' },
};
for (const [boss, t] of Object.entries(TROPHIES)) {
  ITEMS['trophy_' + boss] = { ...t, id: 'trophy_' + boss, kind: 'trophy', bossType: boss, rarity: 'unique', model: 'trophy' };
}
export const trophyId = (bossType) => (TROPHIES[bossType] ? 'trophy_' + bossType : null);
export const HEAL_DROPS = ['meatballs', 'herring', 'brandybutter', 'snaps'];
export function junkFor(zoneId) { return Object.values(ITEMS).filter((i) => i.kind === 'junk' && (!i.zones || i.zones.includes(zoneId))).map((i) => i.id); }

// the bag icon: the emoji on a little coloured backing
const itemIcons = {};
export function itemIcon(id) {
  if (itemIcons[id]) return itemIcons[id];
  const S = 96, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.font = `${S * 0.62}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 6; g.shadowOffsetY = 2;
  g.fillText(ITEMS[id].icon, S / 2, S * 0.54);
  return (itemIcons[id] = c.toDataURL());
}

// What lies on the floor: a small model over a ring in its rarity colour. Junk is a battered present.
const PAPERS = [0xb01020, 0x1a6a2a, 0x2040a0, 0xd0a020, 0x802080];
let ip = null;
export function makeItemDrop(id) {
  const it = ITEMS[id], col = ITEM_RARITY[it.rarity].hex;
  ip ||= { ring: new THREE.RingGeometry(0.22, 0.32, 20), box: new THREE.BoxGeometry(0.3, 0.22, 0.26), ribbon: std(0xf0e0a0, { metalness: 0.4, roughness: 0.3 }) };
  const g = new THREE.Group(); g.name = 'item:' + id;
  let mugObj = null;
  const body = new THREE.Group(); g.add(body);
  const m = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; body.add(o); return o; };
  switch (it.model) {
    case 'mug': { mugObj = makeGlogg(); mugObj.children[1].visible = false; mugObj.scale.setScalar(0.8); body.add(mugObj); break; }
    case 'bowl': {
      m(new THREE.CylinderGeometry(0.2, 0.12, 0.12, 12), std(0xe8e0d0), 0, 0.06);
      for (let i = 0; i < 6; i++) m(new THREE.SphereGeometry(0.06, 7, 5), std(0x6a3818, { roughness: 0.9 }), Math.cos(i) * 0.09, 0.13 + (i % 2) * 0.03, Math.sin(i * 1.7) * 0.08);
      break;
    }
    case 'jar': {
      m(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 12), std(0xd0e8c0, { transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 0.13);
      m(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 12), std(0xc0a020, { metalness: 0.6 }), 0, 0.28);
      for (let i = 0; i < 3; i++) m(new THREE.CapsuleGeometry(0.025, 0.12, 3, 6), std(0xc0c8d0, { metalness: 0.5, roughness: 0.3 }), (i - 1) * 0.045, 0.13, 0).rotation.z = 0.3 * (i - 1);
      break;
    }
    case 'tub': {
      m(new THREE.CylinderGeometry(0.13, 0.12, 0.12, 12), std(0xf0e8d0), 0, 0.06);
      m(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12), std(0xffe080, { roughness: 0.3 }), 0, 0.12);
      m(new THREE.BoxGeometry(0.03, 0.01, 0.22), std(0xc8ccd2, { metalness: 0.8 }), 0.03, 0.16, 0).rotation.x = 0.5;
      break;
    }
    case 'flask': {
      const f = m(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 14), std(0xc8ccd2, { metalness: 0.9, roughness: 0.2 }), 0, 0.17); f.scale.z = 0.4;
      m(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), std(0x303030), 0, 0.35);
      break;
    }
    case 'ham': {
      const h = m(new THREE.SphereGeometry(0.2, 12, 9), std(0xc0603a, { roughness: 0.5 }), 0, 0.17); h.scale.set(1.3, 0.9, 1);
      m(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 7), std(0xf0ead8), 0.3, 0.2).rotation.z = Math.PI / 2;
      for (let i = 0; i < 5; i++) m(new THREE.SphereGeometry(0.02, 5, 3), std(0x301008), Math.cos(i * 1.3) * 0.15, 0.3, Math.sin(i * 1.3) * 0.1); // cloves
      break;
    }
    case 'trophy': { // a gold-wrapped present with a black bow, floating in a pillar of orange light
      const gold = std(0xd9a441, { metalness: 0.8, roughness: 0.25, emissive: 0x402000 });
      const b = m(new THREE.BoxGeometry(0.34, 0.34, 0.34), gold, 0, 0.3); b.rotation.set(0.3, 0.6, 0.2);
      const k = std(0x141414, { roughness: 0.3 });
      for (const r of [[0.36, 0.08, 0.35], [0.08, 0.36, 0.35]]) { const o = m(new THREE.BoxGeometry(...r), k, 0, 0.3); o.rotation.copy(b.rotation); }
      const beamGeo = new THREE.CylinderGeometry(0.25, 0.38, 5, 14, 1, true); beamGeo.translate(0, 2.5, 0);
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      g.add(beam);
      break;
    }
    default: { // a squashed, torn present
      const paper = std(PAPERS[Math.floor(Math.random() * PAPERS.length)], { roughness: 0.7 });
      const b = m(ip.box, paper, 0, 0.11); b.rotation.set(0.12, 0.4, -0.08); b.scale.y = 0.8;
      const r1 = m(new THREE.BoxGeometry(0.31, 0.19, 0.05), ip.ribbon, 0, 0.11); r1.rotation.copy(b.rotation);
      const r2 = m(new THREE.BoxGeometry(0.05, 0.19, 0.27), ip.ribbon, 0, 0.11); r2.rotation.copy(b.rotation);
    }
  }
  const ring = new THREE.Mesh(ip.ring, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
  const ph = Math.random() * 6;
  // its glow comes from main.js's fixed pool of loot lights (never add a light at runtime: every material recompiles)
  g.userData = { id, glow: it.rarity !== 'junk' ? { color: col, power: 1.6, dist: 2.5, y: 0.6 } : null, update(dt, t) { mugObj?.userData.update(dt, t); body.position.y = 0.05 + Math.sin(t * 2.5 + ph) * 0.03; body.rotation.y += dt * 0.8; ring.material.opacity = 0.4 + 0.2 * Math.sin(t * 3 + ph); } };
  return g;
}
