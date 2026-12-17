// Bakes the enemy models in tools/enemies/vendor (see fetch.sh) into small game-ready GLBs in
// src/assets/models/enemies: only the animations the game uses, WebP textures, quantized vertices.
// Usage: node tools/enemies/bake.mjs   (needs: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions sharp)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, textureCompress, resample } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const vendor = path.join(here, 'vendor');
const out = path.resolve(here, '../../src/assets/models/enemies');

const BIG = ['Idle', 'Walk', 'Run', 'Punch', 'Weapon', 'HitReact', 'Death'];
const BLOB = ['Idle', 'Walk', 'Bite_Front', 'HitRecieve', 'Death', 'Jump'];
const FLY = ['Flying_Idle', 'Fast_Flying', 'Punch', 'Headbutt', 'HitReact', 'Death'];
const ZOMBIE = ['Idle', 'Walk', 'Run', 'Run_Arms', 'Punch', 'Idle_Attack', 'HitReact', 'Death', 'Crawl', 'Jump'];
const FOLK = ['Idle', 'Walk', 'Run', 'Wave', 'Yes', 'No', 'HitReact', 'Punch', 'Duck'];
// the survivors carry a whole armoury on their bones; only the guitar stays (the busker plays it)
const GUNS = ['Axe', 'Knife', 'Pistol', 'Rifle', 'Shotgun', 'SMG', 'Spear', 'WoodenBat_Barbed', 'WoodenBat_Saw'];
const DEER = ['Idle', 'Walk', 'Gallop', 'Attack_Headbutt', 'Attack_Kick', 'Idle_HitReact1', 'Death'];

