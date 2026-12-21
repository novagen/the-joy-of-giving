import * as THREE from 'three';
import { ZONES, START_ZONE } from './world/index.js';
import { NavGrid, resolveCollision } from './engine/nav.js';
import { makeHero, loadHeroes, normalizeHero } from './heroes.js';
import { mat } from './engine/kit.js';
import { WEAPONS, RARITY, buildWeapon, makePickup, weaponIcon, Trail, Sparks, PICKUP_LINES } from './weapons.js';
import { spawnZoneEnemies, zoneEnemyTypes, loadEnemyType, Enemy } from './enemies.js';
import { makeGlogg, ITEMS, ITEM_RARITY, HEAL_DROPS, junkFor, itemIcon, makeItemDrop, TROPHIES, trophyId, makeCoins, sellPrice, WEAPON_PRICE, weaponSellPrice } from './loot.js';
import { spawnZoneNpcs, loadNpcType, NPC_TYPES } from './npcs.js';
import { Viewmodel, VM_LAYER } from './viewmodel.js';

// ---------- renderer / scene / camera ----------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.5, 200);
// Diablo-ish isometric view. Yaw can be rotated with right-drag or Q/E.
const CAM_DIST = 18.4, CAM_HEIGHT = 17;
let camYaw = Math.PI / 4, camYawTarget = camYaw;
const CAM_OFFSET = new THREE.Vector3();
function updateCamOffset() { CAM_OFFSET.set(Math.sin(camYaw) * CAM_DIST, CAM_HEIGHT, Math.cos(camYaw) * CAM_DIST); }
updateCamOffset();
let zoom = 1;
const camTarget = new THREE.Vector3();
const ZOOM_MIN = 0.55, ZOOM_MAX = 1.6, ISO_FOV = 32, FP_FOV = 72, ISO_NEAR = 0.5, FP_NEAR = 0.08;
// First person: scroll in past the closest zoom (or press V) to dive into the hero's head.
// yaw/pitch are the look direction (forward = sin/cos of yaw, like player.rot); blend eases 0 (iso) to 1 (eyes).
const fp = { on: false, blend: 0, yaw: 0, pitch: -0.12, eyeY: 1.8, pushes: 0, noLock: false, hiddenOn: null };

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- HUD ----------
const $ = (id) => document.getElementById(id);
const hud = { zone: $('zone-name'), tip: $('tooltip'), bubble: $('bubble'), fade: $('fade'), card: $('card'),
  cardTrack: $('card-track'), cardTitle: $('card-title'), cardSub: $('card-sub'), doorlist: $('doorlist'), swap: $('swap-btn'),
  hotbar: $('hotbar'), loot: $('loot'), inv: $('inventory'), invBtn: $('inv-btn'),
  orb: $('orb'), orbFill: $('orb-fill'), orbText: $('orb-text'), lvl: $('lvl'), xp: $('xp'), quaff: $('quaff'), wallet: $('wallet'), shop: $('shop'), foe: $('foe'), nums: $('nums'), hurt: $('hurt') };

// ---------- state ----------
const built = new Map(); // zone id -> built zone (cached)
let zone = null; // current built zone
let nav = null;
let hero = null; let heroKind = 'max';
const player = { pos: new THREE.Vector3(), rot: 0, path: [], transitioning: false, hp: 100, maxHp: 100, alive: true, lastHurt: -99, target: null, kills: 0 };
const keys = new Set();
const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.38, 20), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.8 }));
marker.rotation.x = -Math.PI / 2; marker.visible = false;
// Diablo-style light radius that follows the hero
const heroLight = new THREE.PointLight(0xffd8a8, 9, 10, 1.4);
heroLight.layers.enable(VM_LAYER); // lights reach the first-person arms too (they render on their own layer)
scene.add(heroLight);
// first person: your own arms and the equipped weapon, drawn over the world
const vm = new Viewmodel(scene);
const lightVm = (o) => o.traverse((x) => { if (x.isLight) x.layers.enable(VM_LAYER); });
const timer = new THREE.Timer();
const clock = { get elapsedTime() { return timer.getElapsed(); } };
let bubbleUntil = 0, nextIdleLine = 12;

// ---------- weapons: inventory, pickups, swings ----------
// Collected weapons are shared by both heroes and remembered between visits (?fresh forgets them).
const SAVE_KEY = 'joy.weapons.v1';
const SIGNATURE = { max: 'fists', kandy: 'whip' };
const inv = (() => {
  const def = { owned: [], equipped: {}, dropped: {}, bag: [], trophies: [], kr: 0, sold: [] };
  if (new URLSearchParams(location.search).has('fresh')) return def;
  try { const v = JSON.parse(localStorage.getItem(SAVE_KEY)); if (v && Array.isArray(v.owned)) return { ...def, ...v, owned: v.owned.filter((id) => WEAPONS[id]), dropped: v.dropped || {}, bag: (v.bag || []).filter((s) => ITEMS[s.id] && s.n > 0), trophies: (v.trophies || []).filter((b) => TROPHIES[b]), kr: Math.max(0, v.kr | 0), sold: (v.sold || []).filter((id) => WEAPONS[id] && !(v.owned || []).includes(id)) }; } catch { /* ignore */ }
  return def;
})();
const saveInv = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(inv)); } catch { /* private mode */ } };
const slots = () => [SIGNATURE[heroKind], ...inv.owned];

// ---------- experience and levels ----------
// Kills give XP (the monster's max health, doubled for champions). Each level only raises max
// health for now. Shared by both heroes, like the bag. Saved in joy.level.v1 (?fresh forgets it).
const LEVEL_KEY = 'joy.level.v1', MAX_LEVEL = 50, HP_PER_LEVEL = 12;
const prog = (() => {
  const def = { xp: 0, level: 1 };
  if (new URLSearchParams(location.search).has('fresh')) return def;
  try { const v = JSON.parse(localStorage.getItem(LEVEL_KEY)); if (v && v.level >= 1) return { ...def, ...v }; } catch { /* ignore */ }
  return def;
})();
const saveProg = () => { try { localStorage.setItem(LEVEL_KEY, JSON.stringify(prog)); } catch { /* private mode */ } };
const xpToNext = (lvl) => Math.round(60 * Math.pow(lvl, 1.5)); // XP from level lvl to lvl+1
const maxHpFor = (lvl) => 100 + (lvl - 1) * HP_PER_LEVEL;
const xpFor = (e) => Math.round(e.maxHp * (e.champion ? 2 : 1));
function renderXp() {
  const need = xpToNext(prog.level), maxed = prog.level >= MAX_LEVEL;
  hud.lvl.textContent = prog.level;
  hud.xp.querySelector('i').style.width = (maxed ? 100 : 100 * prog.xp / need) + '%';
  hud.xp.querySelector('span').textContent = maxed ? `Level ${prog.level} · maxed out, you absolute unit` : `Level ${prog.level} · ${prog.xp} / ${need} XP`;
}
const LEVEL_LINES = {
  max: ['I feel... slightly less hungover.', 'More health. More glögg capacity.', 'DING. Mom would still be disappointed.', 'Stronger, harder, drunker.'],
  kandy: ['Mmm. I can take more now.', 'Level up. Somebody is getting punished.', 'Harder to break. Good.', 'DING. Bow down.'],
};
function gainXp(n, at) {
  if (prog.level >= MAX_LEVEL) return;
  prog.xp += n;
  floatText(`+${n} XP`, at, { cls: 'xp', y: 2.9, life: 1.2 });
  let ups = 0;
  while (prog.level < MAX_LEVEL && prog.xp >= xpToNext(prog.level)) { prog.xp -= xpToNext(prog.level); prog.level++; ups++; }
  if (prog.level >= MAX_LEVEL) prog.xp = 0;
  if (ups) {
    player.maxHp = maxHpFor(prog.level); player.hp = player.maxHp; renderOrb();
    sparks.burst(tmp.copy(player.pos).setY(1.2), 'confetti', 50);
    sparks.burst(tmp.copy(player.pos).setY(0.3), 'sparks', 30);
    hud.orb.classList.remove('ding'); void hud.orb.offsetWidth; hud.orb.classList.add('ding');
    banner('Level up', `Level ${prog.level}`, `+${HP_PER_LEVEL * ups} max health. Fully healed. Still nobody's favourite.`, '#ffe04a');
    setTimeout(() => say(pick(LEVEL_LINES[heroKind] || LEVEL_LINES.max), 2.5), 600);
  }
  saveProg(); renderXp();
  if (invOpen) renderInventory();
}

// ---------- the bag: junk and healing items, in stacks ----------
const bagFree = () => BAG_CELLS - slots().length - inv.bag.length;
function addItem(id, n = 1) {
  const s = inv.bag.find((o) => o.id === id);
  if (s) s.n += n; else { if (bagFree() <= 0) return false; inv.bag.push({ id, n }); }
  saveInv(); renderQuaff(); renderInventory();
  return true;
}
function takeItem(id) {
  const s = inv.bag.find((o) => o.id === id); if (!s) return false;
  if (--s.n <= 0) inv.bag = inv.bag.filter((o) => o !== s);
  saveInv(); renderQuaff(); return true;
}
const HEAL_LINES = {
  glogg: ['Glögg!', 'Ahh. Hot wine, cold heart.', 'That one had a raisin in it.', 'Medicinal.'],
  meatballs: ['Cold meatballs. Breakfast of champions.', 'Mmm, fridge-flavoured.'],
  herring: ['The herring fights back. I win.', 'Tastes like the harbour. Lovely.'],
  brandybutter: ['Straight from the tub. No shame.', 'Butter and booze. A balanced diet.'],
  snaps: ['HELAN GÅR!', 'Burns all the way down. Perfect.'],
  ham: ['I ate the whole ham. Bone included.', 'Nobody tell mom about the ham.'],
};
function useItem(id) {
  const it = ITEMS[id];
  if (!it || !player.alive) return;
  if (it.kind !== 'heal') { say(pick(['What am I supposed to do with that?', 'Not even I would eat that.', 'Fat Lasse might buy it. He buys anything.']), 2); return; }
  if (player.hp >= player.maxHp) { say(pick(['Not thirsty. Yet.', "I'm fine. Save it.", 'Full health. Full of something, anyway.']), 1.8); return; }
  if (!takeItem(id)) return;
  const heal = Math.round(player.maxHp * it.heal);
  player.hp = Math.min(player.maxHp, player.hp + heal); renderOrb();
  floatText('+' + heal, player.pos, { cls: 'heal', y: 2.4 });
  sparks.burst(tmp.copy(player.pos).setY(1.2), 'glogg', 16);
  say(pick(HEAL_LINES[id] || HEAL_LINES.glogg), 1.8);
  renderInventory();
}
// F / the flask button: eat whatever heals closest to what's missing, without wasting a ham on a scratch
function quickHeal() {
  const heals = inv.bag.filter((s) => ITEMS[s.id].kind === 'heal');
  if (!heals.length) { say(pick(['Out of glögg. This is a crisis.', 'Nothing to drink. NOTHING.']), 2); return; }
  const missing = (player.maxHp - player.hp) / player.maxHp;
  const best = heals.map((s) => ITEMS[s.id]).sort((a, b) => Math.abs(a.heal - missing) - Math.abs(b.heal - missing))[0];
  useItem(best.id);
}
function throwAway(id) {
  if (!takeItem(id)) return;
  say(pick(['Into the snow with you.', 'Good riddance.', "Mom can find that behind the sofa in March."]), 1.8);
  if (invSel === 'item:' + id && !inv.bag.find((o) => o.id === id)) invSel = null;
  renderInventory();
}
function renderQuaff() {
  const n = inv.bag.reduce((a, s) => a + (ITEMS[s.id].kind === 'heal' ? s.n : 0), 0);
  hud.quaff.querySelector('b').textContent = n;
  hud.quaff.classList.toggle('empty', !n);
}
hud.quaff.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); quickHeal(); });
const trail = new Trail(0xffffff); scene.add(trail.mesh);
const sparks = new Sparks(); scene.add(sparks.group);
let swing = null, combo = 0, shake = 0;
const tipP = new THREE.Vector3(), gripP = new THREE.Vector3();

