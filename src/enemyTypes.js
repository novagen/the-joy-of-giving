import * as THREE from 'three';
import { Vector3 as V } from 'three';

// Every monster in the game. Models (see tools/enemies/README.md for where they come from):
//   Quaternius Ultimate Monsters (CC0): orc, ninja, bunny, yeti, demon, mushroomking, chicken,
//     greenblob, pinkblob, mushnub, cat, ghost, bat_demon
//   Quaternius Zombie Apocalypse Kit (CC0): zombie_ribcage, zombie_arm
//   Quaternius Ultimate Animated Animals (CC0): stag, wolf
//   Quaternius Characters: Fantasy Races and Bestiary, free Standard versions (Quaternius Asset
//     License: free for games, the raw files are not redistributed): orc_m
//   Modelled in Blender and painted by Gemini on the heroes' rig: mob_* (tools/mobs), boss_*
//     (tools/bosses/cloud, tools/blender-bosses), town_* (tools/townsfolk)
//
// A type: model (or models: [several bodies, one picked per spawn]), family (which clip names it has), h (height in metres), hp, dmg [min, max],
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
  // The mall's mobs are modelled in Blender on the heroes' rig and painted by Gemini (tools/mobs),
  // a she and a he of each, so a pack is never a row of clones.
  shopper: {
    name: 'Black Friday Zombie', models: ['mob_shopper_f', 'mob_shopper_m'], family: 'shambler', h: 1.85, hp: 12, dmg: [2, 4], walk: 0.9, run: 2.7, reach: 0.75, rate: 1.4, fx: 'blood',
    anims: { run: 'Jog_Fwd_Loop', attack: ['Zombie_Scratch', 'Melee_Hook'] }, walkAnim: 1.1,
    lines: ['MINE!', 'DOORBUSTER!', 'Is this the line?', 'BRAAAINS... and a waffle iron.', 'I was here since FOUR AM!', 'Seventy percent off YOUR FACE!'],
  },
  doorbuster: {
    name: 'Doorbuster', models: ['mob_doorbuster', 'mob_doorbuster_f'], family: 'human', h: 1.9, hp: 24, dmg: [3, 6], walk: 0.7, run: 2.1, reach: 0.85, rate: 1.7, radius: 0.5, fx: 'blood',
    anims: { attack: ['Punch_Cross', 'Melee_Hook'] }, walkAnim: 0.8, runAnim: 0.85,
    lines: ['RECEIPT? WHAT RECEIPT?', 'I was here FIRST.', 'Sixty percent off YOUR TEETH.', 'LAST ONE! MINE!', 'Out of my WAY, you festive little prick!'],
  },
  // The four bosses of tracks 2-5 are modelled in Blender on the heroes' rig and painted by Gemini
  // (tools/bosses/cloud), so they share the human animation clips.
  mallsanta: {
    name: 'Mall Santa', model: 'boss_mallsanta', family: 'human', h: 2.5, hp: 75, dmg: [5, 9], walk: 0.9, run: 2.3, reach: 1.15, rate: 1.6, radius: 0.6, fx: 'blood',
    anims: { attack: ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'] }, walkAnim: 0.85,
    lines: ['HO. HO. HOLD STILL.', 'Sit on my lap. SIT.', "You're on the list. The OTHER list.", "WHAT'S UNDER THE TREE? A BOXING GLOVE FROM FUCKING ME!", 'Everyone gets a punch in the face!'],
  },
  // ---------- 3: Baste the Beast (the kitchen) ----------
  // The kitchen, bakery and hoarfrost mobs are modelled in Blender on their own Quaternius rigs and
  // clips (tools/mobs/beasts), two bodies each, flat colours, no paint or props here.
  turkey: {
    name: 'Undercooked Turkey', models: ['mob_turkey', 'mob_turkey_b'], family: 'blob', h: 1.1, hp: 14, dmg: [2, 5], walk: 1.0, run: 3.0, reach: 0.6, rate: 1.2, fx: 'blood',
    runAnim: 1.8,
    lines: ['GOBBLE GOBBLE MOTHERFUCKER', '*salmonella noises*', 'Untie me, you kinky bastard!', 'Get your hand OUT of there!'],
  },
  gravy: {
    name: 'Gravy Blob', models: ['mob_gravy', 'mob_gravy_b'], family: 'blob', h: 1.0, hp: 10, dmg: [2, 3], walk: 0.8, run: 2.4, reach: 0.5, rate: 1.1, fx: 'glogg',
    runAnim: 1.6, lines: ['*lumpy bubbling*', 'Nobody served sweetcorn.', 'I have a skin on me and I am not ashamed.'],
  },
  ham: {
    name: 'Christmas Ham Jelly', models: ['mob_ham', 'mob_ham_b'], family: 'blob', h: 1.1, hp: 16, dmg: [2, 4], walk: 0.8, run: 2.2, reach: 0.5, rate: 1.2, fx: 'blood',
    runAnim: 1.5, lines: ['*wobbles aggressively*', 'Eyes up here, the pineapples are taken.', 'Get your fork out of my arse.'],
  },
  beast: {
    name: 'THE BEAST', model: 'boss_beast', family: 'human', h: 2.3, hp: 90, dmg: [5, 9], walk: 0.8, run: 2.4, reach: 1.0, rate: 1.5, radius: 0.75, fx: 'crumbs',
    anims: { attack: ['Punch_Cross', 'Melee_Hook'] }, walkAnim: 0.8, runAnim: 0.9,
    lines: ['BASTE ME.', 'PREHEAT. THE OVEN. NOW!', 'KNEEL TO THE HAM.', 'IT IS MOIST AS THE GRAVE!', 'IT IS DONE WHEN I SAY!', 'The ham alone walks out alive.'],
  },
  // ---------- 4: Merry or Else (the bakery) ----------
  gingerninja: {
    name: 'Gingerdread Ninja', models: ['mob_gingerninja', 'mob_gingerninja_b'], family: 'big', h: 1.6, hp: 20, dmg: [3, 6], walk: 1.2, run: 3.4, reach: 0.95, rate: 1.1, fx: 'crumbs',
    lines: ['Run run as fast as you... no.', 'Not the gumdrop buttons!', 'Read my back, fatty.', 'These raisins are NOT for you.'],
  },
  gingerbunny: {
    name: 'Gingerbread Bunny', models: ['mob_gingerbunny', 'mob_gingerbunny_b'], family: 'big', h: 1.7, hp: 22, dmg: [3, 6], walk: 1.0, run: 3.0, reach: 0.9, rate: 1.3, fx: 'crumbs',
    lines: ['Merry. Or. ELSE.', 'Bite my ears off. I dare you.', 'Somebody already did. HE IS DEAD NOW.', 'Centrefold of the Advent calendar, baby.'],
  },
  gumdrop: {
    name: 'Gumdrop Goon', models: ['mob_gumdrop', 'mob_gumdrop_b'], family: 'blob', h: 1.05, hp: 12, dmg: [2, 4], walk: 0.9, run: 2.6, reach: 0.5, rate: 1.1, fx: 'candy',
    runAnim: 1.6, lines: ['*sticky squelching*', 'Five second rule, pal.', 'That is not my hair.'],
  },
  muffinking: {
    name: 'The Muffin King', model: 'boss_muffinking', family: 'human', h: 2.5, hp: 95, dmg: [6, 10], walk: 0.8, run: 2.2, reach: 1.1, rate: 1.6, radius: 0.65, fx: 'crumbs',
    anims: { attack: ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'] },
    lines: ['Gingerbread men have RISEN.', 'You will be merry. MERRY!', 'Merry. Or. ELSE.', 'Put on the sweater. Now smile. WIDER!', 'I ate the star. It BURNS.'],
  },
  // ---------- 5: Mrs Claus - Queen of the Night (the dungeon) ----------
  // Mrs Claus' staff are Blender + Gemini models too (tools/mobs).
  naughtyelf: {
    name: 'Naughty Elf', model: 'mob_elf_m', family: 'human', h: 1.8, hp: 22, dmg: [4, 7], walk: 1.0, run: 3.2, reach: 0.8, rate: 1.2, fx: 'blood',
    anims: { attack: ['Melee_Hook', 'Sword_Regular_A', 'Punch_Jab'] },
    lines: ['Yes, Mistress!', 'Every naughty elf gets the whip tonight!', 'I LIKE it.', 'Bend over, it says NAUGHTY on it for a reason!'],
  },
  naughtyelf_f: {
    name: 'Very Naughty Elf', model: 'mob_elf_f', family: 'human', h: 1.8, hp: 20, dmg: [4, 7], walk: 1.0, run: 3.3, reach: 0.85, rate: 1.1, fx: 'glitter',
    anims: { attack: ['Sword_Attack', 'Melee_Hook'] },
    lines: ['Kneel.', 'Safe word? Never heard of it.', 'The workshop is ON FIRE!', 'Tinsel. On. Your. ARSE.'],
  },
  gimp: {
    name: 'Gimp Goblin', model: 'mob_gimp', family: 'human', h: 1.2, hp: 14, dmg: [3, 5], walk: 1.2, run: 3.6, reach: 0.6, rate: 0.9, fx: 'blood',
    anims: { attack: ['Punch_Jab', 'Punch_Cross'] }, runAnim: 1.3,
    lines: ['MMMPH!', 'MMMMPH MMPH!!', '*jingle jingle*'],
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
    // modelled in Blender (tools/blender-bosses): dead Santa's hood, glowing eyes, beard of blood, fairy-light noose, the list
    name: 'Ghost of Christmas Yet To Come', model: 'boss_futureghost', family: 'fly', h: 2.99, hp: 100, dmg: [6, 11], walk: 1.0, run: 2.6, reach: 1.1, rate: 1.5, radius: 0.7, fx: 'ice', hover: 0.4,
    lines: ['Your future: the carpet. Forever.', 'Jingle bells. DEATH AWAITS.', 'Santa died tonight. He still has his list.'],
  },
  // ---------- 7: Wheels of Yule (the retirement home) ----------
  // The home's residents are Blender + Gemini models (tools/mobs).
  nana: {
    name: 'Nana Zombie', model: 'mob_nana', family: 'shambler', h: 1.68, hp: 24, dmg: [4, 7], walk: 0.6, run: 2.0, reach: 0.75, rate: 1.4, fx: 'blood',
    anims: { attack: ['Zombie_Scratch', 'Melee_Hook'] }, walkAnim: 0.8, runAnim: 1.8,
    lines: ['Come here, you little brat.', 'You never call.', "I'm not drunk, I'm festive.", 'I knitted you something. It is a NOOSE.'],
  },
  grandpa: {
    name: 'Grandpa Zombie', model: 'mob_grandpa', family: 'shambler', h: 1.8, hp: 32, dmg: [4, 8], walk: 0.55, run: 1.8, reach: 0.85, rate: 1.6, radius: 0.5, fx: 'blood',
    anims: { attack: ['Melee_Hook', 'Zombie_Scratch'] }, walkAnim: 0.75, runAnim: 1.7,
    lines: ['IN MY DAY WE PUNCHED UPHILL BOTH WAYS.', 'Get off my lawn. Get off my CARPET.', 'My arse is OUT and I do not CARE.'],
  },
  nanacat: {
    name: "Nana's Cat", model: 'cat', family: 'blob', h: 0.8, hp: 12, dmg: [3, 5], walk: 1.2, run: 3.8, reach: 0.5, rate: 0.8, fx: 'blood', runAnim: 2,
    lines: ['*hisses in Swedish*'],
  },
  bingo: {
    name: 'Bingo Caller', model: 'mob_bingo', family: 'human', h: 1.95, hp: 20, dmg: [4, 6], walk: 0.8, run: 2.4, reach: 0.7, rate: 1.2, fx: 'sparks',
    anims: { attack: ['Melee_Hook', 'Punch_Jab'] },
    lines: ['B-4! B-4 you DIE!', 'Two fat ladies! EIGHTY-EIGHT!', 'Legs eleven! Not for long!', 'Kelly\'s eye! Number one! Now it\'s out!'],
  },
  jenkins: {
    // modelled in Blender (tools/blender-bosses): V8 wheelchair welded to his arse, gown, nappy, harpoon, flamethrower wreath
    name: 'Old Man Jenkins', model: 'boss_jenkins', family: 'zombie', h: 2.89, hp: 120, dmg: [7, 12], walk: 0.6, run: 2.0, reach: 1.1, rate: 1.6, radius: 0.7, fx: 'blood',
    lines: ['Reindeer skull on the hood, because...', 'WHEELS OF YUUUULE!', 'Come here, you little brats.', 'Now where did I put my teeth.'],
  },
  // ---------- 8: Hoarfrost (the frozen neighbour's) ----------
  yeti: {
    name: 'Abominable Snowman', models: ['mob_yeti', 'mob_yeti_b'], family: 'big', h: 2.6, hp: 50, dmg: [6, 10], walk: 0.9, run: 2.6, reach: 1.1, rate: 1.6, radius: 0.6, fx: 'ice',
    lines: ['On the twelfth day of Christmas my snowman gave to me...', '*cold, wet breathing*', "Don't eat the yellow snow. It's MINE.", '*hic* ...one more glogg... *BLEURGH*'],
  },
  feralreindeer: {
    name: 'Feral Reindeer', models: ['mob_feralreindeer', 'mob_feralreindeer_b'], family: 'deer', h: 2.3, hp: 38, dmg: [5, 9], walk: 1.0, run: 4.0, reach: 1.1, rate: 1.4, radius: 0.55, fx: 'blood', turn: 5,
    lines: ['*the reindeer scream*', '*hooves on the roof*', '*electrical humming*'],
  },
  frostwolf: {
    name: 'Frost Wolf', models: ['mob_frostwolf', 'mob_frostwolf_b'], family: 'deer', h: 1.3, hp: 26, dmg: [4, 7], walk: 1.2, run: 4.2, reach: 0.8, rate: 1.0, fx: 'ice',
    anims: { attack: ['Attack'] },
    lines: ['*howls Silent Night*', '*chews elf*', 'Who is a good boy? NOT ME.'],
  },
  rudolph: {
    // modelled in Blender (tools/blender-bosses): nuclear nose, machine guns, fairy lights and a thong in the antlers
    name: 'Rudolph, the Red-Nosed Bastard', model: 'boss_rudolph', family: 'deer', h: 3.12, hp: 150, dmg: [8, 13], walk: 1.0, run: 3.8, reach: 1.4, rate: 1.5, radius: 0.75, fx: 'blood', turn: 4,
    lines: ["You'll go down in HISTORY.", 'All of the other reindeer... are DEAD.', "It glows because it's NUCLEAR WASTE."],
  },
  // ---------- 9: Sleigh Bells of Slaughter (the church) ----------
  // The choir imps and cultists are Blender + Gemini models (tools/mobs); demon and hellbat are still stock.
  choirimp: {
    name: 'Choir Imp', model: 'mob_choirimp', family: 'human', h: 1.5, hp: 30, dmg: [6, 9], walk: 1.1, run: 3.4, reach: 0.95, rate: 1.1, fx: 'hellfire',
    anims: { attack: ['Punch_Jab', 'Punch_Cross'] }, runAnim: 1.2,
    lines: ['Haaaaark the herald... SCREAM!', 'Mary plays black metal masses.', 'Fa la la la la, we are ALL gonna DIE!'],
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
    name: 'Carol Cultist', model: 'mob_cultist', family: 'human', h: 2.0, hp: 48, dmg: [6, 10], walk: 0.9, run: 2.6, reach: 1.1, rate: 1.5, radius: 0.5, fx: 'blood',
    anims: { attack: ['Punch_Jab', 'Punch_Cross'] }, walkAnim: 0.85, // robes: no wide-stance swings
    lines: ['Fa la la la... SACRIFICE.', 'Deck the halls with YOUR INTESTINES.', 'Silent night... SILENT FOREVER.'],
  },
  satanclaus: {
    // modelled in Blender (tools/blender-bosses): coat, burning beard, cyborg eye, candy-cane scythe, organ sack
    name: 'Satan Claus', model: 'boss_satanclaus', family: 'big', h: 3.58, hp: 240, dmg: [10, 16], walk: 0.9, run: 2.6, reach: 1.6, rate: 1.6, radius: 0.85, fx: 'hellfire',
    lines: ["He knows when you've been sleeping. He WATCHED.", 'HO HO HO. HELL. HELL. HELL.', 'Merry Christmas, motherfucker.'],
  },
  // ---------- the final boss, summoned at the town square with every boss trophy ----------
  krampus: {
    // modelled in Blender (tools/blender-bosses): horns, tongue, bells, chains, Santa's hat and beard as trophies, a basket of kid
    name: 'Krampus', model: 'boss_krampus', family: 'big', h: 4.48, hp: 600, dmg: [12, 20], walk: 1.0, run: 2.9, reach: 1.8, rate: 1.5, radius: 1.0, fx: 'hellfire',
    lines: ['KRAMPUS RISES FROM THE FLAMES!', 'YOUR FINAL GIFT IS AGONY!', 'Into the sack. INTO THE SACK.', "Santa's dead. I'm what's left."],
  },
};
for (const [id, d] of Object.entries(ENEMY_TYPES)) d.id = id;
