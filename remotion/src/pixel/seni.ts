// Pustaka pixel-art HD-2D: palet guideline dipecah jadi tingkat gelap-terang, tekstur ubin dan sprite digambar
// piksel demi piksel di kanvas kecil (filter nearest supaya tetap tajam saat dibesarkan).
// Tokoh mengikuti aturan busana: pria jubah + sorban, wanita gamis + hijab sejajar telapak tangan + cadar, wajah polos.
import * as THREE from 'three';
import { rng } from '../lemo/umum';

const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const keHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
/** k < 0 menggelapkan ke arah tinta malam, k > 0 menerangkan ke arah gading. */
export function tingkat(h: string, k: number) {
  const [r, g, b] = hex(h), [tr, tg, tb] = k < 0 ? hex('#1F2621') : hex('#FFFDF8'), a = Math.abs(k);
  return keHex(r + (tr - r) * a, g + (tg - g) * a, b + (tb - b) * a);
}
/** 4 tingkat: [bayangan, dasar, terang, sorot]. */
export const tangga = (h: string) => [tingkat(h, -.35), h, tingkat(h, .25), tingkat(h, .5)];

export const PX = {
  gading: '#F6F1E7', gading2: '#EFE8DA', sageMuda: '#E3ECE4', sage: '#7FA087', sageTua: '#5E7F68', tinta: '#3F5A45',
  redup: '#6B6358', terakota: '#D98E73', terakotaTua: '#A9563F', persik: '#F3DFD3', gelap: '#2E2A24', malam: '#1F2621',
  malam2: '#2A322C', malam3: '#2F3B33', kulit: '#E3B89C', cahaya: '#FFE9CF',
};