function equip(id, { quiet = false } = {}) {
  if (!hero || !slots().includes(id)) return;
  hero.equip(id, id === 'fists' || id === 'whip' ? null : buildWeapon(id));
  inv.equipped[heroKind] = id; saveInv();
  trail.mat.uniforms.color.value.setHex(RARITY[WEAPONS[id].rarity].hex);
  swing = null; trail.on = false;
  renderHotbar(); renderInventory();
  if (!quiet) say(WEAPONS[id].name + '.', 1.6);
}
function cycleWeapon(step) { const s = slots(); equip(s[(s.indexOf(hero.weapon) + step + s.length) % s.length]); }

function renderHotbar() {
  const s = slots();
  hud.hotbar.innerHTML = s.map((id, i) => {
    const w = WEAPONS[id], r = RARITY[w.rarity];
    return `<button class="slot${id === hero.weapon ? ' on' : ''}" data-id="${id}" style="--rc:${r.color}">
      <img src="${weaponIcon(renderer, id)}" alt=""><b>${i < 9 ? i + 1 : ''}</b>
      <span class="tip"><em style="color:${r.color}">${w.name}</em><i>${r.label} weapon</i>
      Damage ${w.dmg[0]}-${w.dmg[1]} · Speed ${w.speed.toFixed(2)} · Reach ${w.reach} m<q>${w.desc}</q></span></button>`;
  }).join('');
}
hud.hotbar.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('.slot'); if (b) { ev.stopPropagation(); equip(b.dataset.id); } });

// Where each weapon lies until someone picks it up: its spot in a zone's def.loot, or wherever
// it was dropped from the inventory (inv.dropped). Pickup objects move between zone groups.
const LOOT_HOME = {};
for (const [zid, d] of Object.entries(ZONES)) for (const l of d.loot || []) LOOT_HOME[l.id] = { zone: zid, x: l.x, z: l.z, snap: true };
const pickupObjs = new Map();
function zonePickups(z) {
  const zid = z.def.id;
  let grid = null;
  z.pickups = [];
  for (const id of Object.keys(WEAPONS)) {
    const at = inv.dropped[id] || LOOT_HOME[id];
    if (inv.owned.includes(id) || inv.sold.includes(id) || !at || at.zone !== zid) continue;
    let x = at.x, zz = at.z;
    if (at.snap) { // keep it out of furniture
      grid ||= new NavGrid(z.bounds, z.colliders);
      const c = grid.nearestFree(...grid.toCell(x, zz)); if (c) ({ x, z: zz } = grid.center(c[0], c[1]));
    }
    if (!pickupObjs.has(id)) pickupObjs.set(id, makePickup(id));
    const p = pickupObjs.get(id);
    p.position.set(x, 0, zz); p.visible = true; z.group.add(p); z.pickups.push(p);
  }
  for (const p of pickupObjs.values()) if (p.parent === z.group && !z.pickups.includes(p)) p.removeFromParent();
  return z.pickups;
}
function collect(p) {
  const id = p.userData.id;
  if (inv.owned.includes(id)) return;
  p.visible = false; p.removeFromParent(); zone.pickups = zone.pickups.filter((o) => o !== p);
  delete inv.dropped[id];
  inv.owned.push(id); saveInv();
  sparks.burst(p.position.clone().setY(0.8), 'confetti', 30);
  const w = WEAPONS[id], r = RARITY[w.rarity];
  hud.loot.innerHTML = `<small>You found</small><b style="color:${r.color}">${w.name}</b><i>${r.label} weapon · Damage ${w.dmg[0]}-${w.dmg[1]}</i><q>${w.desc}</q>`;
  hud.loot.classList.remove('show'); void hud.loot.offsetWidth; hud.loot.classList.add('show');
  clearTimeout(collect.t); collect.t = setTimeout(() => hud.loot.classList.remove('show'), 4200);
  equip(id, { quiet: true });
  const lines = PICKUP_LINES[heroKind] || PICKUP_LINES.max;
  say(pick(lines[id] || lines.any), 3);
  renderInventory();
}
// put a weapon from the inventory down on the floor in front of the hero
function dropWeapon(id) {
  if (!inv.owned.includes(id) || player.transitioning) return;
  inv.owned = inv.owned.filter((o) => o !== id);
  const ax = player.pos.x + Math.sin(player.rot) * 1.1, az = player.pos.z + Math.cos(player.rot) * 1.1;
  const c = nav.nearestFree(...nav.toCell(ax, az)); const at = c ? nav.center(c[0], c[1]) : { x: player.pos.x, z: player.pos.z };
  inv.dropped[id] = { zone: zone.def.id, x: at.x, z: at.z };
  for (const k of Object.keys(inv.equipped)) if (inv.equipped[k] === id) delete inv.equipped[k];
  saveInv();
  zonePickups(zone);
  const p = pickupObjs.get(id); if (p) p.userData.armed = false; // don't grab it straight back
  if (hero.weapon === id) equip(SIGNATURE[heroKind], { quiet: true }); else renderHotbar();
  say(pick(['Fine. Somebody else can have it.', 'Dropped it. On purpose.', 'Mom can trip over it.']), 2);
  renderInventory();
}
function enemyAt() {
  const boxes = (zone?.enemies || []).filter((e) => e.alive).map((e) => e.hitbox);
  if (!boxes.length) return null;
  const hits = raycaster.intersectObjects(boxes, false);
  return hits.length ? hits[0].object.userData.enemy : null;
}
function pickupAt() {
  const vis = [...(zone?.pickups || []).filter((p) => p.visible), ...(zone?.items || [])];
  if (!vis.length) return null;
  const hits = raycaster.intersectObjects(vis, true);
  if (!hits.length) return null;
  let o = hits[0].object; while (o && !o.name.startsWith('pickup:') && !o.name.startsWith('item:')) o = o.parent;
  return o;
}

// ---------- the inventory screen (I) ----------
// Left: what the hero is holding, plus slots for gear that doesn't exist yet. Right: the bag.
// Click an item to equip it, drag it to rearrange (the order is the belt order, keys 1-9),
// right-click it or drag it off the panel to drop it on the floor.
let invOpen = false, invSel = null;
const BAG_CELLS = 24;
function toggleInventory(open = !invOpen) {
  invOpen = open; hud.inv.classList.toggle('show', invOpen);
  if (invOpen) { invSel = hero.weapon; renderInventory(); }
}
const statRow = (label, v, cmp, fmt = (x) => x) => {
  const d = cmp == null ? '' : v > cmp ? `<span class="up">+${fmt(+(v - cmp).toFixed(2))}</span>` : v < cmp ? `<span class="down">${fmt(+(v - cmp).toFixed(2))}</span>` : '';
  return `<tr><td>${label}</td><td>${fmt(v)} ${d}</td></tr>`;
};
function stuffDetail(id) {
  const it = ITEMS[id], r = ITEM_RARITY[it.rarity], s = inv.bag.find((o) => o.id === id);
  const heal = it.kind === 'heal' ? `<table><tr><td>Heals</td><td>${Math.round(player.maxHp * it.heal)} (${Math.round(it.heal * 100)}%)</td></tr><tr><td>Carrying</td><td>${s?.n || 0}</td></tr></table>` : `<table><tr><td>Carrying</td><td>${s?.n || 0}</td></tr><tr><td>Lasse pays</td><td>${sellPrice(it)} kr each</td></tr></table>`;
  return `<h3 style="color:${r.color}">${it.name}</h3><div class="kind">${it.kind === 'heal' ? `${r.label} · healing` : 'Junk'}</div>${heal}<q>${it.desc}</q>
    <div class="btns">${it.kind === 'heal' ? `<button data-act="use" data-item="${id}">Eat / drink</button>` : ''}<button data-act="toss" data-item="${id}">Throw away</button></div>`;
}
function itemDetail(id) {
  if (!id) return '<p class="hint">Hover or click something in the bag.</p>';
  if (id.startsWith('item:')) return stuffDetail(id.slice(5));
  const w = WEAPONS[id], r = RARITY[w.rarity], cur = id === hero.weapon ? null : WEAPONS[hero.weapon];
  const avg = (x) => (x.dmg[0] + x.dmg[1]) / 2;
  return `<h3 style="color:${r.color}">${w.name}</h3><div class="kind">${r.label} weapon${id === SIGNATURE[heroKind] ? ' · signature' : ''}${id === hero.weapon ? ' · equipped' : ''}</div>
    <table>${statRow('Damage', avg(w), cur && avg(cur), (x) => (x === avg(w) ? `${w.dmg[0]}-${w.dmg[1]}` : x))}${statRow('Speed', w.speed, cur?.speed)}${statRow('Reach', w.reach, cur?.reach, (x) => x + ' m')}${statRow('Arc', w.arc, cur?.arc, (x) => x + '°')}</table>
    <q>${w.desc}</q>
    <div class="btns">${id === hero.weapon ? '' : `<button data-act="equip" data-id="${id}">Equip</button>`}${inv.owned.includes(id) ? `<button data-act="drop" data-id="${id}">Drop</button>` : ''}</div>`;
}
function renderInventory() {
  if (!invOpen || !hero) return;
  const s = slots(), eq = WEAPONS[hero.weapon];
  const cell = (id, i) => {
    if (!id) return `<div class="cell" data-i="${i}"></div>`;
    const r = RARITY[WEAPONS[id].rarity];
    return `<div class="cell item${id === hero.weapon ? ' on' : ''}${id === invSel ? ' sel' : ''}${id === SIGNATURE[heroKind] ? ' sig' : ''}" data-i="${i}" data-id="${id}" style="--rc:${r.color}">
      <img src="${weaponIcon(renderer, id)}" alt="" draggable="false">${i < 9 ? `<b>${i + 1}</b>` : ''}</div>`;
  };
  const stuff = (s, i) => {
    const it = ITEMS[s.id], r = ITEM_RARITY[it.rarity];
    return `<div class="cell stuff${'item:' + s.id === invSel ? ' sel' : ''}" data-i="${i}" data-item="${s.id}" style="--rc:${r.color}">
      <img src="${itemIcon(s.id)}" alt="" draggable="false">${s.n > 1 ? `<u>${s.n}</u>` : ''}</div>`;
  };
  const need = xpToNext(prog.level);
  hud.inv.querySelector('.doll').innerHTML = `
    <div class="who">${hero.name}</div>
    <div class="stats">Level <b>${prog.level}</b> · Health <b>${Math.ceil(player.hp)} / ${player.maxHp}</b>
      <div class="xpbar"><i style="width:${prog.level >= MAX_LEVEL ? 100 : 100 * prog.xp / need}%"></i></div>
      <small>${prog.level >= MAX_LEVEL ? 'Max level' : `${prog.xp} / ${need} XP to level ${prog.level + 1}`} · Kills this session: ${player.kills}</small></div>
    <div class="gear">
      <div class="gslot hat"><span>Head</span><em>Santa hat (welded on)</em></div>
      <div class="gslot weapon" style="--rc:${RARITY[eq.rarity].color}"><span>Right fist</span><img src="${weaponIcon(renderer, hero.weapon)}" alt=""><em style="color:${RARITY[eq.rarity].color}">${eq.name}</em></div>
      <div class="gslot off"><span>Left fist</span><em>${heroKind === 'max' ? 'Reserved for glögg' : 'Reserved for your leash'}</em></div>
      <div class="gslot body"><span>Body</span><em>Nothing better yet</em></div>
      <div class="gslot trinket"><span>Trinket</span><em>Nothing yet</em></div>
    </div>
    <div class="found">Kronor: <b class="kr">${inv.kr} kr</b></div>
    <div class="found">Weapons found: ${inv.owned.length} / ${Object.keys(WEAPONS).length - 2}</div>
    <div class="trophies"><span>Boss trophies ${inv.trophies.length} / ${Object.keys(TROPHIES).length}</span>${Object.entries(TROPHIES).map(([b, t]) => inv.trophies.includes(b)
      ? `<img src="${itemIcon('trophy_' + b)}" title="${t.name}: ${t.desc.replace(/"/g, '&quot;')}" alt="">` : `<i title="Dropped by ${t.boss}">?</i>`).join('')}</div>`;
  const n = Math.max(BAG_CELLS, s.length + inv.bag.length);
  hud.inv.querySelector('.bag').innerHTML = Array.from({ length: n }, (_, i) => (i < s.length ? cell(s[i], i) : inv.bag[i - s.length] ? stuff(inv.bag[i - s.length], i) : cell(null, i))).join('');
  hud.inv.querySelector('.detail').innerHTML = itemDetail(invSel);
}
{
  const panel = hud.inv; let drag = null;
  const cellAt = (x, y) => document.elementsFromPoint(x, y).find((e) => e.classList?.contains('cell'));
  panel.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    const c = ev.target.closest('.cell.item'); if (c) dropWeapon(c.dataset.id);
    const st = ev.target.closest('.cell.stuff'); if (st) { const it = ITEMS[st.dataset.item]; if (it.kind === 'heal') useItem(it.id); else throwAway(it.id); }
  });
  const key = (c) => (c.dataset.item ? 'item:' + c.dataset.item : c.dataset.id);
  panel.addEventListener('pointerover', (ev) => { const c = ev.target.closest('.cell.item, .cell.stuff'); if (c && !drag) panel.querySelector('.detail').innerHTML = itemDetail(key(c)); });
  panel.addEventListener('pointerout', (ev) => { if (ev.target.closest('.cell.item, .cell.stuff') && !drag) panel.querySelector('.detail').innerHTML = itemDetail(invSel); });
  panel.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-act]');
    if (b) {
      const a = b.dataset.act;
      if (a === 'equip') equip(b.dataset.id); else if (a === 'drop') dropWeapon(b.dataset.id);
      else if (a === 'use') useItem(b.dataset.item); else if (a === 'toss') throwAway(b.dataset.item);
      return;
    }
    const st = ev.target.closest('.cell.stuff');
    if (st) { invSel = 'item:' + st.dataset.item; renderInventory(); return; }
    if (ev.target.closest('.close')) toggleInventory(false);
  });
  panel.addEventListener('pointerdown', (ev) => {
    ev.stopPropagation();
    const c = ev.target.closest('.cell.item');
    if (!c || ev.button !== 0) return;
    drag = { id: c.dataset.id, x: ev.clientX, y: ev.clientY, ghost: null };
  });
  window.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 6) {
      drag.ghost = document.createElement('img'); drag.ghost.className = 'drag-ghost'; drag.ghost.src = weaponIcon(renderer, drag.id); document.body.appendChild(drag.ghost);
    }
    if (drag.ghost) { drag.ghost.style.left = ev.clientX + 'px'; drag.ghost.style.top = ev.clientY + 'px'; }
  });
  window.addEventListener('pointerup', (ev) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.ghost) { invSel = d.id; equip(d.id); return; } // a plain click equips
    d.ghost.remove();
    const target = cellAt(ev.clientX, ev.clientY);
    if (target && inv.owned.includes(d.id)) { // rearrange (the signature weapon stays in slot 1)
      const to = Math.max(0, Math.min(inv.owned.length - 1, +target.dataset.i - 1));
      inv.owned = inv.owned.filter((o) => o !== d.id); inv.owned.splice(to, 0, d.id); saveInv();
      renderHotbar(); renderInventory();
    } else if (!panel.contains(document.elementFromPoint(ev.clientX, ev.clientY))) dropWeapon(d.id); // dragged off the panel
  });
}
hud.invBtn.addEventListener('click', () => toggleInventory());

