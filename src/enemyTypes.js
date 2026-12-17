import * as THREE from 'three';
import { Vector3 as V } from 'three';

// Every monster in the game. Models (see tools/enemies/README.md for where they come from):
//   Quaternius Ultimate Monsters (CC0): orc, orc_skull, ninja, bunny, yeti, demon, mushroomking,
//     chicken, greenblob, pinkblob, mushnub, cat, wizard, ghost, bat_demon
//   Quaternius Zombie Apocalypse Kit (CC0): zombie, zombie_chubby, zombie_ribcage, zombie_arm
//   Quaternius Ultimate Animated Animals (CC0): stag, wolf
//   Quaternius Characters: Fantasy Races and Bestiary, free Standard versions (Quaternius Asset
//     License: free for games, the raw files are not redistributed): elf_m, elf_f, orc_m, imp, puglin
//
// A type: model, family (which clip names it has), h (height in metres), hp, dmg [min, max],
// walk / run (m/s), reach (m, beyond its radius), rate (s between attacks), aggro (m),
// paint { material name: colour } or remap { atlas colour: new colour } or tint, props(holder, kit).
// Zones list their monsters in their def: monsters: [[type, count]], champion: { type, name }.

const BIG = { anims: { idle: 'Idle', walk: 'Walk', run: 'Run', attack: ['Weapon', 'Punch'], hit: 'HitReact', death: 'Death' }, hitAt: 0.45 };
export const FAMILIES = {
  big: BIG,
  blob: { anims: { idle: 'Idle', walk: 'Walk', run: 'Walk', attack: ['Bite_Front'], hit: 'HitRecieve', death: 'Death' }, hitAt: 0.4 },
  fly: { fly: true, anims: { idle: 'Flying_Idle', walk: 'Flying_Idle', run: 'Fast_Flying', attack: ['Punch', 'Headbutt'], hit: 'HitReact', death: 'Death' }, hitAt: 0.45 },
  zombie: { anims: { idle: 'Idle', walk: 'Walk', run: 'Run_Arms', attack: ['Punch', 'Idle_Attack'], hit: 'HitReact', death: 'Death' }, hitAt: 0.5 },
  deer: { anims: { idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: ['Attack_Headbutt', 'Attack_Kick'], hit: 'Idle_HitReact1', death: 'Death' }, hitAt: 0.45 },
  human: { human: true, anims: { idle: 'Idle_Loop', walk: 'Walk_Loop', run: 'Jog_Fwd_Loop', attack: ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'], hit: 'Hit_Chest', death: 'Death01' }, hitAt: 0.42 },
  shambler: { human: true, anims: { idle: 'Zombie_Idle_Loop', walk: 'Zombie_Walk_Fwd_Loop', run: 'Zombie_Walk_Fwd_Loop', attack: ['Zombie_Scratch'], hit: 'Hit_Knockback', death: 'Death01' }, hitAt: 0.45 },
};

// zombie atlas colours (Quaternius Zombie Apocalypse Kit palette)
const Z = { skin: '#769751', skinChubby: '#5f6397', skinArm: '#977525', jeans: '#3f5363', shorts: '#63503f', belt: '#664531', tee: '#979770', shoes: '#813939' };
const COOKIE = 0xa5622a, ICING = 0xfff6ec;

export const ENEMY_TYPES = {
  // ---------- 2: The Joy of Giving (the mall) ----------
  shopper: {
    name: 'Black Friday Zombie', model: 'zombie', family: 'zombie', h: 1.75, hp: 12, dmg: [2, 4], walk: 0.9, run: 2.7, reach: 0.75, rate: 1.4, fx: 'blood',
    remap: { [Z.skin]: '#a8b496', [Z.tee]: '#2a6a30' },
    props: (g, k) => { const h = k.head(); k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.12, 0)), h.size.x * 0.34); },
    lines: ['MINE!', 'DOORBUSTER!', 'Is this the line?', 'BRAAAINS... and a waffle iron.'],
  },
  doorbuster: {
    name: 'Doorbuster', model: 'zombie_chubby', family: 'zombie', h: 1.85, hp: 24, dmg: [3, 6], walk: 0.7, run: 2.1, reach: 0.85, rate: 1.7, radius: 0.5, fx: 'blood',
    remap: { [Z.skinChubby]: '#e0a090', [Z.shorts]: '#a01010', [Z.tee]: '#e0d0b0' },
    lines: ['RECEIPT? WHAT RECEIPT?', 'I was here FIRST.', 'Sixty percent off YOUR TEETH.'],
  },
  // The four bosses of tracks 2-5 are modelled in Blender on the heroes' rig and painted by Gemini
  // (tools/bosses/cloud), so they share the human animation clips.
  mallsanta: {
    name: 'Mall Santa', model: 'boss_mallsanta', family: 'human', h: 2.5, hp: 75, dmg: [5, 9], walk: 0.9, run: 2.3, reach: 1.15, rate: 1.6, radius: 0.6, fx: 'blood',
    anims: { attack: ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'] }, walkAnim: 0.85,
    lines: ['HO. HO. HOLD STILL.', 'Sit on my lap. SIT.', "You're on the list. The OTHER list.", "WHAT'S UNDER THE TREE? A BOXING GLOVE FROM FUCKING ME!", 'Everyone gets a punch in the face!'],
  },
  // ---------- 3: Baste the Beast (the kitchen) ----------
  turkey: {
    name: 'Undercooked Turkey', model: 'chicken', family: 'blob', h: 1.05, hp: 14, dmg: [2, 5], walk: 1.0, run: 3.0, reach: 0.6, rate: 1.2, fx: 'blood',
    paint: { Chicken_Main: 0xf0b0a0, Chicken_Red: 0xb02a10 }, runAnim: 1.8,
    lines: ['GOBBLE GOBBLE MOTHERFUCKER', '*salmonella noises*'],
  },
  gravy: {
    name: 'Gravy Blob', model: 'greenblob', family: 'blob', h: 0.85, hp: 10, dmg: [2, 3], walk: 0.8, run: 2.4, reach: 0.5, rate: 1.1, fx: 'glogg',
    paint: { Green_Main: 0x6a3a14 }, runAnim: 1.6, lines: ['*lumpy bubbling*'],
  },
  ham: {
    name: 'Christmas Ham Jelly', model: 'pinkblob', family: 'blob', h: 0.95, hp: 16, dmg: [2, 4], walk: 0.8, run: 2.2, reach: 0.5, rate: 1.2, fx: 'blood',
    paint: { Pink_Main: 0xe88a8a, Pink_Secondary: 0xfff0e0 }, runAnim: 1.5, lines: ['*wobbles aggressively*'],
  },
  beast: {
    name: 'THE BEAST', model: 'boss_beast', family: 'human', h: 2.3, hp: 90, dmg: [5, 9], walk: 0.8, run: 2.4, reach: 1.0, rate: 1.5, radius: 0.75, fx: 'crumbs',
    anims: { attack: ['Punch_Cross', 'Melee_Hook'] }, walkAnim: 0.8, runAnim: 0.9,
    lines: ['BASTE ME.', 'PREHEAT. THE OVEN. NOW!', 'KNEEL TO THE HAM.', 'IT IS MOIST AS THE GRAVE!', 'IT IS DONE WHEN I SAY!', 'The ham alone walks out alive.'],
  },
  // ---------- 4: Merry or Else (the bakery) ----------
  gingerninja: {
    name: 'Gingerdread Ninja', model: 'ninja', family: 'big', h: 1.6, hp: 20, dmg: [3, 6], walk: 1.2, run: 3.4, reach: 0.95, rate: 1.1, fx: 'crumbs',
    paint: { Ninja_Main: COOKIE, Ninja_Secondary: ICING, Belt: 0xd0101a, Gold: 0x30b040, Birb_Secondary: 0xd0d0d0 },
    lines: ['Run run as fast as you... no.', 'Not the gumdrop buttons!'],
  },
  gingerbunny: {
    name: 'Gingerbread Bunny', model: 'bunny', family: 'big', h: 1.7, hp: 22, dmg: [3, 6], walk: 1.0, run: 3.0, reach: 0.9, rate: 1.3, fx: 'crumbs',
    paint: { Bunny_Main: COOKIE, Bunny_Secondary: ICING, 'Material.024': 0xd0101a, 'Material.011': 0x30b040 },
    lines: ['Merry. Or. ELSE.', 'Bite my ears off. I dare you.'],
  },
  gumdrop: {
    name: 'Gumdrop Goon', model: 'mushnub', family: 'blob', h: 1.0, hp: 12, dmg: [2, 4], walk: 0.9, run: 2.6, reach: 0.5, rate: 1.1, fx: 'candy',
    paint: { MushroomKing_Main: 0xe01870, MushroomKing_Secondary: 0xfff0d8 }, runAnim: 1.6, lines: ['*sticky squelching*'],
  },
  muffinking: {
    name: 'The Muffin King', model: 'boss_muffinking', family: 'human', h: 2.5, hp: 95, dmg: [6, 10], walk: 0.8, run: 2.2, reach: 1.1, rate: 1.6, radius: 0.65, fx: 'crumbs',
    anims: { attack: ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'] },
    lines: ['Gingerbread men have RISEN.', 'You will be merry. MERRY!', 'Merry. Or. ELSE.', 'Put on the sweater. Now smile. WIDER!', 'I ate the star. It BURNS.'],
  },
  // ---------- 5: Mrs Claus - Queen of the Night (the dungeon) ----------
  naughtyelf: {
    name: 'Naughty Elf', model: 'elf_m', family: 'human', h: 1.7, hp: 22, dmg: [4, 7], walk: 1.0, run: 3.2, reach: 0.8, rate: 1.2, fx: 'blood',
    props: (g, k) => { const h = k.head(); k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.12, -h.size.z * 0.05)), h.size.x * 0.42, { color: 0x1a7a2a }); k.collar(k.boneWorld(/neck/i), h.size.x * 0.32); },
    lines: ['Yes, Mistress!', 'Every naughty elf gets the whip tonight!', 'I LIKE it.'],
  },
  naughtyelf_f: {
    name: 'Very Naughty Elf', model: 'elf_f', family: 'human', h: 1.65, hp: 20, dmg: [4, 7], walk: 1.0, run: 3.3, reach: 0.85, rate: 1.1, fx: 'glitter',
    anims: { attack: ['Sword_Attack', 'Melee_Hook'] },
    props: (g, k) => { const h = k.head(); k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.12, -h.size.z * 0.05)), h.size.x * 0.42, { color: 0xc0141c }); k.collar(k.boneWorld(/neck/i), h.size.x * 0.3); },
    lines: ['Kneel.', 'Safe word? Never heard of it.', 'The workshop is ON FIRE!'],
  },
  gimp: {
    name: 'Gimp Goblin', model: 'puglin', family: 'human', h: 1.05, hp: 14, dmg: [3, 5], walk: 1.2, run: 3.6, reach: 0.6, rate: 0.9, fx: 'blood', tint: 0x9a9a9a,
    props: (g, k) => { const h = k.head(); k.ball(h.front.clone().add(new V(0, -h.size.y * 0.2, -h.size.z * 0.06)), h.size.y * 0.11, 0xd0101a, { strap: h.size.z * 0.48 }); k.collar(k.boneWorld(/neck/i), h.size.z * 0.4); },
    lines: ['MMMPH!', 'MMMMPH MMPH!!'],
  },
  dungeonmaster: {
    name: 'Mrs Claus', model: 'boss_dungeonmaster', family: 'human', h: 2.15, hp: 110, dmg: [7, 11], walk: 0.9, run: 2.6, reach: 1.2, rate: 1.4, radius: 0.5, fx: 'glitter',
    anims: { attack: ['Sword_Attack', 'Sword_Regular_A', 'Melee_Hook'] },
    lines: ['Welcome to the North Pole, little shits.', 'Santa makes the toys. I make the RULES.', 'WHO\'S BEEN NAUGHTY?! EVERYBODY!', 'Get down before my fucking throne!', 'Santa checks his list twice. I check your browser history.'],
  },
  // ---------- 6: Jingle Bells, Death Awaits (beneath the floor) ----------
  halfelf: {
    name: 'Half-Eaten Elf', model: 'zombie_ribcage', family: 'zombie', h: 1.2, hp: 14, dmg: [3, 5], walk: 0.9, run: 3.0, reach: 0.55, rate: 1.0, fx: 'blood',
    anims: { attack: ['Jump'], run: 'Run' }, remap: { [Z.skin]: '#d8c0a0' },
    lines: ["The elves are screaming. None know why.", '*rib clatter*'],
  },
  floorthing: {
    name: 'Thing From Under the Floor', model: 'zombie_arm', family: 'zombie', h: 1.6, hp: 28, dmg: [4, 7], walk: 0.8, run: 2.4, reach: 0.9, rate: 1.4, radius: 0.5, fx: 'blood',
    remap: { [Z.skinArm]: '#7a8a6a', [Z.jeans]: '#3a1a1a' },
    lines: ['*the floorboards creak*', 'Death awaits. So do I.'],
  },
  pastghost: {
    name: 'Ghost of Christmas Past', model: 'ghost', family: 'fly', h: 1.7, hp: 18, dmg: [3, 6], walk: 1.2, run: 3.0, reach: 0.8, rate: 1.3, fx: 'ice', opacity: 0.75, hover: 0.4,
    paint: { Ghost_Main: 0x8a7ad0 },
    lines: ['Remember 1997? Mom does.', 'OooOOOoo... the carpet...'],
  },
  futureghost: {
    name: 'Ghost of Christmas Yet To Come', model: 'ghost', family: 'fly', h: 2.6, hp: 100, dmg: [6, 11], walk: 1.0, run: 2.6, reach: 1.1, rate: 1.5, radius: 0.7, fx: 'ice', hover: 0.4,
    paint: { Ghost_Main: 0x1a141e, Eye_White: 0xff3020 }, emissive: 0x300000,
    lines: ['Your future: the carpet. Forever.', 'Jingle bells. DEATH AWAITS.'],
  },
  // ---------- 7: Wheels of Yule (the retirement home) ----------
  nana: {
    name: 'Nana Zombie', model: 'zombie', family: 'zombie', h: 1.55, hp: 24, dmg: [4, 7], walk: 0.6, run: 2.0, reach: 0.75, rate: 1.4, fx: 'blood',
    remap: { [Z.skin]: '#c8bcb0', [Z.jeans]: '#b07ab0', [Z.tee]: '#e0c0d0' }, walkAnim: 0.8,
    lines: ['Come here, you little brat.', 'You never call.', "I'm not drunk, I'm festive."],
  },
  grandpa: {
    name: 'Grandpa Zombie', model: 'zombie_chubby', family: 'zombie', h: 1.7, hp: 32, dmg: [4, 8], walk: 0.55, run: 1.8, reach: 0.85, rate: 1.6, radius: 0.5, fx: 'blood',
    remap: { [Z.skinChubby]: '#d0b8a8', [Z.shorts]: '#8a7a5a' },
    lines: ['IN MY DAY WE PUNCHED UPHILL BOTH WAYS.', 'Get off my lawn. Get off my CARPET.'],
  },
  nanacat: {
    name: "Nana's Cat", model: 'cat', family: 'blob', h: 0.8, hp: 12, dmg: [3, 5], walk: 1.2, run: 3.8, reach: 0.5, rate: 0.8, fx: 'blood', runAnim: 2,
    lines: ['*hisses in Swedish*'],
  },
  bingo: {
    name: 'Bingo Caller', model: 'wizard', family: 'blob', h: 1.1, hp: 20, dmg: [4, 6], walk: 0.8, run: 2.4, reach: 0.6, rate: 1.2, fx: 'sparks', runAnim: 1.5,
    paint: { Wizard_Main: 0x2a1a4a, Wizard_Secondary: 0xffd040 }, lines: ['B-4! B-4 you DIE!', 'Two fat ladies! EIGHTY-EIGHT!'],
  },
  jenkins: {
    name: 'Old Man Jenkins', model: 'zombie_chubby', family: 'zombie', h: 2.3, hp: 120, dmg: [7, 12], walk: 0.6, run: 2.0, reach: 1.1, rate: 1.6, radius: 0.7, fx: 'blood',
    remap: { [Z.skinChubby]: '#c0a898', [Z.shorts]: '#3a3a6a' },
    props: (g, k) => { const h = k.head(); k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.12, 0)), h.size.x * 0.3, { color: 0x3a3a6a }); },
    lines: ['Reindeer skull on the hood, because...', 'WHEELS OF YUUUULE!'],
  },
  // ---------- 8: Hoarfrost (the frozen neighbour's) ----------
  yeti: {
    name: 'Abominable Snowman', model: 'yeti', family: 'big', h: 2.5, hp: 50, dmg: [6, 10], walk: 0.9, run: 2.6, reach: 1.1, rate: 1.6, radius: 0.6, fx: 'ice',
    paint: { Yeti_Main: 0xf4f8ff, Yeti_Secondary: 0x8ab8e0 },
    lines: ['On the twelfth day of Christmas my snowman gave to me...', '*cold, wet breathing*'],
  },
  feralreindeer: {
    name: 'Feral Reindeer', model: 'stag', family: 'deer', h: 2.3, hp: 38, dmg: [5, 9], walk: 1.0, run: 4.0, reach: 1.1, rate: 1.4, radius: 0.55, fx: 'blood', turn: 5,
    lines: ['*the reindeer scream*', '*hooves on the roof*'],
  },
  frostwolf: {
    name: 'Frost Wolf', model: 'wolf', family: 'deer', h: 1.25, hp: 26, dmg: [4, 7], walk: 1.2, run: 4.2, reach: 0.8, rate: 1.0, fx: 'ice',
    anims: { attack: ['Attack'] }, paint: { Main: 0xd8e8f4, Main_Light: 0xffffff },
    lines: ['*howls Silent Night*'],
  },
  rudolph: {
    name: 'Rudolph, the Red-Nosed Bastard', model: 'stag', family: 'deer', h: 3.1, hp: 150, dmg: [8, 13], walk: 1.0, run: 3.8, reach: 1.4, rate: 1.5, radius: 0.75, fx: 'blood', turn: 4,
    paint: { Material: 0x5a3018 },
    props: (g, k) => { const h = k.head(); k.ball(new V(h.center.x, h.box.min.y + h.size.y * 0.3, h.box.max.z), h.size.x * 0.14, 0xff1010, { glow: 3 }); },
    lines: ["You'll go down in HISTORY.", 'All of the other reindeer... are DEAD.'],
  },
  // ---------- 9: Sleigh Bells of Slaughter (the church) ----------
  choirimp: {
    name: 'Choir Imp', model: 'imp', family: 'human', h: 1.4, hp: 30, dmg: [6, 9], walk: 1.1, run: 3.4, reach: 0.95, rate: 1.1, fx: 'hellfire',
    anims: { attack: ['Sword_Attack', 'Melee_Hook'] },
    lines: ['Haaaaark the herald... SCREAM!', 'Mary plays black metal masses.'],
  },
  altardemon: {
    name: 'Altar Demon', model: 'demon', family: 'big', h: 2.3, hp: 55, dmg: [7, 12], walk: 0.9, run: 2.8, reach: 1.15, rate: 1.5, radius: 0.6, fx: 'hellfire',
    lines: ['O come all ye FAITHLESS.', 'Sleigh bells of SLAUGHTER!'],
  },
  hellbat: {
    name: 'Hellbat', model: 'bat_demon', family: 'fly', h: 1.3, hp: 24, dmg: [4, 7], walk: 1.4, run: 3.8, reach: 0.7, rate: 1.0, fx: 'hellfire', hover: 0.9,
    lines: ['*screech*'],
  },
  cultist: {
    name: 'Carol Cultist', model: 'orc_skull', family: 'big', h: 2.1, hp: 48, dmg: [6, 10], walk: 0.9, run: 2.6, reach: 1.1, rate: 1.5, radius: 0.55, fx: 'blood',
    paint: { Orc_Main: 0x4a1a1a, Orc_Secondary: 0x1a1a1a, MushroomKing_Main: 0xe8e0d0 },
    lines: ['Fa la la la... SACRIFICE.', 'Deck the halls with YOUR INTESTINES.'],
  },
  satanclaus: {
    name: 'Satan Claus', model: 'demon', family: 'big', h: 3.2, hp: 240, dmg: [10, 16], walk: 0.9, run: 2.6, reach: 1.6, rate: 1.6, radius: 0.85, fx: 'hellfire',
    paint: { Demon_Main: 0xc0141c }, emissive: 0x200000,
    props: (g, k) => { const h = k.head(); k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.15, -h.size.z * 0.05)), h.size.x * 0.3); k.beard(h.chin, h.size.x * 0.28); },
    lines: ["He knows when you've been sleeping. He WATCHED.", 'HO HO HO. HELL. HELL. HELL.', 'Merry Christmas, motherfucker.'],
  },
  // ---------- the final boss, summoned at the town square with every boss trophy ----------
  krampus: {
    name: 'Krampus', model: 'yeti', family: 'big', h: 3.9, hp: 600, dmg: [12, 20], walk: 1.0, run: 2.9, reach: 1.8, rate: 1.5, radius: 1.0, fx: 'hellfire',
    paint: { Yeti_Main: 0x1c120c, Yeti_Secondary: 0x8a1010 }, emissive: 0x300000,
    props: (g, k) => {
      const h = k.head(), r = h.size.x, horn = k.std(0x1a1410, { roughness: 0.4 });
      for (const s of [1, -1]) { // big curled goat horns
        for (let i = 0; i < 4; i++) {
          const c = k.mesh(new THREE.ConeGeometry(r * (0.16 - i * 0.03), r * 0.45, 7), horn,
            h.top.clone().add(new V(s * r * (0.25 + i * 0.14), -r * 0.05 + i * r * 0.22 - (i > 2 ? r * 0.25 : 0), -i * r * 0.08)), /head/i, [-0.3 * i, 0, -s * (0.5 + i * 0.45)]);
          c.castShadow = true;
        }
      }
      // the long red tongue, and a collar of sleigh bells
      k.mesh(new THREE.BoxGeometry(r * 0.16, r * 0.04, r * 0.7), k.std(0xd02040, { roughness: 0.3 }), h.chin.clone().add(new V(0, -r * 0.1, r * 0.3)), /head/i, [0.7, 0, 0]);
      k.collar(k.boneWorld(/neck/i), r * 0.55, { spikes: 10 });
      k.santaHat(h.top.clone().add(new V(r * 0.05, -h.size.y * 0.1, 0)), r * 0.22, { tilt: 0.5 });
    },
    lines: ['KRAMPUS RISES FROM THE FLAMES!', 'YOUR FINAL GIFT IS AGONY!', 'Into the sack. INTO THE SACK.', "Santa's dead. I'm what's left."],
  },
};
for (const [id, d] of Object.entries(ENEMY_TYPES)) d.id = id;
