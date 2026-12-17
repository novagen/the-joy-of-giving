import * as THREE from 'three';
import { ZONES, START_ZONE } from './world/index.js';
import { NavGrid, resolveCollision } from './engine/nav.js';
import { makeHero, loadHeroes, normalizeHero } from './heroes.js';
import { mat } from './engine/kit.js';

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

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- HUD ----------
const $ = (id) => document.getElementById(id);
const hud = { zone: $('zone-name'), tip: $('tooltip'), bubble: $('bubble'), fade: $('fade'), card: $('card'),
  cardTrack: $('card-track'), cardTitle: $('card-title'), cardSub: $('card-sub'), doorlist: $('doorlist'), swap: $('swap-btn') };

// ---------- state ----------
const built = new Map(); // zone id -> built zone (cached)
let zone = null; // current built zone
let nav = null;
let hero = null; let heroKind = 'max';
const player = { pos: new THREE.Vector3(), rot: 0, path: [], transitioning: false };
const keys = new Set();
const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.38, 20), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.8 }));
marker.rotation.x = -Math.PI / 2; marker.visible = false;
// Diablo-style light radius that follows the hero
const heroLight = new THREE.PointLight(0xffd8a8, 9, 10, 1.4);
scene.add(heroLight);
const timer = new THREE.Timer();
const clock = { get elapsedTime() { return timer.getElapsed(); } };
let bubbleUntil = 0, nextIdleLine = 12;

async function setHero(kind) {
  heroKind = normalizeHero(kind);
  const next = await makeHero(heroKind);
  if (hero) hero.detach();
  hero = next;
  hero.root.position.copy(player.pos); hero.root.rotation.y = player.rot;
  hero.root.scale.setScalar(1.08); // ~1.95 m body, ~2.2 m with the hat; doors are 2.6
  scene.add(hero.root);
  hud.swap.textContent = `Playing: ${hero.name} (C to swap)`;
}

function getZone(id) {
  if (!built.has(id)) built.set(id, ZONES[id].build());
  return built.get(id);
}