// Space: swing the equipped weapon at whatever is in zone.hittables (the zone's live monsters).
function attack() {
  if (hero.busy || !player.alive) return;
  const w = WEAPONS[hero.weapon] || WEAPONS.fists;
  // turn toward the nearest monster in range (or the clicked one), so swings land
  const t = fp.on ? null : player.target?.alive ? player.target : nearestEnemy(w.reach + 1.2);
  if (t) player.rot = Math.atan2(t.pos.x - player.pos.x, t.pos.z - player.pos.z);
  const clip = w.clips[combo++ % w.clips.length];
  const dur = hero.play(clip, w.speed);
  swing = { t: 0, dur, w, hit: false, clip };
}
function updateSwing(dt) {
  sparks.update(dt);
  if (swing) {
    swing.t += dt;
    const f = swing.t / swing.dur, w = swing.w;
    const src = vm.visible ? vm : hero; // in first person the trail follows the weapon in your hand
    trail.on = hero.weapon !== 'fists' && f > 0.18 && f < 0.62;
    if (trail.on) { src.gripWorld(gripP); src.tipWorld(tipP); trail.push(gripP.lerp(tipP, 0.35), tipP); }
    if (!swing.hit && f > 0.42) {
      swing.hit = true;
      if (vm.visible) tipP.copy(camera.position).addScaledVector(camera.getWorldDirection(gripP), Math.min(w.reach, 1.5)).y -= 0.3; // where it lands, in front of you
      else hero.tipWorld(tipP);
      const dir = new THREE.Vector3(Math.sin(player.rot), 0, Math.cos(player.rot));
      sparks.burst(tipP, w.fx, w.heavy ? 26 : 14, dir);
      if (w.heavy) shake = Math.max(shake, 0.12);
      strike(w, dir);
    }
    if (f >= 1) { swing = null; trail.on = false; }
  }
  trail.update(dt);
}
function strike(w, dir) {
  const dmg = w.dmg[0] + Math.floor(Math.random() * (w.dmg[1] - w.dmg[0] + 1));
  const cosArc = Math.cos((w.arc / 2) * Math.PI / 180);
  for (const h of zone.hittables || []) {
    const d = new THREE.Vector3(h.pos.x - player.pos.x, 0, h.pos.z - player.pos.z);
    const dist = d.length();
    if (dist - (h.radius || 0.4) > w.reach) continue;
    if (dist > 0.3 && d.normalize().dot(dir) < cosArc) continue;
    h.onHit?.(dmg, dir, w, combat);
  }
}

