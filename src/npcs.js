import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { loadTemplate } from './enemies.js';
import { resolveCollision } from './engine/nav.js';

// Townsfolk. They wander the town, mutter at you, talk when clicked and complain when hit (nobody
// dies: they are not worth the XP). Models: modelled in headless Blender on Quaternius' CC0 Superhero
// bodies (the heroes' 65-bone rig) and painted by Gemini, see tools/townsfolk. Costumes and props are
// in the models; they share the heroes' animation clips.
// A zone lists its people in its def: npcs: [{ type, x, z, rotY?, stay? }], and where they like to
// walk: npcSpots: [[x, z], ...] (they pick one at random, walk there, hang about, pick another).

export const FOLK = { human: true, anims: { idle: 'Idle_Loop', walk: 'Walk_Loop', run: 'Jog_Fwd_Loop', hit: 'Hit_Chest', talk: 'Idle_Talking_Loop', attack: ['Punch_Jab'], death: 'Death01' } };
const ONCE = ['Hit_Chest', 'Punch_Jab', 'Punch_Cross'];

// Every type: model, h (metres, full height with hats and candles), walk speed, radius, idle (their own
// idle clip), chat (muttered when you walk past), talk (said when clicked, in order), hit (when you hit them).
// shop: true opens the shop when you talk to them.
export const NPC_TYPES = {
  lasse: {
    name: 'Fat Lasse', title: 'Pawnbroker, fence, glögg dealer', model: 'town_lasse', h: 2.1, walk: 0.8, radius: 0.5, shop: true,
    chat: ['Buying junk. Selling worse junk.', 'Psst. You. Yes, you with the face.', 'Glögg. Ham. Weapons. No questions.'],
    talk: ["Welcome to Fat Lasse's. You break it, you bought it. You touch it, you bought it. You LOOK at it...",
      "We buy anything. Toenails, teeth, used tissues. I don't judge. I resell.",
      'Prices are fair. Fair for me.'],
    hit: ['OI! That is an assault surcharge.', 'Prices just went up, you prick.', 'Hit me again. I dare you. Ten percent per punch.', 'I have a baseball bat AND a lawyer.'],
  },
  rolf: {
    name: 'Drunk Uncle Rolf', title: 'Has been at the glögg stall since November', model: 'town_rolf', h: 2.08, walk: 0.7, radius: 0.42, sway: 1,
    chat: ['Who moved the fucking ground?', "I'm not drunk, I'm festive.", 'Have you seen my car? Or my wife? Either.', '*hic* ...Hallelujah.', 'Merry Chrishmash, ya filthy animal.'],
    talk: ["Your mom's carpet? Hahaha. I puked on that carpet in '97. It's tradition.",
      'Listen. Listen to me. Never trust a man who sells lutfisk. It died twice for a reason.',
      'I used to be a reindeer. Then I took an elf to the knee. ...Or the groin. Something.',
      '*falls asleep standing up*'],
    hit: ['Ow! I felt that. Tomorrow, probably.', 'Hit me again, I can\'t feel my face anyway.', 'Thanks, I needed that. Where am I?'],
  },
  karen: {
    name: 'Karen From Number 9', title: 'Wants to speak to Santa\'s manager', model: 'town_karen', h: 1.86, walk: 1.0, idle: 'Idle_FoldArms_Loop',
    chat: ['I would like to speak to Santa\'s MANAGER.', 'Is that blood? On a WEEKDAY?', 'This town has really gone downhill.', 'I\'m calling the council. Again.'],
    talk: ['Excuse me. EXCUSE me. Your little friend with the whip is making noise. At 3 AM. On CHRISTMAS.',
      'The carolers stopped blinking on Tuesday and NOBODY has filed a complaint. Except me. Eleven times.',
      'Do you know who I am? I run the neighbourhood Facebook group. I can END you.'],
    hit: ['Did you just ASSAULT me?! I\'m filming this!', 'MY LAWYER WILL HEAR ABOUT THIS.', 'One star. ONE STAR.'],
  },
  busker: {
    name: 'Sad Busker', title: 'Knows four chords. Hates all of them', model: 'town_busker', h: 1.98, walk: 0.9, stay: true,
    chat: ['♪ Last Christmas, I gave you my... herpes... ♪', '♪ I\'m dreaming of a white... lie ♪', 'Requests cost a glögg.', '♪ Jingle bells, my life smells ♪'],
    talk: ['I was in a band once. Gingerdread? Never heard of them? Yeah. Nobody has.',
      'I only know "Wonderwall". In four keys. All of them wrong.',
      'Tips go in the hat. The hat is on my head. Good luck.'],
    hit: ['Not the guitar! NOT THE GUITAR!', 'Every critic\'s a fucking comedian.', 'That\'s fair. I\'d hit me too.'],
  },
  pastor: {
    name: 'Pastor Ingvar', title: "St. Headbang's. Midnight mass(acre)", model: 'town_pastor', h: 1.95, walk: 0.85, radius: 0.42,
    chat: ['The Lord is my shepherd. The shepherd is drunk.', 'Midnight mass at 23:00. Bring a bucket.', 'Hail Sant... HAPPY holidays.', 'Confession is open. I need the material.'],
    talk: ['Something is moving in the crypt. I told the bishop. The bishop told me to stop drinking the communion wine. I did not.',
      'Bless you, child. That will be forty kronor.',
      'The choir went down to the crypt to practise. That was in October.'],
    hit: ['Forgive him Father, for he is a CUNT.', 'Violence! In front of the tree!', 'Smite! SMITE! ...why doesn\'t smite work?'],
  },
  nisse: {
    name: 'Nisse the Flasher', title: 'Dressed for the weather. Underneath, not so much', model: 'town_nisse', h: 1.92, walk: 1.0,
    chat: ['Psst. Wanna see my chestnuts roasting?', 'Brr. Cold out. You\'d hardly notice. Anything.', 'Merry Christmas! *flaps coat*', 'I\'ve got a present for you. It\'s small.'],
    talk: ['*opens coat* ...TA-DAAA! ...Why are you not screaming? Everyone screams.',
      'It\'s minus twenty. Of course it looks like that. Shrinkage is a seasonal condition.',
      'Mrs Claus offered me a job. In the dungeon. Unpaid. I said yes.'],
    hit: ['Ow! Not the jingle bells!', 'Is that a yes? Is that a kinky yes?', 'Harder. No, wait. Ow.'],
  },
  elf: {
    name: 'Mall Elf on a Smoke Break', title: 'Union rules: fifteen minutes', model: 'town_elf', h: 1.92, walk: 0.9,
    chat: ['Twelve hours on Santa\'s lap duty. TWELVE.', 'Do NOT ask me where the bathroom is.', 'I\'m not on shift. I\'m not a fucking elf right now.', 'Mall Santa bites. Literally.'],
    talk: ['Mall Santa went back to his grotto after his break and came out... different. Hungry. Don\'t go in there.',
      'Kids sit on my lap and ask for things. I ask for death. Neither of us gets what we want.',
      'Wanna know a secret? The North Pole Annex is NOT a toy workshop. Safe word is "Rudolph".'],
    hit: ['I\'m filing a grievance with the elf union!', 'This is NOT in my job description!', 'Ow! I bruise like a banana!'],
  },
  lucia: {
    name: 'Drunk Lucia', title: 'Has been processing since the 13th', model: 'town_lucia', h: 2.02, walk: 0.8, sway: 0.6,
    chat: ['♪ Saaaankta Luuuciaaa... ♪ *hic*', 'My hair is on fire? It\'s FESTIVE.', 'Who wants to lick the candle wax?', 'The star boys left me at the bus stop.'],
    talk: ['Four candles on my head and six glöggs in my belly. I am a FIRE HAZARD, baby.',
      'The church choir went down to the crypt and never came back up. I went to the bar instead. Smart girl.',
      'Light in the darkness, they said. Nobody said anything about the hangover in the darkness.'],
    hit: ['Hey! I\'m a SAINT!', 'Careful, I\'m FLAMMABLE!', 'Do that again and I set your hair on fire.'],
  },
  granny: {
    name: 'Gun-Britt, 84', title: 'Outlived three husbands. Working on you', model: 'town_granny', h: 1.72, walk: 0.6, idle: 'Idle_FoldArms_Loop',
    chat: ['In my day we hit Santa with a CHAIR.', 'Get off my pavement, you long-haired cunt.', 'Boxed wine is a food group.', 'I saw that. I see everything.'],
    talk: ['Your mother\'s carpet? I sold her that carpet. Ugliest thing in Norrland. It suits her.',
      'Three husbands. One heart attack, one fishing accident, and one I don\'t talk about. The police didn\'t either.',
      'Take a sip of my wine. Go on. ...No? Smart boy. That box has been open since Easter.'],
    hit: ['I have osteoporosis, you animal!', 'I\'ll put you in the ground with the others.', 'Hit me again and I\'ll call your mother.'],
  },
};
for (const [id, d] of Object.entries(NPC_TYPES)) d.id = id;

