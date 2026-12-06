// Gilded Illumination (generik): satu lukisan miniatur, satu panel per segmen (2 kolom). Kamera berjalan dari panel ke
// panel lalu mundur memperlihatkan seluruh lukisan di penutup. Motif digambar dengan pigmen mineral + daun emas.
import { adegan, Bagian, lengkung } from './motif';
import {
  bungkus, clamp, DataLemo, derajatRapi, ease, easeOut, G, H, hash, judulSegmen, kanvas, lerp, P2, pasFont, potongSub,
  ramp, rng, SegLemo, Style, subPada, TAU, W,
} from './umum';

export const FONT_EMAS = { judul: 'Fraunces', teks: 'Lora' };

export function buatEmas(g: G, d: DataLemo): Style {
  const FJ = `${FONT_EMAS.judul}, Amiri`, FT = `${FONT_EMAS.teks}, Amiri`; // Amiri: cadangan untuk ﷺ
  const P = {
    ultra: ['#22379a', '#16246b', '#c9d4ff'], ultraDeep: '#0f1a52', verm: ['#c8321f', '#8a1e12', '#ffd9c8'],
    verd: ['#3f8f7a', '#285e50', '#d8f2e6'], rose: ['#d97a8a', '#9c4a58', '#ffe6ea'], azure: ['#4f86c6', '#2f5a8e', '#e4f0ff'],
    lilac: ['#8e86a8', '#5d5778', '#efeaff'], gelap: ['#1b2a78', '#0f1a52', '#8f9de0'], lead: ['#fbf4e2', '#b9c4e6', '#ffffff'],
    ink: '#2a1a10', vellum: '#efe2c4', vellumD: '#d8c49a', bole: '#9b3b26',
  } as const;
  type Warna = readonly string[];

  // ---------- tekstur ----------
  function granul(gelap: string, terang: string, seed: number) {
    const c = kanvas(256, 256), x = c.getContext('2d')!, r = rng(seed);
    x.fillStyle = gelap; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const px = r() * 256, py = r() * 256, s = 1 + r() * 3.2;
      x.fillStyle = r() < .55 ? terang : 'rgba(5,10,40,.45)'; x.globalAlpha = .18 + r() * .35;
      x.beginPath(); x.ellipse(px, py, s, s * (.6 + r() * .6), r() * 3, 0, TAU); x.fill();
    }
    return g.createPattern(c, 'repeat')!;
  }
  const LEAF = 56;
  function teksturEmas() {
    const n = 8, c = kanvas(LEAF * n, LEAF * n), x = c.getContext('2d')!, r = rng(7);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = r(), ox = i * LEAF + (r() - .5) * 3, oy = j * LEAF + (r() - .5) * 3;
      x.fillStyle = `rgb(${178 + v * 40 | 0},${128 + v * 34 | 0},${44 + v * 22 | 0})`; x.fillRect(ox, oy, LEAF + 3, LEAF + 3);
      const gr = x.createLinearGradient(ox, oy, ox + LEAF, oy + LEAF);
      gr.addColorStop(0, 'rgba(255,236,170,.10)'); gr.addColorStop(1, 'rgba(90,50,10,.12)'); x.fillStyle = gr; x.fillRect(ox, oy, LEAF, LEAF);
      x.strokeStyle = 'rgba(95,55,12,.55)'; x.lineWidth = 1.3; x.strokeRect(ox + .5, oy + .5, LEAF, LEAF);
      x.strokeStyle = 'rgba(255,230,160,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(ox + 2, oy + 2); x.lineTo(ox + LEAF, oy + 2); x.stroke();
      if (r() < .35) { x.strokeStyle = 'rgba(80,40,10,.5)'; x.lineWidth = .8; x.beginPath(); let px = ox + r() * LEAF, py = oy + r() * LEAF; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - .5) * 14; py += r() * 10; x.lineTo(px, py); } x.stroke(); }
      if (r() < .3) { x.fillStyle = P.bole; x.globalAlpha = .7; x.beginPath(); x.arc(ox + r() * LEAF, oy + r() * LEAF, 1 + r() * 2.4, 0, TAU); x.fill(); x.globalAlpha = 1; }
    }
    return g.createPattern(c, 'repeat')!;
  }
  function teksturVellum() {
    const c = kanvas(256, 256), x = c.getContext('2d')!, r = rng(11);
    x.fillStyle = P.vellum; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? 'rgba(150,110,60,.08)' : 'rgba(255,255,240,.10)'; x.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(170,120,60,.06)'; x.beginPath(); x.arc(r() * 256, r() * 256, 10 + r() * 30, 0, TAU); x.fill(); }
    return g.createPattern(c, 'repeat')!;
  }
  const GRAN_ULTRA = granul(P.ultra[0], '#3a52bd', 3), GRAN_DEEP = granul(P.ultraDeep, '#22379a', 4), GRAN_VERD = granul(P.verd[0], '#5aa892', 5);
  const EMAS = teksturEmas(), VELLUM = teksturVellum();

  // ---------- cahaya (koordinat dunia) ----------
  type Lampu = { x: number; y: number; r: number; k: number };
  let LIGHTS: Lampu[] = [], BAND: { nx: number; ny: number; p: number; w: number; k: number } | null = null;
  function terang(x: number, y: number) {
    let L = 0;
    for (const l of LIGHTS) { const dx = x - l.x, dy = y - l.y; L += l.k * Math.exp(-(dx * dx + dy * dy) / (l.r * l.r)); }
    if (BAND) { const dd = (x * BAND.nx + y * BAND.ny) - BAND.p; L += BAND.k * Math.exp(-dd * dd / (BAND.w * BAND.w)); }
    return L;
  }

  // ---------- resep pigmen ----------
  function bentuk(path: Path2D, warna: Warna, o: { lw?: number; rim?: number; hi?: boolean; p?: number; cx?: number; cy?: number; rad?: number } = {}) {
    const { lw = 4, rim = 10, hi = true, p = 1, cx = 0, cy = 0, rad = 900 } = o;
    if (p <= 0) return;
    g.save();
    if (p < 1) { g.beginPath(); g.arc(cx, cy, rad * easeOut(p), 0, TAU); g.clip(); }
    g.fillStyle = warna[0]; g.fill(path);
    g.save(); g.clip(path); g.strokeStyle = warna[1]; g.globalAlpha = .75; g.lineWidth = rim * 2; g.stroke(path); g.restore();
    g.restore();
    if (p > .35) {
      const q = clamp((p - .35) / .65);
      g.save(); g.setLineDash([3600 * q, 3600]); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = P.ink; g.lineWidth = lw; g.stroke(path); g.restore();
      if (hi && q > .6) { g.save(); g.clip(path); g.translate(-3, -4); g.globalAlpha = (q - .6) / .4 * .8; g.strokeStyle = warna[2]; g.lineWidth = 2.4; g.setLineDash([26, 18]); g.stroke(path); g.restore(); }
    }
  }
  function titik(xs: number[][], a = 1, r = 3.4) { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a); g.fillStyle = P.lead[0]; for (const [x, y] of xs) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.restore(); }
  function triad(x: number, y: number, s = 1, a = 1) { titik([[x, y], [x + 7 * s, y], [x + 3.5 * s, y - 6 * s]], a, 2.8 * s); }
  function mutiara(cx: number, cy: number, rx: number, ry: number, n: number, a = 1) { const xs = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; xs.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } titik(xs, a, 3.6); }
  function bintangKilau(x: number, y: number, r: number, a: number) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,226,150,${(a - .5) * .9})`;
    g.beginPath(); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU, rr = i % 2 ? r * .18 : r; g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } g.closePath(); g.fill(); g.restore();
  }
  /** Daun emas: tekstur kotak + redup + kilau per kotak dari cahaya dunia. (bx,by,bw,bh) = kotak dunia yang dicakup. */
  function emas(path: Path2D, bx: number, by: number, bw: number, bh: number, o: { lw?: number; gelap?: number; p?: number; raised?: boolean } = {}) {
    const { lw = 4, gelap = .38, p = 1, raised = false } = o;
    if (p <= 0) return;
    g.save();
    if (raised) { g.save(); g.translate(3, 5); g.fillStyle = 'rgba(20,10,5,.35)'; g.fill(path); g.restore(); }
    g.globalAlpha = clamp(p * 1.4); g.fillStyle = P.bole; g.fill(path);
    g.save(); g.clip(path);
    g.beginPath(); g.rect(bx - 4, by - 4, bw * easeOut(clamp(p * 1.2)) + 8, bh + 8); g.clip();
    g.fillStyle = EMAS; g.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    g.fillStyle = `rgba(48,24,6,${gelap})`; g.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    g.globalCompositeOperation = 'lighter';
    const x0 = Math.floor(bx / LEAF) * LEAF, y0 = Math.floor(by / LEAF) * LEAF;
    for (let x = x0; x < bx + bw; x += LEAF) for (let y = y0; y < by + bh; y += LEAF) {
      const L = terang(x + LEAF / 2, y + LEAF / 2); if (L < .03) continue;
      const a = Math.min(.82, L * (.45 + .55 * hash(x * .37 + y * 1.91)));
      g.fillStyle = `rgba(150,104,30,${a * .9})`; g.fillRect(x + 1, y + 1, LEAF - 1, LEAF - 1);
      if (a > .62 && hash(x + y * 3.1) > .55) bintangKilau(x + LEAF * hash(y), y + LEAF * hash(x), 10 + 18 * (a - .6), a);
    }
    g.restore();
    if (lw > .5) { g.lineWidth = lw * 1.6; g.strokeStyle = 'rgba(110,62,14,.55)'; g.save(); g.clip(path); g.stroke(path); g.restore(); g.lineWidth = lw; g.strokeStyle = P.ink; g.stroke(path); }
    g.restore();
  }

  // ---------- tata letak panel ----------
  const S = d.segmen, N = S.length, ROWS = Math.ceil(N / 2), WW = 2160, HH = ROWS * 1920;
  const pos = (i: number) => [(i % 2) * 1080, Math.floor(i / 2) * 1920];
  const iDalil = S.findIndex((s) => s.jenis === 'dalil');
  const ilu = (i: number) => S[i].ilustrasi || (S[i].jenis === 'faedah' ? 'lentera' : S[i].jenis === 'penutup' ? 'hati' : S[i].jenis === 'hook' ? (S[1]?.ilustrasi || 'masjid') : 'quran');
  const BAG: Bagian[][] = S.map((s, i) => (s.jenis === 'dalil' ? [] : adegan(ilu(i), s.tokoh)));
  const PEMBAWA: Record<string, Warna> = {
    langit: P.lead, jauh: P.lilac, tanah: P.verd, bangunan: P.rose, aksen: P.verm, air: P.azure, kain: P.verm, gelap: P.gelap, tokoh: P.lilac,
  };
  const SUB = potongSub(d, 74);
  const subSeg = (s: SegLemo) => s.ucapMulai;

  // ---------- gulungan / teks ----------
  function gulungan(cx: number, cy: number, w: number, h: number, p = 1) {
    if (p <= 0) return;
    const ww = w * easeOut(p);
    const body = P2((q) => { q.moveTo(cx - ww / 2, cy - h / 2); q.bezierCurveTo(cx - ww / 4, cy - h / 2 - 10, cx + ww / 4, cy - h / 2 + 10, cx + ww / 2, cy - h / 2); q.lineTo(cx + ww / 2, cy + h / 2); q.bezierCurveTo(cx + ww / 4, cy + h / 2 + 10, cx - ww / 4, cy + h / 2 - 10, cx - ww / 2, cy + h / 2); q.closePath(); });
    g.save(); g.translate(4, 7); g.fillStyle = 'rgba(10,8,30,.35)'; g.fill(body); g.restore();
    g.fillStyle = VELLUM; g.fill(body);
    g.save(); g.clip(body); g.strokeStyle = P.vellumD; g.lineWidth = 16; g.stroke(body); g.restore();
    g.strokeStyle = P.ink; g.lineWidth = 3.2; g.stroke(body);
    for (const s of [-1, 1]) {
      const x = cx + s * ww / 2, rol = P2((q) => q.ellipse(x, cy, 16, h / 2 + 8, 0, 0, TAU));
      g.fillStyle = P.vellumD; g.fill(rol); g.strokeStyle = P.ink; g.lineWidth = 3; g.stroke(rol);
      g.fillStyle = P.verm[0]; g.beginPath(); g.arc(x, cy - h / 2 - 12, 7, 0, TAU); g.arc(x, cy + h / 2 + 12, 7, 0, TAU); g.fill();
    }
  }
  function tulisWipe(teks: string, x: number, y: number, font: string, warna: string, p: number, rtl = false, align: CanvasTextAlign = 'center') {
    if (p <= 0 || !teks) return;
    g.save(); g.font = font; g.textAlign = align; g.textBaseline = 'middle'; g.direction = rtl ? 'rtl' : 'ltr';
    const w = g.measureText(teks).width + 40, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    g.beginPath(); if (rtl) g.rect(x0 + w * (1 - easeOut(p)), y - 120, w * easeOut(p) + 4, 240); else g.rect(x0 - 2, y - 120, w * easeOut(p), 240); g.clip();
    g.fillStyle = warna; g.fillText(teks, x, y); g.restore();
  }
  /** Label pada gulungan: ukuran huruf menyesuaikan panjang teks (1–2 baris). */
  function labelGulungan(teks: string, cx: number, cy: number, p: number, warna2: string = P.ink) {
    if (!teks) return;
    const fs = pasFont(g, teks, `600 {s}px ${FJ}`, 54, 30, 800, 2);
    g.font = `600 ${fs}px ${FJ}`; const baris = bungkus(g, teks, 800), h = 70 + baris.length * fs * 1.15;
    gulungan(cx, cy, 900, h, p);
    baris.forEach((l, i) => tulisWipe(l, cx, cy - (baris.length - 1) * fs * .58 + i * fs * 1.15, `600 ${fs}px ${FJ}`, i ? warna2 : P.ink, ramp(p, .45 + i * .2, 1)));
  }

  // ---------- latar panel ----------
  function langitBintang(x0: number, y0: number, w: number, h: number, seed: number) {
    g.save(); g.fillStyle = GRAN_ULTRA; g.fillRect(x0, y0, w, h);
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(8,14,50,.45)'); gr.addColorStop(1, 'rgba(8,14,50,0)'); g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 22; i++) {
      const x = x0 + 40 + r() * (w - 80), y = y0 + 40 + r() * (h * .5), s = 9 + r() * 9;
      const p = P2((q) => { for (let k = 0; k < 16; k++) { const t = k / 16 * TAU - Math.PI / 2, rr = k % 2 ? s * .42 : s; q.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } q.closePath(); });
      emas(p, x - s, y - s, 2 * s, 2 * s, { lw: 1.6, gelap: .45 });
    }
    g.restore();
  }
  function tanahPanel(x0: number, y0: number) {
    const yt = y0 + 1150;
    const p = P2((q) => { q.moveTo(x0, yt + 30); q.bezierCurveTo(x0 + 300, yt - 10, x0 + 700, yt + 50, x0 + 1080, yt); q.lineTo(x0 + 1080, y0 + 1920); q.lineTo(x0, y0 + 1920); q.closePath(); });
    g.fillStyle = GRAN_VERD; g.fill(p); g.save(); g.clip(p); g.strokeStyle = P.verd[1]; g.lineWidth = 18; g.stroke(p); g.restore(); g.strokeStyle = P.ink; g.lineWidth = 4; g.stroke(p);
    const r2 = rng(x0 + y0 * 3 + 5); for (let i = 0; i < 16; i++) triad(x0 + 40 + r2() * 1000, yt + 80 + r2() * 300, 1, .8);
  }
  function diaper(x0: number, y0: number) {
    const dasar = P2((q) => q.rect(x0, y0, 1080, 1920));
    emas(dasar, x0, y0, 1080, 1920, { lw: 0, gelap: .5 });
    g.save(); for (let x = x0 + 60; x < x0 + 1040; x += 72) for (let y = y0 + 60; y < y0 + 1880; y += 72) { g.fillStyle = 'rgba(95,52,10,.45)'; g.beginPath(); g.arc(x + ((y / 72) % 2) * 36, y, 2.6, 0, TAU); g.fill(); } g.restore();
    bingkaiPanel(x0 + 20, y0 + 20, 1040, 1880);
  }
  function bingkaiPanel(x0: number, y0: number, w: number, h: number, p = 1) {
    const t = 34, luar = P2((q) => { q.rect(x0, y0, w, h); q.rect(x0 + w - t, y0 + t, -(w - 2 * t), h - 2 * t); });
    emas(luar, x0, y0, w, h, { lw: 3, gelap: .42, p });
    g.save(); g.strokeStyle = P.verm[0]; g.lineWidth = 9; g.strokeRect(x0 + t + 5, y0 + t + 5, w - 2 * t - 10, h - 2 * t - 10);
    g.strokeStyle = P.ink; g.lineWidth = 3; g.strokeRect(x0 + t, y0 + t, w - 2 * t, h - 2 * t); g.strokeRect(x0 + t + 10, y0 + t + 10, w - 2 * t - 20, h - 2 * t - 20); g.restore();
    const xs = []; for (let x = x0 + t + 30; x < x0 + w - t - 20; x += 28) xs.push([x, y0 + t + 5], [x, y0 + h - t - 5]);
    for (let y = y0 + t + 30; y < y0 + h - t - 20; y += 28) xs.push([x0 + t + 5, y], [x0 + w - t - 5, y]);
    titik(xs, .85, 2.6);
  }

  // ---------- motif dengan pigmen ----------
  function motif(i: number, ox: number, oy: number, sk: number, tt: number) {
    const cx = ox + 500 * sk, cy = oy + 500 * sk;
    g.save(); g.translate(ox, oy); g.scale(sk, sk);
    for (const b of [...BAG[i]].sort((a, c) => a.lapis - c.lapis)) {
      const p = ramp(tt, -.3 + b.lapis * .3, .9 + b.lapis * .3);
      if (b.peran === 'logam' || b.peran === 'atap' || b.peran === 'cahaya') {
        emas(b.p, 0, 0, 1000, 1000, { lw: 3.5 / sk, gelap: b.peran === 'cahaya' ? .12 : .34, p, raised: b.peran !== 'cahaya' });
      } else {
        bentuk(b.p, PEMBAWA[b.peran] || P.rose, { lw: 4.2 / sk, rim: 10, p, cx: 500, cy: 520, rad: 900 });
      }
    }
    g.restore();
    return [cx, cy];
  }

  // ---------- panel per jenis ----------
  function panel(i: number, t: number) {
    const s = S[i], [x0, y0] = pos(i), tt = t - s.mulai, maju = Math.max(tt, t >= s.mulai ? 0 : -9);
    if (s.jenis === 'dalil') return panelDalil(i, t);
    const kartu = s.jenis === 'penutup' || (s.jenis === 'poin' && (s.no || 0) % 2 === 1);
    if (kartu) {
      diaper(x0, y0);
      const rel = P2((q) => lengkung(q, x0 + 540, y0 + 1390, 860, 1100));
      g.fillStyle = GRAN_ULTRA; g.fill(rel); g.save(); g.clip(rel); g.strokeStyle = P.ultra[1]; g.lineWidth = 26; g.stroke(rel); g.restore(); g.strokeStyle = P.ink; g.lineWidth = 5; g.stroke(rel);
      if (maju > -9) motif(i, x0 + 120, y0 + 420, .84, maju);
    } else {
      langitBintang(x0, y0, 1080, 1920, 21 + i * 7);
      tanahPanel(x0, y0);
      if (maju > -9) motif(i, x0 + 40, y0 + 330, 1, maju);
    }
    const judul = judulSegmen(s);
    if (s.jenis === 'hook') {
      const fs = pasFont(g, judul, `600 {s}px ${FJ}`, 74, 40, 820, 2);
      g.font = `600 ${fs}px ${FJ}`; const baris = bungkus(g, judul, 820), h = 90 + baris.length * fs * 1.15;
      const pj = ramp(t, s.mulai + .9, s.mulai + 1.6);
      gulungan(x0 + 540, y0 + 240, 940, h, pj);
      baris.forEach((l, k) => tulisWipe(l, x0 + 540, y0 + 240 - (baris.length - 1) * fs * .58 + k * fs * 1.15, `600 ${fs}px ${FJ}`, k ? P.verm[1] : P.ink, ramp(t, s.mulai + 1.4 + k * .5, s.mulai + 2.1 + k * .5)));
    } else if (s.jenis !== 'penutup') {
      labelGulungan(judul, x0 + 540, y0 + 190, ramp(maju, .8, 1.7), P.verm[1]);
    }
  }
  function panelDalil(i: number, t: number) {
    const s = S[i], [x0, y0] = pos(i), tt = t - s.mulai;
    g.fillStyle = GRAN_DEEP; g.fillRect(x0, y0, 1080, 1920);
    const px = x0 + 90, pw = 900;
    let fs = 50; g.font = `400 ${fs}px Amiri`; g.direction = 'rtl'; let baris = bungkus(g, s.arab || '', pw - 120);
    while (baris.length > 8 && fs > 32) { fs -= 4; g.font = `400 ${fs}px Amiri`; baris = bungkus(g, s.arab || '', pw - 120); }
    g.direction = 'ltr';
    const lh = fs * 2.05, ph = 330 + baris.length * lh, py = y0 + Math.max(200, 760 - ph / 2);
    bingkaiPanel(px - 40, py - 40, pw + 80, ph + 80, ramp(tt, -.8, .4));
    g.fillStyle = VELLUM; g.fillRect(px, py, pw, ph); g.strokeStyle = P.ink; g.lineWidth = 4; g.strokeRect(px, py, pw, ph);
    const lab = (s.sumber || '').split(/\s+no\b|,/)[0] || 'Dalil';
    g.save(); g.font = `600 50px ${FJ}`; g.textAlign = 'center'; g.fillStyle = P.verm[0]; g.fillText(lab, px + pw / 2, py + 105); g.restore();
    g.save(); g.strokeStyle = P.verm[0]; g.lineWidth = 4; g.beginPath(); g.moveTo(px + 220, py + 145); g.lineTo(px + pw - 220, py + 145); g.stroke(); g.restore();
    const lama = Math.max(1, s.ucapAkhir - s.mulai - 1.5);
    baris.forEach((l, k) => tulisWipe(l, px + pw - 60, py + 230 + k * lh, `400 ${fs}px Amiri`, P.ink, ramp(tt, .3 + k * lama / baris.length * .6, 1.1 + k * lama / baris.length * .6), true, 'right'));
    const yb = py + 230 + baris.length * lh;
    titik([[px + pw / 2 - 30, yb - 20], [px + pw / 2, yb - 20], [px + pw / 2 + 30, yb - 20]], ramp(tt, 2.5, 3), 5);
    const der = derajatRapi(s);
    tulisWipe(`${s.sumber || ''}${der ? ' · ' + der : ''}`, px + pw / 2, yb + 40, `italic 400 38px ${FT}`, P.verm[1], ramp(tt, 2.8, 3.8));
  }

  // ---------- kamera ----------
  const pusat = (i: number) => { const [x, y] = pos(i); return [x + 540, y + 880 + 100]; };
  const iPen = N - 1;
  const sAkhir = Math.min(1080 / WW, 1920 / HH) * .92;
  type Titik = { t: number; x: number; y: number; s: number };
  const RUTE: Titik[] = [{ t: 0, x: 540, y: 760, s: 2.4 }, { t: S[0].mulai + 1.6, x: pusat(0)[0], y: pusat(0)[1], s: 1 }];
  for (let i = 1; i < N; i++) RUTE.push({ t: S[i].mulai + .2, x: pusat(i)[0], y: pusat(i)[1], s: 1 });
  RUTE.push({ t: S[iPen].mulai + 2.8, x: WW / 2, y: HH / 2, s: sAkhir });
  function kamera(t: number) {
    let i = 0; while (i < RUTE.length - 1 && t >= RUTE[i + 1].t) i++;
    const a = RUTE[i], b = RUTE[i + 1];
    if (!b) return a;
    const dur = i === 0 ? b.t - a.t : (i === RUTE.length - 2 ? 2.6 : 1.3);
    const p = ease(clamp((t - (b.t - dur)) / dur));
    const jarak = Math.hypot(b.x - a.x, b.y - a.y), mundur = i > 0 && i < RUTE.length - 2 ? Math.sin(p * Math.PI) * Math.min(.38, jarak / 5000) : 0;
    return { t, x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), p) - mundur) };
  }

  // ---------- subtitle & penutup (layar) ----------
  const SW = 960, SY = 1580;
  function subtitle(t: number) {
    const sub = subPada(SUB, t);
    const pr = SUB.reduce((m, s) => Math.max(m, ramp(t, s.t0 - .35, s.t0 - .05) * (1 - ramp(t, s.t1 + .2, s.t1 + .5))), 0);
    if (pr <= 0) return;
    g.font = `400 42px ${FT}`;
    const baris = sub ? bungkus(g, sub.text, SW - 120) : [''];
    const SH = Math.max(170, 70 + baris.length * 54);
    gulungan(W / 2, SY, SW, SH, pr);
    if (!sub) return;
    const pw = ramp(t, sub.t0, sub.t0 + .35), fade = 1 - ramp(t, sub.t1 - .12, sub.t1), n = baris.length, yy = SY - (n - 1) * 27;
    g.save(); g.globalAlpha = fade;
    baris.forEach((l, i) => tulisWipe(l, W / 2, yy + i * 54, `400 42px ${FT}`, P.ink, clamp(pw * n - i)));
    g.restore();
  }
  function penutup(t: number) {
    const s = S[iPen], p = ramp(t, s.mulai + 2.4, s.mulai + 3.2);
    if (p <= 0) return;
    const aj = s.ajakan || 'Sunnah Daily', fs = pasFont(g, aj, `600 {s}px ${FJ}`, 56, 34, 780, 2);
    g.font = `600 ${fs}px ${FJ}`; const baris = bungkus(g, aj, 780), h = 150 + baris.length * fs * 1.1;
    gulungan(W / 2, 300, 920, h, p);
    baris.forEach((l, k) => tulisWipe(l, W / 2, 300 - h / 2 + 70 + k * fs * 1.1, `600 ${fs}px ${FJ}`, P.verm[1], ramp(t, s.mulai + 2.8 + k * .3, s.mulai + 3.6 + k * .3)));
    tulisWipe('Sunnah Daily', W / 2, 300 + h / 2 - 50, `italic 400 44px ${FT}`, P.ink, ramp(t, s.mulai + 3.3, s.mulai + 4.1));
  }
  function bingkaiTumbuh(p: number) {
    const t = 70, L = (WW + HH) * p, luar = P2((q) => { q.rect(-t, -t, WW + 2 * t, HH + 2 * t); q.rect(WW, 0, -WW, HH); });
    g.save(); g.beginPath(); g.rect(-t, -t, Math.min(WW + 2 * t, L), t); g.rect(-t, -t, t, Math.min(HH + 2 * t, L)); g.rect(WW + t - Math.min(WW + 2 * t, L), HH, Math.min(WW + 2 * t, L), t); g.rect(WW, HH + t - Math.min(HH + 2 * t, L), t, Math.min(HH + 2 * t, L)); g.clip();
    emas(luar, -t, -t, WW + 2 * t, HH + 2 * t, { lw: 6, gelap: .3 }); g.restore();
  }

  function lampu(t: number) {
    LIGHTS = []; BAND = null;
    for (let i = 0; i < N; i++) { const [x, y] = pos(i), s = S[i]; if (t > s.mulai - 1 && s.jenis !== 'dalil') LIGHTS.push({ x: x + 540, y: y + 820, r: 360, k: ramp(t, s.mulai + .6, s.mulai + 1.6) * (.5 + .12 * Math.sin(t * 2 + i)) }); }
    const i = Math.min(N - 1, S.findIndex((s, k) => t >= s.mulai && (k === N - 1 || t < S[k + 1].mulai)));
    if (i >= 0) { const [x, y] = pos(i), s = S[i], p = ramp(t, s.mulai + .8, s.mulai + 3.4); if (p > 0 && p < 1) BAND = { nx: .25, ny: .97, p: lerp(-200, 2200, p) + x * .25 + y * .97, w: 240, k: .75 * Math.sin(p * Math.PI) }; }
    const pn = S[iPen]; if (t > pn.mulai + 2.4) { const p = ramp(t, pn.mulai + 2.6, d.durasi); BAND = { nx: .3, ny: .95, p: lerp(-500, HH * 1.05, p), w: 520, k: .7 }; }
  }

  return {
    gambar(t: number) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);
      g.fillStyle = '#0b1440'; g.fillRect(0, 0, W, H);
      lampu(t);
      const cam = kamera(t);
      g.save(); g.translate(W / 2, H / 2); g.scale(cam.s, cam.s); g.translate(-cam.x, -cam.y);
      const vx0 = cam.x - W / 2 / cam.s, vx1 = cam.x + W / 2 / cam.s, vy0 = cam.y - H / 2 / cam.s, vy1 = cam.y + H / 2 / cam.s;
      for (let i = 0; i < N; i++) {
        const [x, y] = pos(i);
        if (x > vx1 || x + 1080 < vx0 || y > vy1 || y + 1920 < vy0) continue;
        g.save(); g.beginPath(); g.rect(x, y, 1080, 1920); g.clip(); panel(i, t); g.restore();
      }
      if (N % 2) { const [x, y] = pos(N); if (!(x > vx1 || x + 1080 < vx0 || y > vy1 || y + 1920 < vy0)) { g.save(); g.beginPath(); g.rect(x, y, 1080, 1920); g.clip(); diaper(x, y); g.restore(); } }
      const pb = ramp(t, S[iPen].mulai + .8, S[iPen].mulai + 3);
      if (pb > 0) { g.save(); g.strokeStyle = P.ink; g.lineWidth = 8; g.strokeRect(0, 0, WW, HH); g.restore(); bingkaiTumbuh(pb); }
      g.restore();
      subtitle(t);
      penutup(t);
      void iDalil; void subSeg;
    },
  };
}