// ---------- monsters, health and dying ----------
const RESPAWN_AFTER = 90; // seconds: a cleared zone fills up again if you come back later
function nearestEnemy(range) {
  let best = null, bd = range;
  for (const e of zone?.enemies || []) {
    if (!e.alive) continue;
    const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) - e.radius;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
async function populate(z) {
  if (z.populating) return;
  const now = clock.elapsedTime;
  const cleared = z.enemies?.length && z.enemies.every((e) => !e.alive);
  if (z.enemies && !(cleared && now - (z.clearedAt ?? now) > RESPAWN_AFTER)) return;
  for (const e of z.enemies || []) e.root.removeFromParent();
  z.enemies = []; z.hittables = []; z.clearedAt = null;
  if (!zoneEnemyTypes(z.def).length) return;
  z.populating = true;
  try {
    const list = await spawnZoneEnemies(z, new NavGrid(z.bounds, z.colliders), (z.seed = (z.seed || 7) + 13));
    z.enemies = list; z.hittables = list;
    for (const e of list) z.group.add(e.root);
  } finally { z.populating = false; }
}
// warm the model cache for every zone while the player is busy walking about
async function prefetchEnemies() {
  // the weapons' inventory icons first (cheap), so the first pickup of each doesn't stall on shader compiles and a GPU read-back
  for (const id of Object.keys(WEAPONS)) { weaponIcon(renderer, id); await wait(60); }
  for (const id of Object.keys(NPC_TYPES)) { await loadNpcType(id).catch(() => {}); await wait(150); }
  for (const d of Object.values(ZONES)) for (const id of zoneEnemyTypes(d)) { await loadEnemyType(id).catch(() => {}); await wait(150); }
}

// floating numbers / words over heads
const nums = [];
function floatText(text, pos, { cls = '', y = 2.2, life = 0.9, follow = null } = {}) {
  const el = document.createElement('div'); el.className = 'num ' + cls; el.textContent = text; hud.nums.appendChild(el);
  nums.push({ el, p: new THREE.Vector3(pos.x + (follow ? 0 : (Math.random() - 0.5) * 0.4), y, pos.z), t: 0, life, follow });
  return el;
}
function updateNums(dt) {
  for (let i = nums.length - 1; i >= 0; i--) {
    const n = nums[i]; n.t += dt;
    if (n.follow) { n.p.x = n.follow.pos.x; n.p.z = n.follow.pos.z; n.p.y += dt * 0.08; } else n.p.y += dt * 1.1; // speech stays over its speaker
    if (n.t > n.life || !n.el.isConnected) { n.el.remove(); nums.splice(i, 1); continue; }
    tmp.copy(n.p).project(camera);
    if (tmp.z > 1) { n.el.style.opacity = 0; continue; } // behind the camera (first person)
    n.el.style.transform = `translate(${((tmp.x + 1) / 2) * window.innerWidth}px, ${((1 - tmp.y) / 2) * window.innerHeight}px) translate(-50%, -50%)`;
    n.el.style.opacity = Math.min(1, (n.life - n.t) * 4);
  }
}
// Diablo-style name and health bar at the top for the monster under the cursor or last hit
let foeShown = null, foeUntil = 0;
function showFoe(e, secs = 2.5) { foeShown = e; foeUntil = clock.elapsedTime + secs; }
function updateFoe() {
  const e = foeShown;
  if (!e || clock.elapsedTime > foeUntil || e.gone) { hud.foe.style.display = 'none'; return; }
  hud.foe.style.display = 'block';
  hud.foe.classList.toggle('champ', e.champion);
  hud.foe.querySelector('b').textContent = e.name;
  hud.foe.querySelector('i').style.width = (100 * Math.max(0, e.hp) / e.maxHp) + '%';
  hud.foe.querySelector('small').textContent = e.alive ? (e.champion ? 'Champion · ' : '') + `${Math.ceil(e.hp)} / ${e.maxHp}` : 'Dead. Merry Christmas.';
}
function renderOrb() {
  const f = Math.max(0, player.hp / player.maxHp);
  hud.orbFill.style.height = (f * 100) + '%';
  hud.orbText.textContent = `${Math.ceil(Math.max(0, player.hp))} / ${player.maxHp}`;
  hud.orb.classList.toggle('low', f < 0.3);
}
let lastTaunt = -99, lastOuch = -99;
const OUCH = {
  max: ['My fucking glögg belly!', 'Not the corpse paint!', 'OW. Merry Christmas to YOU too.', "That's going on the list."],
  kandy: ['Harder. No, wait.', 'You did NOT just touch me.', 'Ow. Rude.', "That's it, no safe word for you."],
};
const KILL_LINES = {
  max: ['Merry Christmas, motherfucker.', 'Everyone gets a punch in the face!', 'Here\'s a present, with all my love.', 'I\'m forgiving the whole damn place!', 'Checked it twice.'],
  kandy: ['Good boy.', 'Naughty list. Permanently.', 'Every naughty elf gets the whip tonight.', 'Next.', 'Who wants a present?'],
};
const combat = {
  onNpcHit(npc, line) {
    speak(npc, line, 'hurt');
    sparks.burst(tmp.copy(npc.pos).setY(1.1), 'blood', 8);
    if (npc.def.shop) { shopState.surcharge = Math.min(1, +(shopState.surcharge + 0.1).toFixed(2)); renderShop(); }
  },
  player, get nav() { return nav; }, get colliders() { return zone.colliders; }, get enemies() { return zone.enemies || []; },
  hitPlayer(dmg, from) {
    if (!player.alive || player.transitioning) return;
    player.hp -= dmg; player.lastHurt = clock.elapsedTime;
    floatText('-' + dmg, player.pos, { cls: 'hurt', y: 2.3 });
    sparks.burst(tmp.copy(player.pos).setY(1.3), 'blood', 10, new THREE.Vector3(Math.sin(from.rot), 0.3, Math.cos(from.rot)));
    hud.hurt.style.opacity = Math.min(0.9, 0.35 + dmg / 25);
    shake = Math.max(shake, 0.06 + dmg * 0.01);
    if (player.hp <= 0) { playerDies(from); return; }
    if (dmg >= player.maxHp * 0.08 && !hero.busy) hero.play('Hit_Chest', 1.6);
    if (clock.elapsedTime - lastOuch > 6 && Math.random() < 0.35) { lastOuch = clock.elapsedTime; say(pick(OUCH[heroKind]), 1.8); }
    renderOrb();
  },
  onDamage(e, dmg, dir, w) {
    floatText(String(dmg), e.pos, { cls: dmg >= e.maxHp * 0.3 || w?.heavy ? 'big' : '', y: e.def.h * 0.85 + (e.fam.fly ? 0.5 : 0) });
    sparks.burst(tmp.copy(e.pos).setY(e.def.h * 0.55 + e.pos.y), e.def.fx || 'blood', 8, dir);
    showFoe(e);
  },
  onDeath(e) {
    player.kills++;
    sparks.burst(tmp.copy(e.pos).setY(e.def.h * 0.5 + e.pos.y), e.def.fx || 'blood', e.champion ? 60 : 26);
    if (player.target === e) player.target = null;
    showFoe(e, 1.5);
    dropLoot(e);
    if (e.champion) {
      shake = Math.max(shake, 0.25);
      banner('Champion slain', e.name, pick(KILL_LINES[heroKind]));
    } else if (Math.random() < 0.25) say(pick(KILL_LINES[heroKind]), 2.2);
    if (zone.enemies.every((o) => !o.alive)) zone.clearedAt = clock.elapsedTime;
    if (e === krampus.active) finale();
    gainXp(xpFor(e), e.pos); // after the champion banner, so a level-up banner wins
  },
  onAggro(e) {
    if (clock.elapsedTime - lastTaunt < 3 || !e.def.lines || Math.random() > (e.champion ? 1 : 0.4)) return;
    lastTaunt = clock.elapsedTime;
    floatText(pick(e.def.lines), e.pos, { cls: 'taunt' + (e.champion ? ' champ' : ''), y: e.def.h + 0.4, life: 2.6 });
  },
};
function banner(top, title, sub, color = '#ff7a1a') {
  hud.loot.innerHTML = `<small>${top}</small><b style="color:${color}">${title}</b><q>${sub}</q>`;
  hud.loot.classList.remove('show'); void hud.loot.offsetWidth; hud.loot.classList.add('show');
  clearTimeout(collect.t); collect.t = setTimeout(() => hud.loot.classList.remove('show'), 3800);
}
// ---------- what monsters drop ----------
// Glögg mugs (drunk on the spot if you're hurt, otherwise into the bag), junk, healing items and
// now and then a weapon you haven't found yet. Champions always cough up a pile.
function freeSpot(x, z) { const c = nav.nearestFree(...nav.toCell(x, z)); return c ? nav.center(c[0], c[1]) : { x, z }; }
function scatter(e, i, n) { const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random(); const r = n > 1 ? 0.6 + Math.random() * 0.4 : 0.2; return freeSpot(e.pos.x + Math.cos(a) * r, e.pos.z + Math.sin(a) * r); }
function dropGlogg(x, z) {
  const at = freeSpot(x, z);
  const g = makeGlogg(); g.position.set(at.x, 0, at.z); zone.group.add(g);
  (zone.potions ||= []).push(g);
}
function dropItem(id, at) {
  const g = makeItemDrop(id); g.position.set(at.x, 0, at.z); g.userData.armed = true; zone.group.add(g);
  (zone.items ||= []).push(g);
}
function dropCoins(at, n) {
  const g = makeCoins(n); g.position.set(at.x, 0, at.z); g.userData.armed = true; zone.group.add(g);
  (zone.items ||= []).push(g);
}
function addKr(n) { inv.kr = Math.max(0, inv.kr + n); saveInv(); renderWallet(); }
function renderWallet() { hud.wallet.querySelector('b').textContent = inv.kr; }
function dropWeaponFrom(e, at) {
  // a weapon nobody owns that isn't already lying around in this zone
  const lying = new Set((zone.pickups || []).map((p) => p.userData.id));
  const pool = Object.keys(WEAPONS).filter((id) => !SIGNATURE_IDS.has(id) && !inv.owned.includes(id) && !inv.sold.includes(id) && !lying.has(id));
  if (!pool.length) return false;
  const id = pick(pool);
  inv.dropped[id] = { zone: zone.def.id, x: at.x, z: at.z }; saveInv();
  zonePickups(zone);
  floatText(`${WEAPONS[id].name}!`, at, { cls: 'drop', y: 1.8, life: 2.2 });
  return true;
}
const SIGNATURE_IDS = new Set(Object.values(SIGNATURE));
function dropLoot(e) {
  const drops = [];
  const junk = junkFor(zone.def.id);
  const tid = trophyId(e.def.id);
  if (tid && !inv.trophies.includes(e.def.id) && !(zone.items || []).some((g) => g.userData.id === tid)) drops.push(tid);
  if (e.def.id === 'krampus') drops.push('glogg', 'glogg', 'glogg', 'ham', 'ham', 'krampushorn', 'weapon');
  else if (e.champion) {
    drops.push('glogg', 'glogg', pick(['snaps', 'ham', 'ham']), pick(junk), pick(junk));
    if (Math.random() < 0.6) drops.push('weapon');
  } else {
    if (Math.random() < 0.3) drops.push('glogg');
    if (Math.random() < 0.45) drops.push(pick(junk));
    if (Math.random() < 0.14) drops.push(pick(HEAL_DROPS));
    if (Math.random() < 0.04) drops.push('weapon');
  }
  // kronor: most monsters carry a bit, bosses a lot
  if (e.champion || Math.random() < 0.6) drops.push('coins');
  drops.forEach((d, i) => {
    const at = scatter(e, i, drops.length);
    if (d === 'coins') dropCoins(at, Math.max(1, Math.round(e.maxHp * (e.champion ? 1.5 : 0.35) * (0.6 + Math.random() * 0.8))));
    else if (d === 'glogg') dropGlogg(at.x, at.z);
    else if (d === 'weapon') dropWeaponFrom(e, at);
    else dropItem(d, at);
  });
}
function collectTrophy(it) {
  if (!inv.trophies.includes(it.bossType)) inv.trophies.push(it.bossType);
  saveInv();
  const n = inv.trophies.length, all = Object.keys(TROPHIES).length;
  sparks.burst(tmp.copy(player.pos).setY(1), 'hellfire', 40);
  banner(`Boss trophy ${n} / ${all}`, it.name, n >= all ? 'You have them all. Take them to the altar on the town square. Something is waiting.' : it.desc, '#ff8a2a');
  setTimeout(() => say(n >= all ? pick(['That\'s all of them. Time to ruin Christmas properly.', 'Town square. Altar. Let\'s summon something stupid.']) : pick(['Ooh, a souvenir.', 'Going on the mantelpiece.', 'Another one for the altar.']), 2.6), 700);
  renderInventory();
}
// Weapons and good items on the floor glow with a light. Those lights are a fixed pool that stays in
// the scene and moves to the nearest loot: adding or removing a light makes three.js recompile
// every material in view, which is the hitch you'd get on every drop and every pickup.
const lootLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 4, 1.5); l.layers.enable(VM_LAYER); scene.add(l); return l; });
const _lootList = [];
function updateLootLights() {
  _lootList.length = 0;
  for (const g of zone.pickups || []) if (g.visible && g.parent && g.userData.glow) _lootList.push(g);
  for (const g of zone.items || []) if (g.parent && g.userData.glow) _lootList.push(g);
  const d2 = (g) => (g.position.x - player.pos.x) ** 2 + (g.position.z - player.pos.z) ** 2;
  _lootList.sort((a, b) => d2(a) - d2(b));
  lootLights.forEach((l, i) => {
    const g = _lootList[i];
    if (!g || d2(g) > 400) { l.intensity = 0; return; }
    const o = g.userData.glow;
    l.color.setHex(o.color); l.intensity = o.power; l.distance = o.dist;
    l.position.set(g.position.x, o.y, g.position.z);
  });
}
function updateItems(dt, t) {
  if (!zone.items?.length) return;
  for (const g of zone.items) {
    g.userData.update(dt, t);
    if (!player.alive || player.transitioning) continue;
    const dist = Math.hypot(g.position.x - player.pos.x, g.position.z - player.pos.z);
    if (!g.userData.armed) { if (dist > 1.2) g.userData.armed = true; continue; }
    if (dist < 0.75 && g.userData.coins) { // money never fills the bag
      g.userData.taken = true; g.removeFromParent(); addKr(g.userData.coins);
      floatText(`+${g.userData.coins} kr`, g.position, { cls: 'kr', y: 1.4, life: 1.4 });
      continue;
    }
    if (dist < 0.75) {
      const id = g.userData.id, it = ITEMS[id];
      if (it.kind === 'trophy') { g.userData.taken = true; g.removeFromParent(); collectTrophy(it); continue; }
      if (!addItem(id)) { g.userData.armed = false; say(pick(['My pockets are full of crap.', 'Bag is full. Throw some junk out.']), 2); continue; }
      g.userData.taken = true; g.removeFromParent();
      floatText(it.name, g.position, { cls: 'got ' + it.rarity, y: 1.4, life: 1.6 });
    }
  }
  zone.items = zone.items.filter((g) => !g.userData.taken);
}
function updatePotions(dt, t) {
  for (const g of zone.potions || []) {
    g.userData.update(dt, t);
    if (!player.alive || g.userData.taken) continue;
    const gd = Math.hypot(g.position.x - player.pos.x, g.position.z - player.pos.z);
    if (gd > 1.3) g.userData.full = false;
    if (gd < 0.8) {
      if (player.hp >= player.maxHp) { // not hurt: pocket it for later
        if (g.userData.full) continue; // bag was full last time; walk away and back
        if (!addItem('glogg')) { g.userData.full = true; continue; }
        g.userData.taken = true; g.removeFromParent();
        floatText(ITEMS.glogg.name, g.position, { cls: 'got common', y: 1.4, life: 1.6 });
        continue;
      }
      g.userData.taken = true; g.removeFromParent();
      const heal = Math.round(player.maxHp * 0.35);
      player.hp = Math.min(player.maxHp, player.hp + heal); renderOrb();
      floatText('+' + heal, player.pos, { cls: 'heal', y: 2.4 });
      sparks.burst(tmp.copy(player.pos).setY(1.2), 'glogg', 16);
      say(pick(['Glögg!', 'Ahh. Hot wine, cold heart.', 'That one had a raisin in it.', 'Medicinal.']), 1.6);
    }
  }
  if (zone.potions) zone.potions = zone.potions.filter((g) => !g.userData.taken);
}
// ---------- townsfolk and Fat Lasse's shop ----------
// Zones list their people in def.npcs (src/npcs.js). Click one to talk; Lasse opens the shop.
let npcChatAt = -99, lastNpcSaid = new Map();
function speak(npc, text, cls = '') {
  lastNpcSaid.get(npc)?.remove();
  const el = floatText(text, npc.pos, { cls: 'taunt npc ' + cls, y: npc.def.h + 0.45, life: Math.min(6, 2.2 + text.length / 22), follow: npc });
  lastNpcSaid.set(npc, el);
  if (shopOpen && npc === shopKeeper) hud.shop.querySelector('.says').textContent = `"${text}"`;
}
const npcCtx = {
  get player() { return player; }, get nav() { return nav; }, get colliders() { return zone.colliders; },
  get others() { return zone.npcs || []; }, get spots() { return zone.def.npcSpots; },
  canChat() { if (clock.elapsedTime - npcChatAt < 4 || player.transitioning || shopOpen) return false; npcChatAt = clock.elapsedTime; return true; },
  onNpcChat(npc, line) { speak(npc, line); },
};
async function populateNpcs(z) {
  if (z.npcs || z.npcsLoading || !z.def.npcs?.length) return;
  z.npcsLoading = true;
  try { z.npcs = await spawnZoneNpcs(z); for (const n of z.npcs) z.group.add(n.root); } finally { z.npcsLoading = false; }
}
function npcAt() {
  const boxes = (zone?.npcs || []).map((n) => n.hitbox);
  if (!boxes.length) return null;
  const hits = raycaster.intersectObjects(boxes, false);
  return hits.length ? hits[0].object.userData.npc : null;
}
const talkReach = (n) => (n.def.shop ? 2.5 : 1.9);
function walkToNpc(n) { const t = n.talkAt || zone.def.npcs?.find((d) => d.type === n.id)?.talkAt || n.pos; walkTo(t.x, t.z); }
function talkTo(n) {
  player.talkTo = null; player.path = []; marker.visible = false;
  player.rot = Math.atan2(n.pos.x - player.pos.x, n.pos.z - player.pos.z);
  speak(n, n.talk());
  if (n.def.shop) setTimeout(() => openShop(n), 350);
}