// output name: [source file, animations to keep (null = none, humanoids use the shared library)]
const MODELS = {
  zombie: ['Zombie_Basic.gltf', ZOMBIE],
  zombie_chubby: ['Zombie_Chubby.gltf', ZOMBIE],
  zombie_ribcage: ['Zombie_Ribcage.gltf', ZOMBIE],
  zombie_arm: ['Zombie_Arm.gltf', ZOMBIE],
  // townsfolk (the kit's four survivors): src/npcs.js
  folk_lis: ['Characters_Lis.gltf', FOLK, { dropMeshes: GUNS }],
  folk_matt: ['Characters_Matt.gltf', FOLK, { dropMeshes: GUNS }],
  folk_sam: ['Characters_Sam.gltf', FOLK, { dropMeshes: GUNS }],
  folk_shaun: ['Characters_Shaun.gltf', FOLK, { dropMeshes: GUNS }],
  orc: ['Big_Orc.gltf', BIG],
  orc_skull: ['Big_Orc_Skull.gltf', BIG],
  ninja: ['Big_Ninja.gltf', BIG],
  bunny: ['Big_Bunny.gltf', BIG],
  yeti: ['Big_Yeti.gltf', BIG],
  demon: ['Big_Demon.gltf', BIG],
  mushroomking: ['Big_MushroomKing.gltf', BIG],
  chicken: ['Blob_Chicken.gltf', BLOB],
  greenblob: ['Blob_GreenBlob.gltf', BLOB],
  pinkblob: ['Blob_PinkBlob.gltf', BLOB],
  mushnub: ['Blob_Mushnub.gltf', BLOB],
  cat: ['Blob_Cat.gltf', BLOB],
  wizard: ['Blob_Wizard.gltf', BLOB],
  ghost: ['Flying_Ghost.gltf', FLY],
  bat_demon: ['Flying_Demon.gltf', FLY],
  stag: ['Stag.gltf', DEER],
  wolf: ['Wolf.gltf', ['Idle', 'Walk', 'Gallop', 'Attack', 'Idle_HitReact1', 'Death']],
  elf_m: ['Elf_Male.glb', null],
  elf_f: ['Elf_Female.glb', null],
  orc_m: ['Orc_Male.glb', null],
  imp: ['Imp.glb', null],
  puglin: ['Puglin.glb', null],
  // the shared humanoid library: UAL2 (zombie walk, hooks, knockback) on the same skeleton as the heroes
  anims2: ['UAL2_Standard.glb', ['Zombie_Walk_Fwd_Loop', 'Zombie_Idle_Loop', 'Zombie_Scratch', 'Melee_Hook', 'Hit_Knockback', 'Sword_Regular_A', 'OverhandThrow', 'Idle_FoldArms_Loop'], { animOnly: true }],
};

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const only = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
let total = 0;
for (const [name, [file, keep, opts = {}]] of Object.entries(MODELS)) {
  if (only.length && !only.includes(name)) continue;
  const doc = await io.read(path.join(vendor, file));
  const root = doc.getRoot();
  for (const a of root.listAnimations()) if (!keep || !keep.includes(a.getName())) { a.listSamplers().forEach((sm) => sm.dispose()); a.dispose(); }
  // Scale keys and bone translations other than the hips are noise here (and half the file size)
  const hips = new Set(root.listSkins().map((sk) => sk.listJoints()[0]).filter(Boolean));
  for (const a of root.listAnimations()) for (const ch of a.listChannels()) {
    const n = ch.getTargetNode(), p = ch.getTargetPath();
    if (p === 'scale' || (p === 'translation' && !hips.has(n) && !/pelvis|hips|root|body|torso/i.test(n?.getName() || ''))) { ch.getSampler()?.dispose(); ch.dispose(); }
  }
  // ~20 keys per second is plenty for these (the sources are baked at 30-60)
  for (const a of root.listAnimations()) for (const ch of a.listChannels()) {
    const sm = ch.getSampler(), inp = sm.getInput(), outp = sm.getOutput();
    const n = inp.getCount(); if (n < 4) continue;
    const t = inp.getArray(), v = outp.getArray(), w = outp.getElementSize();
    const keepIdx = []; let last = -1;
    for (let i = 0; i < n; i++) if (i === 0 || i === n - 1 || t[i] - last >= 0.05) { keepIdx.push(i); last = t[i]; }
    if (keepIdx.length === n) continue;
    const nt = new Float32Array(keepIdx.length), nv = new Float32Array(keepIdx.length * w);
    keepIdx.forEach((k, j) => { nt[j] = t[k]; for (let c = 0; c < w; c++) nv[j * w + c] = v[k * w + c]; });
    sm.setInput(doc.createAccessor().setType('SCALAR').setArray(nt).setBuffer(inp.getBuffer()));
    sm.setOutput(doc.createAccessor().setType(outp.getType()).setArray(nv).setBuffer(outp.getBuffer()));
  }
  // drop samplers no channel uses and accessors nothing uses (prune misses these)
  for (const a of root.listAnimations()) { const used = new Set(a.listChannels().map((c) => c.getSampler())); for (const sm of a.listSamplers()) if (!used.has(sm)) sm.dispose(); }
  const orphan = () => root.listAccessors().filter((x) => x.listParents().every((p) => p === root));
  orphan().forEach((x) => x.dispose());
  for (const n of root.listNodes()) if (opts.dropMeshes?.includes(n.getName()) && n.getMesh()) { n.getMesh().dispose(); n.dispose(); }
  if (opts.animOnly) { // drop the mannequin, keep the skeleton the clips drive
    for (const n of root.listNodes()) if (n.getMesh()) { n.getMesh().dispose(); n.setSkin(null); }
    for (const s of root.listSkins()) s.dispose();
  }
  await doc.transform(
    resample(), dedup(), prune({ keepLeaves: true }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [512, 512] }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }),
  );
  const dst = path.join(out, name + '.glb');
  fs.writeFileSync(dst, await io.writeBinary(doc));
  const kb = fs.statSync(dst).size / 1024; total += kb;
  console.log(`${name.padEnd(16)} ${kb.toFixed(0).padStart(5)} KB  ${root.listAnimations().map((a) => a.getName()).join(' ')}`);
}
console.log(`total ${(total / 1024).toFixed(2)} MB`);