export function loadNpcType(id) { return loadTemplate('npc:' + id, NPC_TYPES[id], FOLK); }

// ---------- a live townsperson ----------
const _v = new THREE.Vector3(), FLASH = new THREE.Color(1, 0.3, 0.2);
const hitGeo = new THREE.CylinderGeometry(1, 1, 1, 8); hitGeo.translate(0, 0.5, 0);
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

export class Npc {
  constructor(tpl, { x, z, rotY = 0, stay = false }) {
    const def = tpl.def;
    this.def = def; this.id = def.id; this.name = def.name; this.isNpc = true;
    this.root = cloneSkinned(tpl.holder);
    this.model = this.root.children[0];
    this.mats = [];
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.emissive) { m.userData.e0 = m.emissive.clone(); this.mats.push(m); } });
    });
    this.radius = def.radius || 0.38;
    this.hitbox = new THREE.Mesh(hitGeo, hitMat); this.hitbox.scale.set(this.radius * 1.4, def.h, this.radius * 1.4);
    this.hitbox.userData.npc = this; this.root.add(this.hitbox);
    this.pos = this.root.position; this.pos.set(x, 0, z);
    this.home = new THREE.Vector3(x, 0, z); this.homeRot = rotY;
    this.rot = rotY; this.root.rotation.y = rotY;
    this.stay = stay || def.stay;
    this.path = []; this.wait = 1 + Math.random() * 4; this.talkT = 0; this.fleeT = 0; this.flash = 0; this.stun = 0;
    this.chatCool = 4 + Math.random() * 8; this.talkIdx = 0; this.hitIdx = 0; this.sway = Math.random() * 10;
    this.knock = new THREE.Vector3();
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const c of tpl.clips) this.actions[c.name] = this.mixer.clipAction(c);
    for (const k of ONCE) { const a = this.actions[k]; if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
    this.base = null; this.oneShot = null;
    this.mixer.addEventListener('finished', (e) => { if (this.oneShot && e.action === this.actions[this.oneShot]) { e.action.fadeOut(0.25); this.oneShot = null; } });
    this.idle = def.idle && this.actions[def.idle] ? def.idle : FOLK.anims.idle;
    this.loop(this.idle, 0);
    this.mixer.update(Math.random() * 2);
  }
  loop(name, fade = 0.25, speed = 1) {
    const a = this.actions[name]; if (!a) return;
    a.setEffectiveTimeScale(speed);
    if (this.base === name) return;
    a.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (this.base) this.actions[this.base]?.fadeOut(fade);
    this.base = name;
  }
  once(name, speed = 1) {
    const a = this.actions[name]; if (!a) return 0;
    if (this.oneShot && this.oneShot !== name) this.actions[this.oneShot]?.fadeOut(0.1);
    this.oneShot = name;
    a.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(0.15).play();
    return a.getClip().duration / speed;
  }
  get alive() { return true; }

  // clicked: stop, turn to the hero, gesture, and say the next line
  talk() {
    this.talkT = 4.5; this.path = []; this.fleeT = 0;
    const lines = this.def.talk; return lines[this.talkIdx++ % lines.length];
  }
  // hit by the hero's swing (zone.hittables)
  onHit(dmg, dir, w, ctx) {
    this.flash = 0.2; this.stun = 0.5;
    this.knock.copy(dir).multiplyScalar(w?.heavy ? 3.5 : 2);
    this.once(FOLK.anims.hit, 1.2);
    if (!this.stay) { this.fleeT = 3; this.path = []; }
    ctx.onNpcHit?.(this, this.def.hit[this.hitIdx++ % this.def.hit.length]);
  }

  update(dt, ctx) {
    const { player, nav, colliders } = ctx;
    const def = this.def;
    if (this.flash > 0) {
      this.flash -= dt; const k = Math.max(0, this.flash / 0.2);
      for (const m of this.mats) { m.emissive.copy(m.userData.e0).lerp(FLASH, k); m.emissiveIntensity = 1 + k; }
    }
    if (this.knock.lengthSq() > 1e-4) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.exp(-dt * 8)); }
    const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z, dist = Math.hypot(dx, dz);
    let move = 0, faceTo = null, run = false;
    this.stun -= dt; this.chatCool -= dt; this.chatT = (this.chatT || 0) - dt;
    if (this.stun > 0) { /* reeling */ } else if (this.talkT > 0) {
      this.talkT -= dt; faceTo = player.pos;
      if (this.talkT <= 0 && this.stay) this.path = [{ x: this.home.x, z: this.home.z }];
    } else if (this.fleeT > 0) {
      this.fleeT -= dt; run = true;
      if (!this.path.length || this.repath-- <= 0) { // somewhere away from the hero
        this.repath = 30;
        const a = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 1.2, r = 4 + Math.random() * 3;
        const to = nav.nearestFree(...nav.toCell(this.pos.x + Math.sin(a) * r, this.pos.z + Math.cos(a) * r));
        this.path = to ? nav.find(this.pos, nav.center(to[0], to[1])) || [] : [];
      }
      move = (def.walk || 1) * 3;
    } else if (this.stay) {
      // shopkeeper / busker: back to their spot, then face the room
      const hd = Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z);
      if (hd > 0.2) { if (!this.path.length) this.path = nav.find(this.pos, this.home) || [{ x: this.home.x, z: this.home.z }]; move = def.walk || 1; }
      else if (dist < 4.5) faceTo = player.pos;
      else { let d = this.homeRot - this.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rot += d * Math.min(1, dt * 3); }
    } else {
      // wander between the zone's favourite spots, hanging about at each
      if (this.path.length) move = def.walk || 1;
      else if ((this.wait -= dt) <= 0) {
        const spots = ctx.spots || [];
        const sp = spots.length ? spots[Math.floor(Math.random() * spots.length)] : [this.home.x + (Math.random() - 0.5) * 6, this.home.z + (Math.random() - 0.5) * 6];
        const c = nav.nearestFree(...nav.toCell(sp[0] + (Math.random() - 0.5) * 2, sp[1] + (Math.random() - 0.5) * 2));
        if (c) this.path = nav.find(this.pos, nav.center(c[0], c[1])) || [];
        this.wait = 3 + Math.random() * 6;
      } else if (dist < 3.5) faceTo = player.pos; // stand and stare
    }
    // mutter at the hero walking past
    if (dist < 4 && this.chatCool <= 0 && this.talkT <= 0 && this.fleeT <= 0 && ctx.canChat?.()) {
      this.chatCool = 14 + Math.random() * 10;
      if (!this.path.length && !this.oneShot && Math.random() < 0.5) this.chatT = 2.5;
      ctx.onNpcChat?.(this, def.chat[Math.floor(Math.random() * def.chat.length)]);
    }
    if (move > 0 && this.path.length) {
      const wp = this.path[0];
      _v.set(wp.x - this.pos.x, 0, wp.z - this.pos.z);
      const d = _v.length();
      if (d < 0.15) this.path.shift();
      else { _v.divideScalar(d); this.pos.addScaledVector(_v, Math.min(d, move * dt)); faceTo = { x: wp.x, z: wp.z }; }
    } else move = 0;
    // keep off each other and the hero
    for (const o of ctx.others) {
      if (o === this) continue;
      const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, rr = this.radius + o.radius, d2 = ox * ox + oz * oz;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), p = (rr - d) * 0.5; this.pos.x += (ox / d) * p; this.pos.z += (oz / d) * p; }
    }
    const rr = this.radius + 0.38;
    if (dist < rr && dist > 1e-4) { this.pos.x -= (dx / dist) * (rr - dist); this.pos.z -= (dz / dist) * (rr - dist); }
    resolveCollision(this.pos, colliders, this.radius);
    if (faceTo) {
      const want = Math.atan2(faceTo.x - this.pos.x, faceTo.z - this.pos.z);
      let diff = want - this.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.rot += diff * Math.min(1, dt * 7);
    }
    this.root.rotation.y = this.rot;
    // Rolf can't walk straight
    if (def.sway) { this.sway += dt; this.root.rotation.z = Math.sin(this.sway * 1.7) * 0.07 * def.sway; this.root.rotation.x = Math.sin(this.sway * 1.1) * 0.04 * def.sway; }
    if (this.stun <= 0) {
      const A = FOLK.anims;
      if (move > 0) this.loop(run ? A.run : A.walk, 0.25, run ? 1 : Math.max(0.6, move / 1.1));
      else if (this.talkT > 0 || this.chatT > 0) this.loop(A.talk, 0.3); // gabbing with their hands
      else this.loop(this.idle, 0.3);
    }
    this.mixer.update(dt);
  }
}

// Builds the zone's townsfolk (once the models are loaded). Returns Npc[].
export async function spawnZoneNpcs(zone) {
  const list = zone.def.npcs || [];
  const tpls = Object.fromEntries(await Promise.all([...new Set(list.map((n) => n.type))].map(async (id) => [id, await loadNpcType(id)])));
  return list.map((n) => new Npc(tpls[n.type], n));
}