// The shop screen: Lasse's stuff on the left, yours on the right. Healing items never run out; his
// weapons are whatever you sold him plus a couple of fresh ones each visit. Hitting him costs you.
let shopOpen = false, shopSel = null, shopKeeper = null;
const shopState = { surcharge: 0, featured: [] };
function rollShopStock() {
  const pool = Object.keys(WEAPONS).filter((id) => !SIGNATURE_IDS.has(id) && WEAPONS[id].rarity !== 'unique' && !inv.owned.includes(id) && !inv.sold.includes(id) && !inv.dropped[id]);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  shopState.featured = pool.slice(0, 2); shopState.surcharge = 0;
}
const SHOP_HEALS = ['glogg', 'meatballs', 'herring', 'brandybutter', 'snaps', 'ham'];
const markup = (n) => Math.round(n * (1 + shopState.surcharge));
const buyPrice = (key) => markup(key.startsWith('item:') ? ITEMS[key.slice(5)].price : WEAPON_PRICE[WEAPONS[key].rarity]);
const sellValue = (key) => (key.startsWith('item:') ? sellPrice(ITEMS[key.slice(5)]) : weaponSellPrice(WEAPONS[key]));
function shopWeapons() { return [...inv.sold, ...shopState.featured.filter((id) => !inv.owned.includes(id) && !inv.sold.includes(id))].filter((id) => !inv.owned.includes(id)); }
const LASSE = {
  buy: ['Pleasure doing business. Mostly mine.', 'No refunds. Ever. Not even in death.', 'Enjoy. Try not to die before it digests.', 'Sold! To the idiot in the Santa hat.'],
  sell: ['I\'ll give you... that. Take it or I\'ll take it.', 'Lovely. Disgusting. Sold.', 'Somebody will buy this. Probably a priest.', 'Into the pile it goes.'],
  broke: ['You can\'t afford that. Go kill something and come back.', 'No money, no glögg. Those are the rules. I made them.', 'Your wallet is emptier than your mom\'s pride.'],
  full: ['Your bag is full of crap. Sell me some first.'],
  junk: ['All of it? Christ. Fine. Here.', 'A whole bag of filth. My favourite.'],
};
function openShop(n) {
  if (!n || Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z) > talkReach(n) + 1) return;
  shopKeeper = n; shopOpen = true; shopSel = null;
  if (invOpen) toggleInventory(false);
  hud.tip.style.display = 'none';
  hud.shop.querySelector('.says').textContent = '"What do you want? I\'m busy. Doing nothing. Expensively."';
  hud.shop.classList.add('show'); renderShop();
}
function closeShop() { shopOpen = false; hud.shop.classList.remove('show'); hud.tip.style.display = 'none'; }
function shopDetail(key, side) {
  if (!key) return '<p class="hint">Click something. Left side is his, right side is yours.</p>';
  const isItem = key.startsWith('item:'), id = isItem ? key.slice(5) : key;
  const price = side === 'buy' ? buyPrice(key) : sellValue(key);
  let head, body = '';
  if (isItem) {
    const it = ITEMS[id], r = ITEM_RARITY[it.rarity], s = inv.bag.find((o) => o.id === id);
    head = `<h3 style="color:${r.color}">${it.name}</h3><div class="kind">${it.kind === 'heal' ? `${r.label} · heals ${Math.round(it.heal * 100)}%` : 'Junk'} · you have ${s?.n || 0}</div>`;
    body = `<q>${it.desc}</q>`;
  } else {
    const w = WEAPONS[id], r = RARITY[w.rarity];
    head = `<h3 style="color:${r.color}">${w.name}</h3><div class="kind">${r.label} weapon · damage ${w.dmg[0]}-${w.dmg[1]} · reach ${w.reach} m</div>`;
    body = `<q>${w.desc}</q>`;
  }
  const btn = side === 'buy'
    ? `<button data-act="buy" data-key="${key}"${inv.kr < price ? ' class="no"' : ''}>Buy for ${price} kr</button>`
    : `<button data-act="sell" data-key="${key}">Sell for ${price} kr</button>${isItem && (inv.bag.find((o) => o.id === id)?.n || 0) > 1 ? `<button data-act="sellall" data-key="${key}">Sell all</button>` : ''}`;
  return `${head}<div class="price">${side === 'buy' ? 'He wants' : 'He pays'} <b>${price} kr</b>${side === 'buy' && shopState.surcharge ? ` <span class="down">(+${Math.round(shopState.surcharge * 100)}% assault surcharge)</span>` : ''}</div>${body}<div class="btns">${btn}</div>`;
}
function renderShop() {
  if (!shopOpen) return;
  const cell = (key, side) => {
    const isItem = key.startsWith('item:'), id = isItem ? key.slice(5) : key;
    const rc = isItem ? ITEM_RARITY[ITEMS[id].rarity].color : RARITY[WEAPONS[id].rarity].color;
    const n = isItem && side === 'sell' ? inv.bag.find((o) => o.id === id)?.n : 0;
    const price = side === 'buy' ? buyPrice(key) : sellValue(key);
    return `<div class="cell${shopSel?.key === key && shopSel.side === side ? ' sel' : ''}${side === 'buy' && inv.kr < price ? ' dear' : ''}" data-key="${key}" data-side="${side}" style="--rc:${rc}">
      <img src="${isItem ? itemIcon(id) : weaponIcon(renderer, id)}" alt="" draggable="false">${n > 1 ? `<u>${n}</u>` : ''}<s>${price}</s></div>`;
  };
  const buy = [...SHOP_HEALS.map((id) => 'item:' + id), ...shopWeapons()];
  const sell = [...inv.bag.map((st) => 'item:' + st.id), ...inv.owned];
  const junkTotal = inv.bag.reduce((a, st) => a + (ITEMS[st.id].kind === 'junk' ? sellPrice(ITEMS[st.id]) * st.n : 0), 0);
  hud.shop.querySelector('.wallet-line').innerHTML = `You have <b>${inv.kr} kr</b>${shopState.surcharge ? ` · <span class="down">assault surcharge +${Math.round(shopState.surcharge * 100)}%</span>` : ''}`;
  hud.shop.querySelector('.buy').innerHTML = buy.map((k) => cell(k, 'buy')).join('');
  hud.shop.querySelector('.sell').innerHTML = sell.length ? sell.map((k) => cell(k, 'sell')).join('') : '<p class="hint">Nothing to sell. Your signature weapon is not for sale. Neither are you. Yet.</p>';
  hud.shop.querySelector('.junkall').innerHTML = junkTotal ? `<button data-act="junk">Sell all junk for ${junkTotal} kr</button>` : '';
  hud.shop.querySelector('.detail').innerHTML = shopDetail(shopSel?.key, shopSel?.side);
}
function shopBuy(key) {
  const price = buyPrice(key);
  if (inv.kr < price) { speak(shopKeeper, pick(LASSE.broke)); return; }
  if (key.startsWith('item:')) {
    if (!addItem(key.slice(5))) { speak(shopKeeper, pick(LASSE.full)); return; }
  } else {
    if (bagFree() <= 0) { speak(shopKeeper, pick(LASSE.full)); return; }
    inv.owned.push(key); inv.sold = inv.sold.filter((o) => o !== key); delete inv.dropped[key];
    shopState.featured = shopState.featured.filter((o) => o !== key);
    renderHotbar(); shopSel = null;
  }
  addKr(-price); speak(shopKeeper, pick(LASSE.buy));
  sparks.burst(tmp.copy(player.pos).setY(1.2), 'confetti', 12);
  renderShop();
}
function shopSell(key, all = false) {
  if (key.startsWith('item:')) {
    const id = key.slice(5), st = inv.bag.find((o) => o.id === id); if (!st) return;
    const n = all ? st.n : 1;
    st.n -= n; if (st.n <= 0) { inv.bag = inv.bag.filter((o) => o !== st); shopSel = null; }
    saveInv(); renderQuaff(); addKr(sellPrice(ITEMS[id]) * n);
  } else {
    if (!inv.owned.includes(key)) return;
    inv.owned = inv.owned.filter((o) => o !== key); inv.sold = [key, ...inv.sold.filter((o) => o !== key)].slice(0, 6);
    for (const k of Object.keys(inv.equipped)) if (inv.equipped[k] === key) delete inv.equipped[k];
    if (hero.weapon === key) equip(SIGNATURE[heroKind], { quiet: true }); else renderHotbar();
    addKr(weaponSellPrice(WEAPONS[key])); shopSel = null;
  }
  speak(shopKeeper, pick(LASSE.sell));
  renderShop();
}
function shopSellJunk() {
  let total = 0;
  inv.bag = inv.bag.filter((st) => { if (ITEMS[st.id].kind !== 'junk') return true; total += sellPrice(ITEMS[st.id]) * st.n; return false; });
  if (!total) return;
  saveInv(); addKr(total); shopSel = null;
  speak(shopKeeper, pick(LASSE.junk));
  floatText(`+${total} kr`, player.pos, { cls: 'kr', y: 2.4, life: 1.6 });
  renderShop();
}
{
  const panel = hud.shop;
  panel.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  panel.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    const c = ev.target.closest('.cell[data-key]'); if (!c) return;
    if (c.dataset.side === 'buy') shopBuy(c.dataset.key); else shopSell(c.dataset.key);
  });
  panel.addEventListener('pointerover', (ev) => { const c = ev.target.closest('.cell[data-key]'); if (c) panel.querySelector('.detail').innerHTML = shopDetail(c.dataset.key, c.dataset.side); });
  panel.addEventListener('pointerout', (ev) => { if (ev.target.closest('.cell[data-key]')) panel.querySelector('.detail').innerHTML = shopDetail(shopSel?.key, shopSel?.side); });
  panel.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-act]');
    if (b) {
      const a = b.dataset.act;
      if (a === 'buy') shopBuy(b.dataset.key); else if (a === 'sell') shopSell(b.dataset.key); else if (a === 'sellall') shopSell(b.dataset.key, true); else if (a === 'junk') shopSellJunk();
      return;
    }
    const c = ev.target.closest('.cell[data-key]');
    if (c) { shopSel = { key: c.dataset.key, side: c.dataset.side }; renderShop(); return; }
    if (ev.target.closest('.close')) closeShop();
  });
}

