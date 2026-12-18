import * as THREE from 'three';

// All textures are drawn on canvases at runtime: no image files to ship.

let seed = 1337;
export function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
export const rr = (a, b) => a + (b - a) * rand();

export function canvasTex(w, h, draw, { repeat = null, srgb = true, filter = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (!filter) { t.magFilter = THREE.NearestFilter; }
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

function noise(g, w, h, amount, alpha = 0.08) {
  for (let i = 0; i < amount; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha * 0.6})`;
    const s = rr(1, 4);
    g.fillRect(rand() * w, rand() * h, s, s);
  }
}

// THE carpet. Fake persian rug, mom's pride and joy.
export function carpetTex() {
  return canvasTex(1024, 768, (g, w, h) => {
    g.fillStyle = '#7a0f12'; g.fillRect(0, 0, w, h);
    const border = (inset, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
    g.fillStyle = '#1c1a3a'; g.fillRect(30, 30, w - 60, h - 60);
    g.fillStyle = '#8e1518'; g.fillRect(70, 70, w - 140, h - 140);
    border(30, '#d9a441', 6); border(70, '#d9a441', 6); border(50, '#e8d5a8', 2);
    // border motifs
    for (let x = 60; x < w - 40; x += 34) { diamond(g, x, 50, 10, '#d9a441'); diamond(g, x, h - 50, 10, '#d9a441'); }
    for (let y = 60; y < h - 40; y += 34) { diamond(g, 50, y, 10, '#d9a441'); diamond(g, w - 50, y, 10, '#d9a441'); }
    // field pattern
    for (let y = 110; y < h - 90; y += 46) for (let x = 110; x < w - 90; x += 46) {
      diamond(g, x, y, 7, (x + y) % 92 === 0 ? '#e8d5a8' : '#2a2050');
    }
    // central medallion
    g.save(); g.translate(w / 2, h / 2);
    for (let r = 230, i = 0; r > 20; r -= 32, i++) {
      g.fillStyle = ['#1c1a3a', '#d9a441', '#a0191c', '#e8d5a8', '#1c1a3a', '#d9a441', '#7a0f12'][i % 7];
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 8) {
        const rad = r * (a / (Math.PI / 8) % 2 < 1 ? 1 : 0.82);
        g.lineTo(Math.cos(a) * rad * 1.35, Math.sin(a) * rad);
      }
      g.fill();
    }
    g.restore();
    noise(g, w, h, 9000, 0.1);
  });
}
function diamond(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.fill();
}

// The puke. Glögg, almonds, raisins, orange slices. Transparent decal.
export function stainTex(kind = 'glogg') {
  const pal = {
    glogg: ['rgba(110,8,30,', 'rgba(150,20,45,', 'rgba(70,0,20,'],
    gravy: ['rgba(90,50,15,', 'rgba(120,70,25,', 'rgba(60,30,8,'],
    blood: ['rgba(120,0,0,', 'rgba(160,10,10,', 'rgba(70,0,0,'],
  }[kind];
  return canvasTex(512, 512, (g, w, h) => {
    const blob = (x, y, r, c) => {
      g.fillStyle = c; g.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.3) {
        const rad = r * rr(0.7, 1.25);
        g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      g.fill();
    };
    blob(256, 256, 150, pal[0] + '0.85)');
    for (let i = 0; i < 40; i++) {
      const a = rand() * Math.PI * 2, d = rr(60, 230);
      blob(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, rr(6, 40), pal[(i % 3)] + rr(0.6, 0.9) + ')');
    }
    blob(240, 250, 90, pal[2] + '0.6)');
    if (kind === 'glogg') {
      for (let i = 0; i < 26; i++) { // raisins and almonds
        g.fillStyle = i % 2 ? '#2a0a10' : '#e8d0a0';
        g.beginPath(); g.ellipse(rr(140, 370), rr(140, 370), rr(4, 7), rr(3, 4), rand() * 3, 0, 7); g.fill();
      }
      for (let i = 0; i < 5; i++) { // orange slices
        const x = rr(150, 360), y = rr(150, 360), r = rr(14, 22);
        g.fillStyle = '#f08a1a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = '#ffc15a'; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill();
        g.strokeStyle = '#f6a43a'; g.lineWidth = 2;
        for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k * 0.785) * r * 0.8, y + Math.sin(k * 0.785) * r * 0.8); g.stroke(); }
      }
    }
  });
}

export function woodTex(base = '#5a3a22') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      g.fillStyle = `rgba(0,0,0,${rr(0, 0.25)})`; g.fillRect(0, y, w, 64);
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y, w, 3);
      const off = rr(0, w); g.fillRect(off, y, 3, 64);
      for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(30,15,5,.25)'; g.fillRect(0, y + rr(4, 60), w, 1); }
    }
    noise(g, w, h, 3000, 0.08);
  }, { repeat: [4, 4] });
}

export function tileTex(c1, c2, n = 8, grout = 'rgba(0,0,0,.35)') {
  return canvasTex(512, 512, (g, w, h) => {
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? c1 : c2; g.fillRect(x * s, y * s, s, s);
    }
    g.strokeStyle = grout; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    noise(g, w, h, 4000, 0.07);
    for (let i = 0; i < 6; i++) { // grime
      g.fillStyle = `rgba(60,40,20,${rr(0.05, 0.15)})`; g.beginPath(); g.arc(rand() * w, rand() * h, rr(20, 70), 0, 7); g.fill();
    }
  }, { repeat: [4, 4] });
}

export function snowTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#dfe7f0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${rand() < 0.5 ? '170,185,210' : '255,255,255'},${rr(0.1, 0.4)})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, rr(3, 22), 0, 7); g.fill();
    }
    for (let i = 0; i < 5; i++) { // yellow snow, obviously
      g.fillStyle = 'rgba(220,190,40,.35)'; g.beginPath(); g.arc(rand() * w, rand() * h, rr(6, 14), 0, 7); g.fill();
    }
  }, { repeat: [10, 10] });
}

export function asphaltTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3b3d44'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 14000, 0.15);
    g.fillStyle = '#e0c040'; for (let x = 0; x < w; x += 128) g.fillRect(x + 20, h / 2 - 6, 80, 12);
    g.fillStyle = 'rgba(230,235,245,.7)';
    for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(rand() * w, rand() < .5 ? rr(0, 60) : rr(h - 60, h), rr(5, 30), 0, 7); g.fill(); }
  }, { repeat: [12, 1] });
}

export function brickTex(base = '#7b2f22', mortar = '#c9b9a0') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 64;
    for (let y = 0, r = 0; y < h; y += bh, r++) for (let x = -(r % 2) * bw / 2; x < w; x += bw) {
      const v = rr(-18, 18);
      g.fillStyle = shade(base, v); g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
    noise(g, w, h, 5000, 0.1);
  }, { repeat: [3, 1] });
}

export function wallpaperTex(bg = '#4d6b3a', stripe = '#3d5a2c', motif = '#c9a54a') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = stripe; g.fillRect(x, 0, 22, h); }
    for (let y = 30; y < h; y += 80) for (let x = 43; x < w; x += 64) { // tiny xmas trees
      g.fillStyle = motif; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 9, y + 8); g.lineTo(x - 9, y + 8); g.fill();
    }
    // nicotine and water damage
    for (let i = 0; i < 8; i++) {
      const gr = g.createRadialGradient(rand() * w, rand() * h, 0, rand() * w, rand() * h, rr(60, 160));
      gr.addColorStop(0, 'rgba(120,90,20,.25)'); gr.addColorStop(1, 'rgba(120,90,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    noise(g, w, h, 3000, 0.06);
  }, { repeat: [3, 1] });
}

export function plainTex(base, grime = 0.08, repeat = [4, 4]) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    noise(g, w, h, 2500, grime);
  }, { repeat });
}

export function stoneTex(base = '#3a3436') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#1c1819'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * -40; x < w; x += 80) {
      g.fillStyle = shade(base, rr(-15, 15)); g.fillRect(x + 3, y + 3, 74, 58);
    }
    noise(g, w, h, 6000, 0.12);
  }, { repeat: [4, 4] });
}

// Footpath paving: square slabs with snow packed into the joints (4 x 4 slabs per tile).
export function pavingTex(base = '#6e6a70') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#aab2c0'; g.fillRect(0, 0, w, h); // dirty snow in the joints
    for (let y = 0, r = 0; y < h; y += 128, r++) for (let x = -(r % 2) * 64; x < w; x += 128) {
      g.fillStyle = shade(base, rr(-12, 12)); g.fillRect(x + 3, y + 3, 122, 122);
    }
    g.fillStyle = 'rgba(230,236,246,.55)'; // slush and footprints
    for (let i = 0; i < 24; i++) { g.beginPath(); g.ellipse(rand() * w, rand() * h, rr(6, 10), rr(12, 18), rr(0, 3), 0, 7); g.fill(); }
    noise(g, w, h, 6000, 0.1);
  }, { repeat: [4, 4] });
}

export function iceTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a8d4ec'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      g.beginPath(); let x = rand() * w, y = rand() * h; g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += rr(-60, 60); y += rr(-60, 60); g.lineTo(x, y); }
      g.stroke();
    }
    noise(g, w, h, 3000, 0.05);
  }, { repeat: [4, 4] });
}

export function gingerTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a5622a'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 8000, 0.12);
    g.strokeStyle = '#fff6ec'; g.lineWidth = 7; g.lineCap = 'round';
    for (let y = 40; y < h; y += 120) { // icing squiggles
      g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 16) * 9);
      g.stroke();
    }
  }, { repeat: [2, 1] });
}

function shade(hex, v) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, ((n >> s) & 255) + v));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

// Signs with optional blood drips. lines: string or array of strings.
export function signTex(lines, { w = 512, h = 160, bg = '#1a0303', fg = '#ffdca0', border = '#a01010',
  font = 'Impact, "Arial Black", sans-serif', drip = false, glow = null, size = null, sub = null } = {}) {
  lines = Array.isArray(lines) ? lines : [lines];
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length + (sub ? 0.6 : 0);
    let fs = size || Math.min(h / (n * 1.15), 90);
    g.font = `900 ${fs}px ${font}`;
    const maxW = Math.max(...lines.map((l) => g.measureText(l).width));
    if (maxW > w * 0.9) { fs *= (w * 0.9) / maxW; g.font = `900 ${fs}px ${font}`; }
    if (glow) { g.shadowColor = glow; g.shadowBlur = 18; }
    g.fillStyle = fg;
    const total = lines.length * fs * 1.1 + (sub ? fs * 0.6 : 0);
    let y = h / 2 - total / 2 + fs * 0.55;
    lines.forEach((l) => { g.fillText(l, w / 2, y); y += fs * 1.1; });
    g.shadowBlur = 0;
    if (sub) { g.font = `700 ${fs * 0.42}px "Trebuchet MS", sans-serif`; g.fillText(sub, w / 2, y - fs * 0.2); }
    if (drip) {
      g.fillStyle = '#b80d0d';
      for (let i = 0; i < 16; i++) {
        const x = rr(w * 0.1, w * 0.9), y0 = rr(h * 0.55, h * 0.75), len = rr(8, h * 0.3);
        g.fillRect(x, y0, 4, len); g.beginPath(); g.arc(x + 2, y0 + len, 4, 0, 7); g.fill();
      }
    }
  });
}

// Mom. Shocked. Forever.
export function momPortraitTex() {
  return canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#3a2410'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6a5a7a'; g.fillRect(16, 16, w - 32, h - 32);
    g.fillStyle = '#b02030'; g.beginPath(); g.ellipse(128, 300, 100, 90, 0, Math.PI, 0); g.fill(); // cardigan
    g.fillStyle = '#ddd'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(70 + i * 15, 92 + Math.sin(i) * 8, 16, 0, 7); g.fill(); } // perm
    g.fillStyle = '#f0c8a8'; g.beginPath(); g.ellipse(128, 150, 62, 78, 0, 0, 7); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 4; // glasses
    g.beginPath(); g.arc(102, 135, 20, 0, 7); g.stroke(); g.beginPath(); g.arc(154, 135, 20, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(102, 135, 13, 0, 7); g.fill(); g.beginPath(); g.arc(154, 135, 13, 0, 7); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(102, 137, 5, 0, 7); g.fill(); g.beginPath(); g.arc(154, 137, 5, 0, 7); g.fill();
    g.fillStyle = '#5a0010'; g.beginPath(); g.ellipse(128, 195, 18, 26, 0, 0, 7); g.fill(); // O mouth
    g.fillStyle = '#f0c8a8'; // hands on cheeks
    g.beginPath(); g.ellipse(58, 175, 18, 30, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(198, 175, 18, 30, -0.3, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'italic 16px Georgia'; g.textAlign = 'center'; g.fillText('MOM, 1987', 128, 306);
  });
}

// Simple "screen" texture for TVs / slideshows
export function screenTex(text, bg = '#0a2a4a', fg = '#bfe8ff') {
  return signTex(text, { w: 320, h: 200, bg, fg, border: '#111', font: '"Trebuchet MS", sans-serif' });
}

// ---- floors and walls for indoor places (dungeon zones pick one per room) ----

// wall-to-wall carpet, optionally with a small repeating pattern (care homes, grottos, living rooms)
export function rugTex(base = '#6a2a2a', fleck = '#8a3a3a', pattern = null) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = rand() < 0.5 ? fleck : 'rgba(0,0,0,.15)'; g.fillRect(rand() * w, rand() * h, 1.5, 1.5); }
    if (pattern) {
      g.fillStyle = pattern;
      for (let y = 16; y < h; y += 64) for (let x = 16 + (y % 128 ? 32 : 0); x < w; x += 64) {
        g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 8, y); g.lineTo(x, y + 8); g.lineTo(x - 8, y); g.fill();
      }
    }
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(40,30,10,${rr(0.05, 0.12)})`; g.beginPath(); g.arc(rand() * w, rand() * h, rr(10, 40), 0, 7); g.fill(); }
  });
}