export type Px = (x: number, y: number, c: string) => void;
export function tekstur(w: number, h: number, gambar: (px: Px, c: CanvasRenderingContext2D) => void, ulang = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  const px: Px = (x, y, col) => { if (x < 0 || y < 0 || x >= w || y >= h) return; c.fillStyle = col; c.fillRect(x | 0, y | 0, 1, 1); };
  gambar(px, c);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  if (ulang) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const kotakPx = (px: Px, x: number, y: number, w: number, h: number, c: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };

// ---------- ubin 16×16 ----------
export function ubinBatu(dasar: string, seed = 1) {
  const [b0, b1, b2] = tangga(dasar), r = rng(seed);
  return tekstur(16, 16, (px) => {
    kotakPx(px, 0, 0, 16, 16, b0);
    const batu = [[0, 0, 7, 5], [8, 0, 8, 5], [0, 6, 4, 4], [5, 6, 6, 4], [12, 6, 4, 4], [0, 11, 8, 5], [9, 11, 7, 5]];
    for (const [x, y, w, h] of batu) {
      const c = r() > .5 ? b1 : tingkat(dasar, (r() - .5) * .16);
      kotakPx(px, x, y, w - 1, h - 1, c);
      for (let i = 0; i < w - 2; i++) px(x + i, y, b2);
      px(x, y + 1, b2);
    }
  }, true);
}
export function ubinBata(dasar: string, seed = 2) {
  const [b0, b1, b2] = tangga(dasar), r = rng(seed);
  return tekstur(16, 16, (px) => {
    kotakPx(px, 0, 0, 16, 16, tingkat(dasar, -.18));
    for (let row = 0; row < 4; row++) for (let k = -1; k < 3; k++) {
      const x = k * 8 + (row % 2) * 4, y = row * 4, c = r() > .7 ? b0 : r() > .4 ? b1 : tingkat(dasar, .08);
      kotakPx(px, x, y, 7, 3, c); for (let i = 0; i < 6; i++) px(x + i, y, b2);
    }
  }, true);
}
export function ubinPlester(dasar: string, seed = 3) {
  const [b0, b1, b2] = tangga(dasar), r = rng(seed);
  return tekstur(16, 16, (px) => {
    kotakPx(px, 0, 0, 16, 16, b1);
    for (let i = 0; i < 26; i++) px(r() * 16, r() * 16, r() > .5 ? b2 : tingkat(dasar, -.1));
    for (let i = 0; i < 4; i++) px(r() * 16, r() * 16, b0);
  }, true);
}
export function ubinRumput(dasar: string, seed = 4) {
  const [b0, b1, b2, b3] = tangga(dasar), r = rng(seed);
  return tekstur(16, 16, (px) => {
    kotakPx(px, 0, 0, 16, 16, b1);
    for (let i = 0; i < 40; i++) { const x = r() * 16, y = r() * 16; px(x, y, r() > .5 ? b2 : b0); }
    for (let i = 0; i < 6; i++) { const x = r() * 16, y = r() * 16; px(x, y, b3); px(x, y + 1, b2); }
  }, true);
}
export function ubinKarpet() {
  const [a0, a1] = tangga(PX.terakota), [p0, p1] = tangga(PX.persik);
  return tekstur(16, 16, (px) => {
    kotakPx(px, 0, 0, 16, 16, a1);
    for (let i = 0; i < 16; i++) { px(i, 0, a0); px(i, 15, a0); px(0, i, a0); px(15, i, a0); }
    for (let d = 0; d < 5; d++) { px(8 - d, 3 + d, p1); px(8 + d, 3 + d, p1); px(8 - d, 12 - d, p1); px(8 + d, 12 - d, p1); }
    px(8, 8, p0); px(7, 8, p0); px(8, 7, p0); px(9, 8, p0); px(8, 9, p0);
  }, true);
}
export function ubinKubah(dasar: string) {
  const [b0, b1, b2] = tangga(dasar);
  return tekstur(16, 16, (px) => { kotakPx(px, 0, 0, 16, 16, b1); for (let y = 0; y < 16; y++) { px(0, y, b0); px(8, y, b0); px(1, y, b2); px(9, y, b2); } }, true);
}
export function ubinKayu(dasar: string, seed = 6) {
  const [b0, b1, b2] = tangga(dasar), r = rng(seed);
  return tekstur(16, 16, (px) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y % 4 === 0 ? b0 : (r() > .85 ? b2 : b1)); }, true);
}
/** Langit bergradasi berpita (dithering) khas pixel-art. */
export function langit(atas: string, bawah: string, n = 64) {
  return tekstur(4, n, (px) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < 4; x++) {
      const u = y / (n - 1), pita = Math.floor(u * 7) / 7, cam = ((x + y) % 2) * (1 / 14);
      const [r1, g1, b1] = hex(atas), [r2, g2, b2] = hex(bawah), k = Math.min(1, pita + cam);
      px(x, y, keHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k));
    }
  });
}
/** Gradasi alfa untuk sinar cahaya (putih → transparan). */
export function gradasiSinar() {
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 64; const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,240,215,.9)'); g.addColorStop(1, 'rgba(255,240,215,0)');
  c.fillStyle = g; c.fillRect(0, 0, 8, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- sprite ----------
export function spritePohon(seed = 1, daun = PX.sage) {
  const [d0, d1, d2, d3] = tangga(daun), [k0, k1] = tangga(PX.redup), r = rng(seed);
  return tekstur(24, 32, (px) => {
    kotakPx(px, 10, 20, 4, 12, k1); for (let y = 20; y < 32; y++) px(13, y, k0);
    const bulat = [[12, 11, 9], [7, 15, 6], [17, 15, 6], [12, 6, 6]];
    for (const [cx, cy, rr] of bulat) for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr) {
      const terang = (x + y) < -rr * .4, gelap = (x + y) > rr * .5;
      px(cx + x, cy + y, gelap ? d0 : terang ? (r() > .7 ? d3 : d2) : (r() > .85 ? d2 : d1));
    }
  });
}
export function spritePohonKurma(seed = 1) {
  const [d0, d1, d2] = tangga(PX.sage), [k0, k1] = tangga(PX.redup);
  return tekstur(24, 40, (px) => {
    for (let y = 12; y < 40; y++) { const x = 11 + Math.round(Math.sin(y * .15) * 1.5); px(x, y, k1); px(x + 1, y, y % 3 ? k1 : k0); }
    const daun = (dx: number, dy: number) => { for (let i = 0; i < 10; i++) { const x = 12 + Math.round(dx * i), y = 12 + Math.round(dy * i + i * i * .06); px(x, y, i < 4 ? d2 : d1); px(x, y + 1, d0); } };
    daun(1, -.3); daun(-1, -.3); daun(.8, .2); daun(-.8, .2); daun(.3, -.8); daun(-.3, -.8);
    px(12, 13, PX.terakotaTua); px(11, 14, PX.terakotaTua); px(13, 14, PX.terakotaTua);
  });
}
export function spriteSemak(seed = 2) {
  const [d0, d1, d2] = tangga(PX.sageTua), r = rng(seed);
  return tekstur(16, 9, (px) => { for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) { const dx = (x - 8) / 8, dy = (y - 9) / 9; if (dx * dx + dy * dy < 1) px(x, y, y < 3 ? d2 : r() > .8 ? d0 : d1); } });
}
export function spriteBulan() {
  return tekstur(16, 16, (px) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = (x - 7.5) ** 2 + (y - 7.5) ** 2, b = (x - 10.5) ** 2 + (y - 5.5) ** 2; if (a < 56 && b > 40) px(x, y, a > 40 ? '#F3DFD3' : PX.cahaya); } });
}
export function spriteBintang() {
  return tekstur(5, 5, (px) => { px(2, 0, PX.cahaya); px(2, 4, PX.cahaya); px(0, 2, PX.cahaya); px(4, 2, PX.cahaya); px(1, 2, '#FFFFFF'); px(3, 2, '#FFFFFF'); px(2, 1, '#FFFFFF'); px(2, 3, '#FFFFFF'); px(2, 2, '#FFFFFF'); });
}
export function spriteKunang() {
  return tekstur(3, 3, (px) => { px(1, 1, '#FFF4D6'); px(0, 1, '#F3DFD3'); px(2, 1, '#F3DFD3'); px(1, 0, '#F3DFD3'); px(1, 2, '#F3DFD3'); });
}
export function spriteHati() {
  const [h0, h1, h2, h3] = tangga(PX.terakota);
  return tekstur(30, 26, (px) => {
    for (let y = 0; y < 26; y++) for (let x = 0; x < 30; x++) {
      const u = (x - 14.5) / 12.2, v = 1.22 - y * (2.32 / 25), f = (u * u + v * v - 1) ** 3 - u * u * v ** 3;
      if (f <= 0) { const tepi = f > -.02; px(x, y, tepi ? tingkat(PX.terakotaTua, -.1) : (u - v < -1.1 ? h3 : u - v < -.5 ? h2 : u - v > .6 ? h0 : h1)); }
    }
  });
}
export function spriteLentera() {
  const [l0, l1] = tangga(PX.sageTua);
  return tekstur(12, 22, (px) => {
    kotakPx(px, 5, 0, 2, 2, l0); kotakPx(px, 3, 2, 6, 2, l1); kotakPx(px, 2, 4, 8, 1, l0);
    kotakPx(px, 2, 5, 8, 11, PX.cahaya); for (let y = 5; y < 16; y++) { px(2, y, l1); px(9, y, l0); px(5, y, l1); }
    kotakPx(px, 6, 9, 2, 4, PX.terakota); px(6, 8, '#FFF4D6');
    kotakPx(px, 1, 16, 10, 2, l1); kotakPx(px, 3, 18, 6, 2, l0);
  });
}
export function spriteBurung(f: number) {
  return tekstur(9, 5, (px) => {
    const c = PX.tinta; px(4, 2, c); px(4, 3, c); px(5, 2, c);
    if (f === 0) { px(1, 0, c); px(2, 1, c); px(3, 2, c); px(7, 0, c); px(6, 1, c); } else { px(1, 3, c); px(2, 3, c); px(3, 2, c); px(7, 3, c); px(6, 3, c); }
  });
}