// ---------- the altar on the town square and the final boss ----------
// Eight candles, one per boss trophy. With all of them, step on it and Krampus rises from the flames.
// The trophies are spent when he dies (die to him and they stay yours: go back and try again).
const ALTAR_ZONE = 'street';
const krampus = { active: null, summoning: false, lastNag: -99 };
function pentagramTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.strokeStyle = '#ff2a10'; g.lineWidth = 14; g.shadowColor = '#ff4000'; g.shadowBlur = 24;
  g.beginPath(); g.arc(256, 256, 230, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(256, 256, 196, 0, Math.PI * 2); g.stroke();
  g.beginPath();
  for (let i = 0; i <= 5; i++) { const a = Math.PI + (i * 4 * Math.PI) / 5; const x = 256 + Math.sin(a) * 196, y = 256 + Math.cos(a) * 196; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  g.font = 'bold 34px serif'; g.fillStyle = '#ff5020'; g.textAlign = 'center';
  'HAIL SANTA ✠ FUCK OFF ✠ '.split('').forEach((ch, i, a) => { g.save(); g.translate(256, 256); g.rotate((i / a.length) * Math.PI * 2); g.fillText(ch, 0, -206); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildAltar(z) {
  const at = z.def.summon || { x: 0, z: 3.8 };
  const g = new THREE.Group(); g.name = 'altar'; g.position.set(at.x, 0, at.z);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ map: pentagramTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.025; g.add(disc);
  const wax = new THREE.MeshStandardMaterial({ color: 0x1a1010, roughness: 0.6 });
  const candles = Object.keys(TROPHIES).map((boss, i) => {
    const a = (i / 8) * Math.PI * 2, c = new THREE.Group(); c.position.set(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55); g.add(c);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 8), wax); body.position.y = 0.18; body.castShadow = true; c.add(body);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0xffa030 })); flame.position.y = 0.45; c.add(flame);
    return { boss, flame };
  });
  const light = new THREE.PointLight(0xff3010, 0, 6, 1.5); light.position.y = 1; g.add(light);
  z.group.add(g);
  z.altar = { g, at, disc, candles, light };
}
function updateAltar(dt, t) {
  const a = zone.altar; if (!a) return;
  const n = inv.trophies.length, all = Object.keys(TROPHIES).length, ready = n >= all && !krampus.active && !krampus.summoning;
  for (const c of a.candles) { const lit = inv.trophies.includes(c.boss); c.flame.visible = lit; if (lit) c.flame.scale.y = 1 + Math.sin(t * 13 + c.boss.length) * 0.25; }
  a.disc.material.opacity = ready ? 0.7 + Math.sin(t * 5) * 0.3 : 0.25 + n * 0.05;
  a.light.intensity = ready ? 6 + Math.sin(t * 5) * 3 : n * 0.4;
  if (!player.alive || player.transitioning || krampus.active || krampus.summoning) return;
  if (Math.hypot(player.pos.x - a.at.x, player.pos.z - a.at.z) > 1.2) return;
  if (ready) summonKrampus();
  else if (t - krampus.lastNag > 6) {
    krampus.lastNag = t;
    const missing = Object.keys(TROPHIES).filter((b) => !inv.trophies.includes(b)).map((b) => TROPHIES[b].boss);
    say(n ? `${n} of ${all} candles lit. Still need: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '...' : ''}` : 'A pentagram. Eight candles. Every boss in town has something that goes here.', 4);
  }
}
async function summonKrampus() {
  krampus.summoning = true;
  const z = zone, at = z.altar.at;
  say(pick(['Ho ho... oh no.', 'What could possibly go wrong.']), 2);
  for (let i = 0; i < 10; i++) { sparks.burst(new THREE.Vector3(at.x + (Math.random() - 0.5) * 2, 0.2, at.z + (Math.random() - 0.5) * 2), 'hellfire', 30); shake = Math.max(shake, 0.2); await wait(120); }
  banner('The final boss', 'KRAMPUS RISES FROM THE FLAMES', 'Santa\'s dead but not yet gone. Neither are you, yet.', '#ff3010');
  try {
    const [kt, imp, bat] = await Promise.all(['krampus', 'choirimp', 'hellbat'].map((id) => loadEnemyType(id)));
    if (zone !== z) return; // left before he finished rising
    const spawn = (tpl, x, zz, o) => { const c = nav.nearestFree(...nav.toCell(x, zz)); const p = c ? nav.center(c[0], c[1]) : { x, z: zz }; const e = new Enemy(tpl, p.x, p.z, o); e.aggro = true; z.group.add(e.root); return e; };
    const list = [spawn(kt, at.x, at.z - 0.5, { champion: true, name: 'KRAMPUS, Your Final Gift' })];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; list.push(spawn(i % 2 ? bat : (imp.alts?.[(i >> 1) % imp.alts.length] || imp), at.x + Math.sin(a) * 3, at.z + Math.cos(a) * 3)); }
    krampus.active = list[0];
    z.enemies = [...(z.enemies || []).filter((e) => e.alive), ...list]; z.hittables = z.enemies.filter((e) => e.alive); z.clearedAt = null;
    for (const e of list) sparks.burst(tmp.copy(e.pos).setY(1), 'hellfire', 40);
    showFoe(list[0], 4);
    floatText(pick(kt.def.lines), list[0].pos, { cls: 'taunt champ', y: 4.4, life: 3 });
  } finally { krampus.summoning = false; }
}
async function finale() {
  inv.trophies = []; saveInv(); krampus.active = null;
  await wait(2500);
  hud.fade.style.opacity = 1; await wait(600);
  const cards = [['Krampus is dead', 'MERRY FUCKING CHRISTMAS', 'Santa is gone. The town is quiet. Mom still wants to talk about the carpet.'],
    ['Track 10', 'Fuck Off..', '"Motherfuckers, are you still here?"'], ['Track 10', 'Fuck Off..', '"Fuck off. Really. Go fuck yourselves."'],
    ['Gingerdread', 'Thanks for playing', 'The bosses grow their trophies back. Krampus can always be summoned again.']];
  for (const [a, b, c] of cards) {
    hud.cardTrack.textContent = a; hud.cardTitle.textContent = b; hud.cardSub.textContent = c;
    hud.card.classList.add('show'); await wait(2600); hud.card.classList.remove('show'); await wait(350);
  }
  hud.fade.style.opacity = 0;
  say(pick(heroKind === 'max' ? ['...encore?', 'Best Christmas ever.'] : ['Was that it? Again.', 'Good boy, Krampus. Good boy.']), 3);
  renderInventory();
}

async function playerDies(from) {
  setFirstPerson(false);
  player.alive = false; player.hp = 0; player.path = []; player.target = null; marker.visible = false; renderOrb();
  swing = null; trail.on = false;
  hero.play('Death01', 0.9, { hold: true });
  say(pick(heroKind === 'max' ? ['Mom... the carpet...', 'Tell the band... I was brutal.'] : ['This is NOT the ending I paid for.', 'Ugh. Fine.']), 2.5);
  await wait(2600);
  hud.fade.style.opacity = 1;
  await wait(500);
  hud.cardTrack.textContent = 'You died';
  hud.cardTitle.textContent = `Killed by ${from.name}`;
  hud.cardSub.textContent = 'Mom found you face down on the carpet. Again.';
  hud.card.classList.add('show');
  await wait(2200);
  hud.card.classList.remove('show');
  hero.stopShot();
  player.hp = player.maxHp; player.alive = true; renderOrb();
  enterZone('home', 'start', { instant: true });
  await wait(300);
  hud.fade.style.opacity = 0;
  say(pick(["I'm up. I'm up.", 'Round two, motherfuckers.', 'Who put me on the carpet?']), 2.5);
}

async function setHero(kind) {
  heroKind = normalizeHero(kind);
  const next = await makeHero(heroKind);
  if (hero) hero.detach();
  hero = next;
  hero.root.position.copy(player.pos); hero.root.rotation.y = player.rot;
  hero.root.scale.setScalar(1.08); // ~1.95 m body, ~2.2 m with the hat; doors are 2.6
  scene.add(hero.root);
  hud.swap.textContent = `Playing: ${hero.name} (C to swap)`;
  const want = inv.equipped[heroKind];
  equip(slots().includes(want) ? want : SIGNATURE[heroKind], { quiet: true });
}

function getZone(id) {
  if (!built.has(id)) built.set(id, ZONES[id].build());
  return built.get(id);
}

function enterZone(id, doorId, { instant = false } = {}) {
  if (zone) scene.remove(zone.group);
  zone = getZone(id);
  scene.add(zone.group);
  lightVm(zone.group);
  scene.add(marker);
  heroLight.intensity = zone.def.heroLight ?? 9;
  const def = zone.def;
  scene.background = new THREE.Color(def.bg ?? 0x000000);
  scene.fog = def.fog ? new THREE.Fog(def.fog[0], def.fog[1], def.fog[2]) : null;
  nav = new NavGrid(zone.bounds, zone.colliders);
  zonePickups(zone);
  if (id === ALTAR_ZONE && !zone.altar) buildAltar(zone);
  player.target = null; foeShown = null;
  populate(zone);
  populateNpcs(zone);
  if (shopOpen) closeShop();
  if (id === 'shop') rollShopStock();
  player.talkTo = null;
  swing = null; trail.on = false; trail.pts.length = 0;
  const sp = zone.spawns[doorId] || zone.spawns.start || Object.values(zone.spawns)[0];
  player.pos.set(sp.x, 0, sp.z); player.path = []; marker.visible = false;
  const tr = def.track;
  hud.zone.innerHTML = `${def.name}<small>${tr ? `Track ${tr.n}: ${tr.title}` : def.subtitle || ''}</small>`;
  hud.doorlist.innerHTML = '<b>Ways out of here</b><br>' + zone.doors.map((d) => `${d.label}${d.sub ? ` <i style="opacity:.7">(${d.sub})</i>` : ''}`).join('<br>');
  snapCamera();
  if (!instant) say(pick(hero.lines.enter), 3);
  warmShaders();
}

// Compile every shader this zone may need up front (lying weapons, every kind of item drop, the
// weapon in a fist), so a drop or a pickup never stalls the game the first time it is seen.
let dropSamples = null;
function warmShaders() {
  if (!dropSamples) {
    dropSamples = new THREE.Group(); dropSamples.position.y = -50;
    const seen = new Set();
    for (const id of Object.keys(ITEMS)) { const m = ITEMS[id].model || 'present'; if (!seen.has(m)) { seen.add(m); dropSamples.add(makeItemDrop(id)); } }
    for (const id of Object.keys(WEAPONS)) if (id !== 'fists' && id !== 'whip') dropSamples.add(buildWeapon(id));
    dropSamples.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }
  scene.add(dropSamples);
  const done = () => dropSamples.removeFromParent();
  (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(done, done);
}

// ---------- automap for dungeon zones: what you've seen, turned with the camera ----------
const mini = document.createElement('canvas'); mini.id = 'minimap'; mini.width = mini.height = 200;
document.getElementById('hud').appendChild(mini);
const miniG = mini.getContext('2d');
let miniT = 0;
function updateMinimap(dt) {
  const L = zone?.layout;
  mini.style.display = L ? 'block' : 'none';
  if (!L || (miniT -= dt) > 0) return;
  miniT = 0.12;
  const seen = (zone.seen ||= new Uint8Array(L.W * L.H));
  const [pi, pj] = L.toCell(player.pos.x, player.pos.z), R = 4;
  for (let j = pj - R; j <= pj + R; j++) for (let i = pi - R; i <= pi + R; i++) if (i >= 0 && j >= 0 && i < L.W && j < L.H && (i - pi) ** 2 + (j - pj) ** 2 <= R * R + 1) seen[j * L.W + i] = 1;
  const g = miniG, c = L.cell;
  g.clearRect(0, 0, 200, 200);
  g.save(); g.translate(100, 100); g.rotate(fp.on ? fp.yaw + Math.PI : camYaw); g.scale(2.6, 2.6); g.translate(-player.pos.x, -player.pos.z);
  for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) {
    if (!seen[j * L.W + i]) continue;
    const ch = L.get(i, j); if (ch === ' ') continue;
    g.fillStyle = L.isWall(ch) ? 'rgba(220,190,150,.9)' : L.isDoor(ch) ? '#ff3020' : 'rgba(90,60,50,.55)';
    const x = L.x(i) - c / 2, z = L.z(j) - c / 2;
    if (L.isWall(ch)) g.fillRect(x + c * 0.25, z + c * 0.25, c * 0.5, c * 0.5); else g.fillRect(x, z, c, c);
    if (L.isWall(ch)) { // join walls to their neighbours so they read as lines
      if (L.isWall(L.get(i + 1, j)) || L.isDoor(L.get(i + 1, j))) g.fillRect(x + c * 0.5, z + c * 0.25, c, c * 0.5);
      if (L.isWall(L.get(i, j + 1)) || L.isDoor(L.get(i, j + 1))) g.fillRect(x + c * 0.25, z + c * 0.5, c * 0.5, c);
    }
  }
  g.fillStyle = '#ff2a20';
  for (const e of zone.enemies || []) { // monsters close by, in places you've seen
    const [ei, ej] = L.toCell(e.pos.x, e.pos.z);
    if (!e.alive || !seen[ej * L.W + ei] || Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) > 14) continue;
    g.beginPath(); g.arc(e.pos.x, e.pos.z, e.champion ? 1.2 : 0.6, 0, 7); g.fill();
  }
  g.restore();
  g.fillStyle = '#7fd0ff'; g.beginPath(); g.arc(100, 100, 3.5, 0, 7); g.fill();
}