function enterZone(id, doorId, { instant = false } = {}) {
  if (zone) scene.remove(zone.group);
  zone = getZone(id);
  scene.add(zone.group);
  scene.add(marker);
  heroLight.intensity = zone.def.heroLight ?? 9;
  const def = zone.def;
  scene.background = new THREE.Color(def.bg ?? 0x000000);
  scene.fog = def.fog ? new THREE.Fog(def.fog[0], def.fog[1], def.fog[2]) : null;
  nav = new NavGrid(zone.bounds, zone.colliders);
  const sp = zone.spawns[doorId] || zone.spawns.start || Object.values(zone.spawns)[0];
  player.pos.set(sp.x, 0, sp.z); player.path = []; marker.visible = false;
  const tr = def.track;
  hud.zone.innerHTML = `${def.name}<small>${tr ? `Track ${tr.n}: ${tr.title}` : def.subtitle || ''}</small>`;
  hud.doorlist.innerHTML = '<b>Ways out of here</b><br>' + zone.doors.map((d) => `${d.label}${d.sub ? ` <i style="opacity:.7">(${d.sub})</i>` : ''}`).join('<br>');
  snapCamera();
  if (!instant) say(pick(hero.lines.enter), 3);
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
  if (!zone || player.transitioning) return;
  mouseDown = true; lastPointer = ev;
  const p = groundPoint(ev);
  const door = doorAt(ev, p);
  if (door) walkTo(door.target.x, door.target.z);
  else if (p) walkTo(p.x, p.z);
});
window.addEventListener('pointerup', (ev) => { if (ev.button === 2) rotating = false; else mouseDown = false; });
window.addEventListener('pointermove', (ev) => {
  if (!rotating) return;
  camYawTarget -= (ev.clientX - rotLastX) * 0.008; rotLastX = ev.clientX;
});
renderer.domElement.addEventListener('pointermove', (ev) => {
  lastPointer = ev;
  if (rotating) { hud.tip.style.display = 'none'; return; }
  if (!zone) return;
  const p = groundPoint(ev);
  const door = doorAt(ev, p);
  if (door) {
    hud.tip.style.display = 'block'; hud.tip.style.left = ev.clientX + 'px'; hud.tip.style.top = ev.clientY + 'px';
    hud.tip.innerHTML = `${door.label}${door.sub ? `<small>${door.sub}</small>` : ''}`;
    renderer.domElement.style.cursor = 'pointer';
  } else { hud.tip.style.display = 'none'; renderer.domElement.style.cursor = 'crosshair'; }
});
let holdTimer = 0;
window.addEventListener('wheel', (ev) => { zoom = Math.min(1.6, Math.max(0.55, zoom * (ev.deltaY > 0 ? 1.08 : 0.93))); }, { passive: true });
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  keys.add(k);
  if (k === 'c' && hero && !ev.repeat) swapHero();
  if (k === ' ' && hero && !ev.repeat && !player.transitioning) { ev.preventDefault(); attack(); }
  if (k === 'm' && !ev.repeat) hud.doorlist.style.display = hud.doorlist.style.display === 'block' ? 'none' : 'block';
});
window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
hud.swap.addEventListener('click', () => swapHero());
async function swapHero() { await setHero(heroKind === 'max' ? 'kandy' : 'max'); say(pick(hero.lines.enter), 2.5); }
// no enemies yet: Space just swings at the air (punch / whip crack)
function attack() { if (hero.busy) return; hero.play(hero.attackClip); }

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
    if (keys.has('q')) camYawTarget += dt * 2.2;
    if (keys.has('e')) camYawTarget -= dt * 2.2;
    camYaw += (camYawTarget - camYaw) * (1 - Math.exp(-dt * 12));
    updateCamOffset();
    FWD.set(-CAM_OFFSET.x, 0, -CAM_OFFSET.z).normalize();
    RIGHT.set(-FWD.z, 0, FWD.x);
    if (!player.transitioning) {
      if (keys.has('w') || keys.has('arrowup')) move.add(FWD);
      if (keys.has('s') || keys.has('arrowdown')) move.sub(FWD);
      if (keys.has('d') || keys.has('arrowright')) move.add(RIGHT);
      if (keys.has('a') || keys.has('arrowleft')) move.sub(RIGHT);
      // hold mouse to keep walking toward cursor (Diablo style)
      if (mouseDown && lastPointer) { holdTimer += dt; if (holdTimer > 0.25) { holdTimer = 0.12; const p = groundPoint(lastPointer); if (p && !doorAt(lastPointer, p)) walkTo(p.x, p.z); } } else holdTimer = 0;
    }
    if (move.lengthSq() > 0) { player.path = []; marker.visible = false; move.normalize(); }
    else if (player.path.length) {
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
    hero.root.position.copy(player.pos); hero.root.rotation.y = player.rot;
    heroLight.position.set(player.pos.x, 3.2, player.pos.z);
    hero.update(dt, { moving, talking: t < bubbleUntil - 0.3 });
    // doors
    if (!player.transitioning) for (const d of zone.doors) {
      const r = d.rect;
      if (player.pos.x > r.minX && player.pos.x < r.maxX && player.pos.z > r.minZ && player.pos.z < r.maxZ) { useDoor(d); break; }
    }
    for (const u of zone.updaters) u(dt, t, player, camera);
    marker.material.opacity = 0.5 + 0.3 * Math.sin(t * 8);
    // camera follow
    camTarget.lerp(player.pos, 1 - Math.exp(-dt * 6));
    camera.position.copy(camTarget).addScaledVector(CAM_OFFSET, zoom);
    camera.lookAt(camTarget);
    // bubble
    if (t > bubbleUntil) hud.bubble.style.display = 'none';
    else {
      tmp.copy(player.pos); tmp.y = 2.6; tmp.project(camera);
      hud.bubble.style.left = ((tmp.x + 1) / 2) * window.innerWidth + 'px';
      hud.bubble.style.top = ((1 - tmp.y) / 2) * window.innerHeight + 'px';
    }
    if (moving) nextIdleLine = t + 14;
    else if (t > nextIdleLine) { say(pick(hero.lines.idle), 3.5); nextIdleLine = t + 18; }
  }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(tick);

// ---------- start ----------
async function start(kind) {
  await setHero(kind);
  document.getElementById('splash').classList.add('gone');
  const params = new URLSearchParams(location.search);
  const z = ZONES[params.get('zone')] ? params.get('zone') : START_ZONE;
  enterZone(z, 'start', { instant: true });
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
window.__game = { scene, camera, player, enterZone, ZONES, setZoom: (z) => { zoom = z; snapCamera(); }, setYaw: (y) => { camYaw = camYawTarget = y; updateCamOffset(); snapCamera(); }, useDoor: (id) => useDoor(zone.doors.find((d) => d.id === id)), get zone() { return zone; }, walkTo, renderer };
void mat;