// ---------- tokoh (20×38 per bingkai) ----------
export type Pakaian = 'jubah' | 'jubah2' | 'gamis';
const PAKAIAN: Record<Pakaian, { kain: string; sorban?: string; hijab?: string }> = {
  jubah: { kain: '#F6F1E7', sorban: '#EFE8DA' },
  jubah2: { kain: PX.sage, sorban: '#F6F1E7' },
  gamis: { kain: PX.sageTua, hijab: '#F3DFD3' },
};
export type PoseTokoh = 'berdiri' | 'berjalan' | 'berdoa';
/** Lembar sprite: kolom = bingkai animasi. arah 'depan' (menghadap kamera) atau 'belakang'. */
export function lembarTokoh(pakaian: Pakaian, pose: PoseTokoh, arah: 'depan' | 'belakang') {
  const P = PAKAIAN[pakaian], N = pose === 'berjalan' ? 4 : 2, W = 20, H = 38;
  const [k0, k1, k2] = tangga(P.kain), [s0, s1, s2] = tangga(PX.kulit);
  const tex = tekstur(W * N, H, (px0) => {
    for (let f = 0; f < N; f++) {
      const px: Px = (x, y, c) => px0(f * W + x, y, c);
      const naik = pose !== 'berjalan' && f === 1 ? -1 : 0; // napas: badan atas naik 1 piksel
      const kain = (x: number) => (x >= 12 ? k0 : x <= 6 ? k2 : k1);
      if (P.hijab) {
        // Wanita: hijab panjang sampai sejajar telapak tangan + cadar; gamis sampai mata kaki.
        const [h0, h1, h2] = tangga(P.hijab);
        const hj = (x: number) => (x >= 12 ? h0 : x <= 6 ? h2 : h1);
        for (let y = 0; y <= 24; y++) {
          const lebar = y < 2 ? 3 : y < 10 ? 4 : Math.min(7, 4 + Math.floor((y - 9) / 2));
          for (let x = 10 - lebar; x < 10 + lebar; x++) px(x, y + naik + (y > 9 ? 0 : 0), hj(x));
        }
        if (arah === 'depan') for (let x = 8; x <= 11; x++) px(x, 5 + naik, s1);
        for (let y = 25; y <= 35; y++) for (let x = 3 + Math.floor((35 - y) / 6); x < 17 - Math.floor((35 - y) / 6); x++) px(x, y, kain(x));
        px(3, 24 + naik, s1); px(16, 24 + naik, s1);
      } else {
        // Pria: sorban berlilit + jubah lurus sampai mata kaki.
        const [b0, b1, b2] = tangga(P.sorban!);
        for (let y = 0; y < 5; y++) { const l = y === 0 ? 3 : y === 4 ? 4 : 5; for (let x = 10 - l; x < 10 + l; x++) px(x, y + naik, y % 2 ? b1 : (x > 11 ? b0 : b2)); }
        for (let y = 5; y < 11; y++) { const l = y === 10 ? 2 : 3; for (let x = 10 - l; x < 10 + l; x++) px(x, y + naik, arah === 'depan' ? (x >= 12 ? s0 : x <= 7 ? s2 : s1) : (y < 9 ? b1 : s0)); }
        if (arah === 'belakang') for (let y = 5; y < 13; y++) { px(10, y + naik, b0); px(11, y + naik, b1); }
        px(9, 11 + naik, s0); px(10, 11 + naik, s0);
        for (let y = 12; y <= 35; y++) { const l = y === 12 ? 4 : y < 28 ? 5 : 6; for (let x = 10 - l; x < 10 + l; x++) px(x, y + (y < 22 ? naik : 0), kain(x)); }
        if (arah === 'depan') for (let y = 13; y < 19; y++) px(10, y + naik, k0);
        // Lengan
        if (pose === 'berdoa') {
          for (let y = 13; y < 19; y++) { px(3 + Math.floor((y - 13) / 3), y + naik, k2); px(4, y + naik, k1); px(15, y + naik, k1); px(16 - Math.floor((y - 13) / 3), y + naik, k0); }
          if (arah === 'depan') { kotakPx(px, 6, 15 + naik, 3, 2, s1); kotakPx(px, 11, 15 + naik, 3, 2, s0); }
        } else {
          const ayun = pose === 'berjalan' ? [0, 1, 0, -1][f] : 0;
          for (let y = 13; y < 25; y++) { px(3, y + naik + (y > 18 ? ayun : 0), k2); px(4, y + naik, k1); px(15, y + naik, k1); px(16, y + naik - (y > 18 ? ayun : 0), k0); }
          kotakPx(px, 3, 25 + naik + ayun, 2, 2, s1); kotakPx(px, 15, 25 + naik - ayun, 2, 2, s0);
        }
      }
      // Kaki / alas kaki
      const lk = pose === 'berjalan' ? [0, -1, 0, 1][f] : 0;
      kotakPx(px, 6, 36 + Math.min(0, lk), 3, 2, PX.gelap); kotakPx(px, 11, 36 + Math.min(0, -lk), 3, 2, PX.gelap);
    }
  });
  tex.repeat.set(1 / N, 1);
  return { tex, N };
}