function snapCamera() {
  camTarget.copy(player.pos);
  camera.position.copy(camTarget).addScaledVector(CAM_OFFSET, zoom);
  camera.lookAt(camTarget);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function useDoor(door) {
  if (player.transitioning || !door.to) return;
  player.transitioning = true; player.path = []; marker.visible = false;
  const target = ZONES[door.to];
  hud.fade.style.opacity = 1;
  await wait(450);
  enterZone(door.to, door.toDoor, { instant: true });
  if (target.track || target.card) {
    hud.cardTrack.textContent = target.track ? `Track ${target.track.n}` : (target.card?.top || '');
    hud.cardTitle.textContent = target.track ? target.track.title : target.name;
    hud.cardSub.textContent = target.tagline || '';
    hud.card.classList.add('show');
    await wait(1700);
    hud.card.classList.remove('show');
    await wait(250);
  }
  hud.fade.style.opacity = 0;
  say(pick(hero.lines.enter), 3);
  player.transitioning = false;
}

function say(text, secs = 3) { hud.bubble.textContent = text; hud.bubble.style.display = 'block'; bubbleUntil = clock.elapsedTime + secs; }
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- input ----------
const raycaster = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ndc = new THREE.Vector2();
function groundPoint(ev) {
  ndc.set((ev.clientX / window.innerWidth) * 2 - 1, -(ev.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  return raycaster.ray.intersectPlane(ground, p) ? p : null;
}
// Door hit test: generous rectangle around the doorway, plus a hit on its glowing portal mesh
function doorAt(ev, p) {
  const hits = raycaster.intersectObjects(zone.doors.filter((d) => d.glowMesh).map((d) => d.glowMesh), false);
  if (hits.length) return zone.doors.find((d) => d.glowMesh === hits[0].object);
  if (!p) return null;
  return zone.doors.find((d) => p.x > d.rect.minX - 0.6 && p.x < d.rect.maxX + 0.6 && p.z > d.rect.minZ - 0.6 && p.z < d.rect.maxZ + 0.6);
}

function walkTo(x, z) {
  const path = nav.find(player.pos, { x, z });
  if (path && path.length) {
    player.path = path;
    const end = path[path.length - 1];
    marker.position.set(end.x, 0.03, end.z); marker.visible = true;
  }
}

let mouseDown = false, lastPointer = null;
let rotating = false, rotLastX = 0;
renderer.domElement.addEventListener('contextmenu', (ev) => ev.preventDefault());
renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (ev.button === 2) { rotating = true; rotLastX = ev.clientX; renderer.domElement.setPointerCapture?.(ev.pointerId); return; }
  if (ev.button !== 0) return;
  if (fp.on) { fpPointerDown(ev); return; }
  if (!zone || player.transitioning) return;
  mouseDown = true; lastPointer = ev;
  const p = groundPoint(ev);
  const foe = player.alive && enemyAt();
  player.target = foe || null; player.talkTo = null;
  if (foe) { showFoe(foe); return; }
  const npc = player.alive && npcAt();
  if (npc) { mouseDown = false; if (Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z) <= talkReach(npc)) talkTo(npc); else { player.talkTo = npc; walkToNpc(npc); } return; }
  const item = pickupAt();
  const door = !item && doorAt(ev, p);
  if (!player.alive) return;
  if (item) walkTo(item.position.x, item.position.z);
  else if (door) walkTo(door.target.x, door.target.z);
  else if (p) walkTo(p.x, p.z);
});
window.addEventListener('pointerup', (ev) => { if (ev.button === 2) rotating = false; else mouseDown = false; });
window.addEventListener('pointermove', (ev) => {
  if (!rotating) return;
  if (fp.on) fp.yaw -= (ev.clientX - rotLastX) * 0.008; else camYawTarget -= (ev.clientX - rotLastX) * 0.008;
  rotLastX = ev.clientX;
});
renderer.domElement.addEventListener('pointermove', (ev) => {
  lastPointer = ev;
  if (fp.on) { fpPointerMove(ev); return; }
  if (rotating) { hud.tip.style.display = 'none'; return; }
  hover(ev);
});
// tooltips, the monster bar and the cursor for whatever is under ev (the mouse, or the crosshair in first person)
function hover(ev) {
  if (!zone) return;
  const p = groundPoint(ev);
  const foe = enemyAt();
  if (foe) { showFoe(foe, 0.6); hud.tip.style.display = 'none'; renderer.domElement.style.cursor = 'pointer'; return; }
  const npc = npcAt();
  if (npc) {
    hud.tip.style.display = 'block'; hud.tip.style.left = ev.clientX + 'px'; hud.tip.style.top = ev.clientY + 'px';
    hud.tip.innerHTML = `<span style="color:#9fe0ff">${npc.name}</span><small>${npc.def.title} · click to ${npc.def.shop ? 'trade' : 'talk'}</small>`;
    renderer.domElement.style.cursor = 'pointer'; return;
  }
  const item = pickupAt();
  const door = !item && doorAt(ev, p);
  if (item && item.name.startsWith('item:')) {
    const it = ITEMS[item.userData.id], r = ITEM_RARITY[it.rarity];
    hud.tip.style.display = 'block'; hud.tip.style.left = ev.clientX + 'px'; hud.tip.style.top = ev.clientY + 'px';
    hud.tip.innerHTML = `<span style="color:${r.color}">${it.name}</span><small>${it.kind === 'heal' ? 'Healing' : 'Junk'} · walk over it to pick up</small>`;
    renderer.domElement.style.cursor = 'pointer';
  } else if (item) {
    const w = WEAPONS[item.userData.id], r = RARITY[w.rarity];
    hud.tip.style.display = 'block'; hud.tip.style.left = ev.clientX + 'px'; hud.tip.style.top = ev.clientY + 'px';
    hud.tip.innerHTML = `<span style="color:${r.color}">${w.name}</span><small>${r.label} weapon · click to pick up</small>`;
    renderer.domElement.style.cursor = 'pointer';
  } else if (door) {
    hud.tip.style.display = 'block'; hud.tip.style.left = ev.clientX + 'px'; hud.tip.style.top = ev.clientY + 'px';
    hud.tip.innerHTML = `${door.label}${door.sub ? `<small>${door.sub}</small>` : ''}`;
    renderer.domElement.style.cursor = 'pointer';
  } else if (zone.altar && p && Math.hypot(p.x - zone.altar.at.x, p.z - zone.altar.at.z) < 1.7) {
    const n = inv.trophies.length, all = Object.keys(TROPHIES).length;
    hud.tip.style.display = 'block'; hud.tip.style.left = ev.clientX + 'px'; hud.tip.style.top = ev.clientY + 'px';
    hud.tip.innerHTML = `<span style="color:#ff5020">The Unholy Altar</span><small>${krampus.active ? 'Krampus is loose. Kill him.' : n >= all ? 'All eight trophies. Step on it to summon the final boss.' : `${n} / ${all} boss trophies. Every boss drops one.`}</small>`;
    renderer.domElement.style.cursor = 'pointer';
  } else { hud.tip.style.display = 'none'; renderer.domElement.style.cursor = 'crosshair'; }
}
let holdTimer = 0, targetRepath = 0;
window.addEventListener('wheel', (ev) => {
  if (!ev.deltaY) return;
  if (fp.on) { if (ev.deltaY > 0) setFirstPerson(false); return; }
  // already as close as it goes: a couple more clicks in and you're behind the hero's eyes
  if (ev.deltaY < 0 && zoom <= ZOOM_MIN + 1e-6) { if (++fp.pushes >= 2) setFirstPerson(true); return; }
  fp.pushes = 0;
  zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom * (ev.deltaY > 0 ? 1.08 : 0.93)));
}, { passive: true });
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  keys.add(k);
  if (k === 'c' && hero && !ev.repeat) swapHero();
  if (k === 'v' && hero && !ev.repeat && !invOpen && !shopOpen) setFirstPerson(!fp.on);
  if (k === ' ' && hero && !ev.repeat && !player.transitioning) { ev.preventDefault(); player.target = null; attack(); }
  if (hero && !ev.repeat && /^[1-9]$/.test(k)) { const id = slots()[+k - 1]; if (id) equip(id); }
  if (k === 'escape' && shopOpen) { closeShop(); return; }
  if ((k === 'i' || (k === 'escape' && invOpen)) && hero && !ev.repeat) { if (shopOpen) closeShop(); toggleInventory(); }
  if (k === 'tab' && hero) { ev.preventDefault(); cycleWeapon(ev.shiftKey ? -1 : 1); }
  if (k === 'f' && hero && !ev.repeat) quickHeal();
  if (k === 'm' && !ev.repeat) hud.doorlist.style.display = hud.doorlist.style.display === 'block' ? 'none' : 'block';
});
window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
hud.swap.addEventListener('click', () => swapHero());
async function swapHero() { await setHero(heroKind === 'max' ? 'kandy' : 'max'); say(pick(hero.lines.enter), 2.5); }