// vinyl flooring in big sheets with a faint speckle (laundry, kitchens, corridors)
export function linoTex(base = '#c8c0a8') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    noise(g, w, h, 3000, 0.07);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(rand() * w, rand() * h, rr(20, 60), 2); } // scuffs
  });
}

// polished stone squares with veins (mall)
export function marbleTex(c1 = '#e8e4dc', c2 = '#d0ccc4') {
  return canvasTex(512, 512, (g, w, h) => {
    const s = 128;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = (x + y) / s % 2 ? c1 : c2; g.fillRect(x, y, s, s); }
    g.strokeStyle = 'rgba(120,110,100,.25)'; g.lineWidth = 1.5;
    for (let i = 0; i < 30; i++) { g.beginPath(); let x = rand() * w, y = rand() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(-50, 50); y += rr(-50, 50); g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2;
    for (let i = 0; i <= w; i += s) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.fillStyle = 'rgba(80,60,40,.12)'; // slush tracked in from the street
    for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(rand() * w, rand() * h, rr(5, 8), rr(10, 14), rr(0, 3), 0, 7); g.fill(); }
  });
}

// the inside of an oven: a black enamel floor under a wire rack
export function grateTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3a2a24'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(rand() * w, rand() * h, 0, rand() * w, rand() * h, rr(30, 90)); gr.addColorStop(0, 'rgba(90,40,10,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    g.strokeStyle = '#8a8a90'; g.lineWidth = 3;
    for (let x = 16; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, 4); g.lineTo(w, 4); g.stroke();
  });
}

// a hedge with snow on it
export function hedgeTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1f3a22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = rand() < 0.5 ? '#2a4a2c' : '#16301a'; g.beginPath(); g.arc(rand() * w, rand() * h, rr(3, 7), 0, 7); g.fill(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(235,242,250,${rr(0.4, 0.9)})`; g.beginPath(); g.arc(rand() * w, rand() * h * 0.6, rr(3, 10), 0, 7); g.fill(); }
  });
}

// wallpaper under a crust of frost
export function frostedTex(bg = '#9aa8b8', stripe = '#8a98a8') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = stripe; g.fillRect(x, 0, 22, h); }
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(240,248,255,.9)'); gr.addColorStop(0.5, 'rgba(240,248,255,.2)'); gr.addColorStop(1, 'rgba(240,248,255,.5)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
    for (let i = 0; i < 60; i++) { g.beginPath(); let x = rand() * w, y = rand() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(-25, 25); y += rr(-25, 25); g.lineTo(x, y); } g.stroke(); }
  });
}