// ---------- first person ----------
const fpHud = document.createElement('div'); fpHud.id = 'fp';
fpHud.innerHTML = '<div class="cross"></div><div class="hint"></div>';
document.getElementById('hud').appendChild(fpHud);
const fpHint = fpHud.querySelector('.hint');
const fpLocked = () => document.pointerLockElement === renderer.domElement;
function renderFpHint() {
  fpHint.textContent = fpLocked() ? 'Click to swing · WASD to move · scroll out or V to leave'
    : fp.noLock ? 'Drag to look · click to swing · scroll out or V to leave'
      : 'Click to grab the mouse and look around · scroll out or V to leave';
}
document.addEventListener('pointerlockchange', renderFpHint);
function setFirstPerson(on) {
  if (on === fp.on || !hero || !zone) return;
  fp.on = on; fp.pushes = 0;
  if (on) {
    // keep looking the way the camera looked, so it reads as diving into the hero's head
    fp.yaw = Math.atan2(-CAM_OFFSET.x, -CAM_OFFSET.z); fp.pitch = -0.12;
    player.path = []; player.target = null; player.talkTo = null; marker.visible = false;
    zoom = ZOOM_MIN;
  } else {
    // and back out behind the way you were looking
    camYaw = camYawTarget = fp.yaw + Math.PI; updateCamOffset();
    mouseDown = false;
    if (fpLocked()) document.exitPointerLock();
  }
  hud.tip.style.display = 'none';
  renderer.domElement.style.cursor = on ? 'none' : 'crosshair';
  fpHud.classList.toggle('show', on);
  renderFpHint();
}
function fpLook(dx, dy) {
  fp.yaw -= dx * 0.0022;
  fp.pitch = Math.max(-1.2, Math.min(1.1, fp.pitch - dy * 0.0022));
}
let fpDragX = 0, fpDragY = 0;
function fpPointerDown(ev) {
  if (ev.pointerType === 'mouse' && !fp.noLock && !fpLocked()) {
    // the first click only grabs the mouse; if the browser says no, fall back to drag-to-look
    try {
      const r = renderer.domElement.requestPointerLock();
      r?.catch?.(() => { fp.noLock = true; renderFpHint(); });
    } catch { fp.noLock = true; renderFpHint(); }
    return;
  }
  if (!zone || player.transitioning || !player.alive) return;
  mouseDown = true; fpDragX = ev.clientX; fpDragY = ev.clientY;
  fpAct();
}
function fpPointerMove(ev) {
  if (fpLocked()) fpLook(ev.movementX || 0, ev.movementY || 0);
  else if (mouseDown) { fpLook((ev.clientX - fpDragX) * 1.6, (ev.clientY - fpDragY) * 1.6); fpDragX = ev.clientX; fpDragY = ev.clientY; }
}
const center = () => ({ clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
// click in first person: talk to whoever is under the crosshair if they're close, grab what's
// there if it's close, otherwise swing at whatever is in front of you
function fpAct() {
  groundPoint(center()); // aims the raycaster through the crosshair
  const near = (o, r) => Math.hypot(o.x - player.pos.x, o.z - player.pos.z) <= r;
  const foe = enemyAt();
  if (foe) { showFoe(foe); attack(); return; }
  const npc = npcAt();
  if (npc && near(npc.pos, talkReach(npc) + 0.6)) { mouseDown = false; talkTo(npc); return; }
  const item = pickupAt();
  if (item && near(item.position, 2.5)) { mouseDown = false; walkTo(item.position.x, item.position.z); marker.visible = false; return; }
  attack();
}
const isoPos = new THREE.Vector3(), fpPos = new THREE.Vector3();
const isoQ = new THREE.Quaternion(), fpQ = new THREE.Quaternion(), aim = new THREE.PerspectiveCamera();
const headPos = new THREE.Vector3();
let fpHoverT = 0;
// In first person the head (hair, hat and all) shrinks to nothing so the camera can sit where the
// eyes were; the rest of the body, the arms and whatever is in the fist stay, so you see yourself swing.
function hideHead(on) {
  const want = on ? hero : null;
  if (fp.hiddenOn && fp.hiddenOn !== want) fp.hiddenOn.setFirstPerson(false);
  want?.setFirstPerson(true);
  fp.hiddenOn = want;
}
function updateCamera(dt) {
  isoPos.copy(camTarget).addScaledVector(CAM_OFFSET, zoom);
  fp.blend = Math.max(0, Math.min(1, fp.blend + (fp.on ? dt : -dt) / 0.55));
  if (fpLocked() && (!fp.on || invOpen || shopOpen)) document.exitPointerLock();
  if (fp.blend <= 0) {
    camera.position.copy(isoPos); camera.lookAt(camTarget);
  } else {
    aim.position.copy(isoPos); aim.lookAt(camTarget); isoQ.copy(aim.quaternion);
    // eyes: the head bone's height (so walking bobs a little), a hand's width in front of the face
    const head = hero.head;
    const y = head ? head.getWorldPosition(headPos).y + 0.06 : 1.8;
    fp.eyeY += (y - fp.eyeY) * Math.min(1, dt * 10);
    const sy = Math.sin(fp.yaw), cy = Math.cos(fp.yaw), cp = Math.cos(fp.pitch);
    fpPos.set(player.pos.x + sy * 0.14, fp.eyeY, player.pos.z + cy * 0.14);
    aim.position.copy(fpPos); aim.lookAt(fpPos.x + sy * cp, fpPos.y + Math.sin(fp.pitch), fpPos.z + cy * cp); fpQ.copy(aim.quaternion);
    const s = fp.blend * fp.blend * (3 - 2 * fp.blend);
    camera.position.lerpVectors(isoPos, fpPos, s);
    camera.quaternion.slerpQuaternions(isoQ, fpQ, s);
  }
  const s = fp.blend * fp.blend * (3 - 2 * fp.blend);
  const fov = ISO_FOV + (FP_FOV - ISO_FOV) * s, near = ISO_NEAR + (FP_NEAR - ISO_NEAR) * s;
  if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
  hideHead(fp.blend > 0.75);
  // what's under the crosshair: monster bar, names and door labels
  if (fp.on && fp.blend >= 1 && (fpHoverT -= dt) <= 0) { fpHoverT = 0.1; hover(center()); renderer.domElement.style.cursor = 'none'; }
}

// ---------- loop ----------
const tmp = new THREE.Vector3();
const FWD = new THREE.Vector3(), RIGHT = new THREE.Vector3(); // screen-up / screen-right on the ground
function tick() {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05), t = timer.getElapsed();
  if (zone && hero) {
    let moving = false;
    const move = new THREE.Vector3();
    // camera yaw: Q/E keys and right-drag ease toward the target
    if (fp.on) { // Q/E turn your head
      if (keys.has('q')) fp.yaw += dt * 2.2;
      if (keys.has('e')) fp.yaw -= dt * 2.2;
    } else {
      if (keys.has('q')) camYawTarget += dt * 2.2;
      if (keys.has('e')) camYawTarget -= dt * 2.2;
    }
    camYaw += (camYawTarget - camYaw) * (1 - Math.exp(-dt * 12));
    updateCamOffset();
    if (fp.on) FWD.set(Math.sin(fp.yaw), 0, Math.cos(fp.yaw));
    else FWD.set(-CAM_OFFSET.x, 0, -CAM_OFFSET.z).normalize();
    RIGHT.set(-FWD.z, 0, FWD.x);
    if (!player.transitioning && player.alive) {
      if (keys.has('w') || keys.has('arrowup')) move.add(FWD);
      if (keys.has('s') || keys.has('arrowdown')) move.sub(FWD);
      if (keys.has('d') || keys.has('arrowright')) move.add(RIGHT);
      if (keys.has('a') || keys.has('arrowleft')) move.sub(RIGHT);
      // hold mouse to keep walking toward cursor (Diablo style)
      if (fp.on) { if (mouseDown && !hero.busy && !invOpen && !shopOpen) attack(); } // hold to keep swinging
      else if (mouseDown && lastPointer && !player.target) { holdTimer += dt; if (holdTimer > 0.25) { holdTimer = 0.12; const p = groundPoint(lastPointer); if (p && !doorAt(lastPointer, p)) walkTo(p.x, p.z); } } else holdTimer = 0;
      // clicked a monster: walk up to it and hit it (keeps swinging while the button is held)
      const tg = player.target;
      if (tg && !tg.alive) player.target = null;
      else if (tg) {
        const w = WEAPONS[hero.weapon] || WEAPONS.fists;
        const d = Math.hypot(tg.pos.x - player.pos.x, tg.pos.z - player.pos.z);
        if (d <= w.reach + tg.radius - 0.1) {
          player.path = []; marker.visible = false;
          if (!hero.busy) { attack(); if (!mouseDown) player.target = null; }
        } else if (!hero.busy) { targetRepath -= dt; if (targetRepath <= 0 || !player.path.length) { targetRepath = 0.25; walkTo(tg.pos.x, tg.pos.z); marker.visible = false; } }
      }
    }
    // clicked a townsperson: walk up and talk (they wander, so keep re-aiming)
    const tk = player.talkTo;
    if (tk && !player.transitioning && player.alive) {
      if (Math.hypot(tk.pos.x - player.pos.x, tk.pos.z - player.pos.z) <= talkReach(tk)) talkTo(tk);
      else { targetRepath -= dt; if (targetRepath <= 0 || !player.path.length) { targetRepath = 0.4; walkToNpc(tk); } }
    }
    const planted = hero.busy && player.target; // plant your feet while swinging at something
    if (move.lengthSq() > 0) { player.path = []; player.target = null; player.talkTo = null; marker.visible = false; move.normalize(); }
    else if (player.path.length && player.alive && !planted) {
      const wp = player.path[0];
      tmp.set(wp.x - player.pos.x, 0, wp.z - player.pos.z);
      const d = tmp.length();
      if (d < 0.12) { player.path.shift(); if (!player.path.length) marker.visible = false; }
      else move.copy(tmp).divideScalar(d);
    }
    if (move.lengthSq() > 0) {
      moving = true;
      player.pos.addScaledVector(move, hero.speed * dt);
      resolveCollision(player.pos, zone.colliders);
      const want = Math.atan2(move.x, move.z);
      let diff = want - player.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      player.rot += diff * Math.min(1, dt * 14);
    }
    if (fp.on && player.alive) player.rot = fp.yaw; // the body faces where you look, so swings go there
    hero.root.position.copy(player.pos); hero.root.rotation.y = player.rot;
    heroLight.position.set(player.pos.x, 3.2, player.pos.z);
    hero.update(dt, { moving, talking: t < bubbleUntil - 0.3 });
    // doors
    if (!player.transitioning) for (const d of zone.doors) {
      const r = d.rect;
      if (player.pos.x > r.minX && player.pos.x < r.maxX && player.pos.z > r.minZ && player.pos.z < r.maxZ) { useDoor(d); break; }
    }
    for (const u of zone.updaters) u(dt, t, player, camera);
    for (const p of zone.pickups) {
      if (!p.visible) continue;
      p.userData.update(dt, t);
      const dist = Math.hypot(p.position.x - player.pos.x, p.position.z - player.pos.z);
      if (p.userData.armed === false) { if (dist > 1.4) p.userData.armed = true; continue; }
      if (!player.transitioning && dist < 0.85) collect(p);
    }
    updateSwing(dt);
    if (zone.enemies?.length) {
      for (const e of zone.enemies) e.update(dt, combat);
      if (zone.enemies.some((e) => e.gone)) { zone.enemies = zone.enemies.filter((e) => !e.gone || !e.alive); zone.hittables = zone.enemies.filter((e) => e.alive); }
      else zone.hittables = zone.enemies.filter((e) => e.alive);
    }
    if (zone.npcs?.length) {
      for (const n of zone.npcs) n.update(dt, npcCtx);
      zone.hittables = [...(zone.enemies || []).filter((e) => e.alive), ...zone.npcs];
      if (shopOpen && shopKeeper && Math.hypot(shopKeeper.pos.x - player.pos.x, shopKeeper.pos.z - player.pos.z) > talkReach(shopKeeper) + 1.2) closeShop();
    }
    updatePotions(dt, t); updateItems(dt, t); updateAltar(dt, t); updateLootLights();
    if (player.alive && player.hp < player.maxHp && t - player.lastHurt > 4) { player.hp = Math.min(player.maxHp, player.hp + dt * 3); renderOrb(); }
    hud.hurt.style.opacity = Math.max(0, (+hud.hurt.style.opacity || 0) - dt * 1.5);
    updateFoe(); updateNums(dt); updateMinimap(dt);
    marker.material.opacity = 0.5 + 0.3 * Math.sin(t * 8);
    // camera follow
    camTarget.lerp(player.pos, 1 - Math.exp(-dt * 6));
    updateCamera(dt);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 0.8); }
    if (fp.blend > 0.75) {
      vm.set(heroKind, hero.weapon);
      vm.update(dt, { camera, swing: swing && { f: swing.t / swing.dur, clip: swing.clip }, moving, speed: hero.speed, yaw: fp.yaw, pitch: fp.pitch });
    } else if (vm.visible) vm.hide();
    trail.mesh.layers.set(vm.visible ? VM_LAYER : 0);
    // bubble
    if (t > bubbleUntil) hud.bubble.style.display = 'none';
    else {
      tmp.copy(player.pos); tmp.y = 2.6; tmp.project(camera);
      if (fp.blend > 0.5) tmp.set(0, 0.62, 0); // your own words, high on the screen in first person (clear of the hint and the hands)
      hud.bubble.style.left = ((tmp.x + 1) / 2) * window.innerWidth + 'px';
      hud.bubble.style.top = ((1 - tmp.y) / 2) * window.innerHeight + 'px';
    }
    if (moving || t - player.lastHurt < 5) nextIdleLine = t + 14;
    else if (t > nextIdleLine) { say(pick(hero.lines.idle), 3.5); nextIdleLine = t + 18; }
  }
  renderer.render(scene, camera);
  if (vm.visible) renderViewmodel();
}
// second pass: only the first-person arms and weapon, over a cleared depth buffer so they never
// sink into walls or monsters. Same lights (they are on both layers), same shadow map, no re-clear.
function renderViewmodel() {
  const bg = scene.background, au = renderer.shadowMap.autoUpdate;
  renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; scene.background = null;
  renderer.clearDepth(); camera.layers.set(VM_LAYER);
  renderer.render(scene, camera);
  camera.layers.set(0); scene.background = bg; renderer.shadowMap.autoUpdate = au; renderer.autoClear = true;
}
renderer.setAnimationLoop(tick);

// ---------- start ----------
async function start(kind) {
  await setHero(kind);
  document.getElementById('splash').classList.add('gone');
  const params = new URLSearchParams(location.search);
  const z = ZONES[params.get('zone')] ? params.get('zone') : START_ZONE;
  enterZone(z, 'start', { instant: true });
  player.maxHp = maxHpFor(prog.level); player.hp = player.maxHp;
  renderOrb(); renderXp(); renderQuaff(); renderWallet();
  setTimeout(prefetchEnemies, 4000);
  hud.cardTrack.textContent = 'Gingerdread presents';
  hud.cardTitle.textContent = 'The Joy of Giving';
  hud.cardSub.textContent = "Mom's living room. December 24th. 3:12 AM.";
  hud.card.classList.add('show');
  setTimeout(() => { hud.card.classList.remove('show'); hud.fade.style.opacity = 0; say("Oh no. Mom's carpet.", 3.5); }, 1800);
}
const heroButtons = document.querySelectorAll('#splash button');
heroButtons.forEach((b) => { b.disabled = true; b.addEventListener('click', () => start(b.dataset.hero)); });
loadHeroes().then(() => heroButtons.forEach((b) => { b.disabled = false; }));
// ?hero=kandy&zone=street skips the splash (handy for testing)
const qp = new URLSearchParams(location.search);
if (qp.get('hero')) start(qp.get('hero'));

// expose for debugging / automated screenshots
window.__game = { vm, render: () => { renderer.render(scene, camera); if (vm.visible) renderViewmodel(); }, get swing() { return swing; }, get nav() { return nav; }, npcCtx, inv, prog, openShop: () => openShop(zone.npcs?.find((n) => n.def.shop)), closeShop, get npcs() { return zone?.npcs || []; }, addKr, renderShop, krampus, summonKrampus, collectTrophy: (b) => collectTrophy(ITEMS['trophy_' + b]), gainXp, addItem, useItem, quickHeal, equip, attack, combat, populate, get enemies() { return zone?.enemies || []; }, get hero() { return hero; }, scene, camera, player, enterZone, ZONES, setZoom: (z) => { zoom = z; snapCamera(); }, fp, setFirstPerson, setYaw: (y) => { camYaw = camYawTarget = y; updateCamOffset(); snapCamera(); }, useDoor: (id) => useDoor(zone.doors.find((d) => d.id === id)), get zone() { return zone; }, walkTo, renderer };
void mat;
