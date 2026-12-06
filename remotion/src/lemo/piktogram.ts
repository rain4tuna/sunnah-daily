// Pictogram Motion (generik): satu kartu warna per segmen, judul besar naik dari topeng, motif datar di panggung bundar,
// transisi baris pola yang menyapu di tiap potongan, HUD kecil di atas dan pita keterangan di bawah. Tanpa wajah.
import { adegan, Bagian, Peran } from './motif';
import {
  bungkus, clamp, DataLemo, derajatRapi, expoInOut, expoOut, G, H, judulSegmen, kanvas, lerp, pasFont, potongSub, ramp, rng,
  segmenPada, Style, subPada, TAU, W,
} from './umum';

export const FONT_PIKTOGRAM = { judul: 'Poppins', judulBerat: 700, hud: 'Poppins', teks: 'Poppins' };

const HUE: Record<string, string[]> = {
  pasir: ['#4f3210', '#865619', '#c8862e', '#eab55e', '#f7dfaa'],
  bata: ['#45170f', '#77281a', '#b8452c', '#e27c5b', '#f7c8b2'],
  daun: ['#10362a', '#1c5a3f', '#2d8a5b', '#6fc08b', '#c8edd3'],
  fajar: ['#0b3240', '#135366', '#1e7f95', '#5db8c7', '#c0e8ef'],
  malam: ['#0d1330', '#192356', '#2b3b8a', '#6a7ccd', '#c7cff3'],
  netral: ['#0f0f10', '#1b1b1d', '#2a2a2e', '#3a3a40', '#55555c'],
};
const CREAM = '#f6efe0', INK = '#161616';

export function buatPiktogram(g: G, d: DataLemo): Style {
  const F = FONT_PIKTOGRAM, FJ = `${F.judulBerat} {s}px ${F.judul}, Amiri`;
  const S = d.segmen, N = S.length, SUB = potongSub(d, 62);
  const ROTASI_POIN = ['pasir', 'bata', 'daun', 'fajar'];
  const hueSeg = S.map((s) => (s.jenis === 'hook' || s.jenis === 'penutup' ? 'malam' : s.jenis === 'dalil' ? 'netral' : s.jenis === 'faedah' ? 'pasir' : ROTASI_POIN[((s.no || 1) - 1) % 4]));
  // faedah tidak boleh sewarna dengan kartu sebelumnya
  S.forEach((s, i) => { if (i && hueSeg[i] === hueSeg[i - 1] && s.jenis === 'faedah') hueSeg[i] = 'daun'; });
  const t0 = S.map((s, i) => (i === 0 ? 0 : s.mulai - .25));
  const bab = (i: number) => { const s = S[i]; return s.jenis === 'hook' ? 'PEMBUKA' : s.jenis === 'poin' ? `POIN ${s.no || i}` : s.jenis === 'dalil' ? 'DALIL' : s.jenis === 'faedah' ? 'AMALKAN' : 'SUNNAH DAILY'; };
  const ilu = (i: number) => S[i].ilustrasi || (S[i].jenis === 'faedah' ? 'lentera' : S[i].jenis === 'penutup' ? 'hati' : S[i].jenis === 'hook' ? (S[1]?.ilustrasi || 'masjid') : 'quran');
  const BAG: Bagian[][] = S.map((s, i) => (s.jenis === 'dalil' ? [] : adegan(ilu(i), s.tokoh)));

  // ---------- pola grid ----------
  const CELL = 180, POLA = new Map<string, HTMLCanvasElement>();
  function pola(hue: string, seed: number) {
    const kunci = hue + seed; const ada = POLA.get(kunci); if (ada) return ada;
    const cols = Math.ceil(W / CELL) + 3, rows = Math.ceil(H / CELL) + 1, c = kanvas(cols * CELL, rows * CELL);
    const x = c.getContext('2d')!, r = rng(seed * 977 + hue.length), T = HUE[hue];
    x.fillStyle = T[1]; x.fillRect(0, 0, c.width, c.height);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const cx = i * CELL, cy = j * CELL, ton = T[Math.floor(r() * 5)], m = r();
      x.save(); x.beginPath(); x.rect(cx, cy, CELL, CELL); x.clip(); x.fillStyle = ton;
      if (m < .22) { x.beginPath(); x.arc(cx + CELL / 2, cy + CELL / 2, CELL / 2, 0, TAU); x.fill(); x.fillStyle = T[Math.floor(r() * 5)]; x.beginPath(); x.arc(cx + CELL / 2, cy + CELL / 2, CELL / 4, 0, TAU); x.fill(); }
      else if (m < .42) { const rot = Math.floor(r() * 4); x.translate(cx + CELL / 2, cy + CELL / 2); x.rotate(rot * Math.PI / 2); x.beginPath(); x.arc(0, CELL / 2, CELL / 2, Math.PI, 0); x.fill(); }
      else if (m < .58) { const rot = Math.floor(r() * 4); x.translate(cx + CELL / 2, cy + CELL / 2); x.rotate(rot * Math.PI / 2); x.beginPath(); x.moveTo(-CELL / 2, -CELL / 2); x.arc(-CELL / 2, -CELL / 2, CELL, 0, Math.PI / 2); x.fill(); }
      else if (m < .7) { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { x.beginPath(); x.arc(cx + 30 + a * 60, cy + 30 + b * 60, 12, 0, TAU); x.fill(); } }
      else if (m < .8) { x.lineWidth = 14; x.strokeStyle = ton; for (let k = 1; k <= 3; k++) { x.beginPath(); x.arc(cx, cy + CELL, k * CELL / 3.2, -Math.PI / 2, 0); x.stroke(); } }
      else if (m < .88) { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) x.fillRect(cx + a * 45, cy + b * 45, 45, 45); }
      else if (m < .95) { for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(cx + k * 60, cy + CELL); x.lineTo(cx + k * 60 + 30, cy + CELL - 52); x.lineTo(cx + k * 60 + 60, cy + CELL); x.fill(); } }
      x.restore();
    }
    if (POLA.size > 24) POLA.delete(POLA.keys().next().value as string);
    POLA.set(kunci, c); return c;
  }
  function gambarPola(hue: string, seed: number, t: number, kontras = .28, geser = 0) {
    const c = pola(hue, seed), rows = Math.ceil(H / CELL) + 1;
    for (let j = 0; j < rows; j++) {
      const arah = j % 2 ? 1 : -1, off = ((t * 18 * arah + geser * arah * CELL + j * 37) % CELL + CELL) % CELL;
      g.drawImage(c, 0, j * CELL, c.width, CELL, -CELL - off, j * CELL, c.width, CELL);
    }
    if (kontras < 1) { g.fillStyle = HUE[hue][hue === 'netral' ? 0 : 1]; g.globalAlpha = 1 - kontras; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  // ---------- teks ----------
  function topengNaik(teks: string, x: number, y: number, font: string, warna: string, p: number, align: CanvasTextAlign = 'left', rtl = false) {
    if (p <= 0 || !teks) return;
    g.save(); g.font = font; g.textAlign = align; g.textBaseline = 'alphabetic'; g.direction = rtl ? 'rtl' : 'ltr';
    const m = g.measureText(teks), tinggi = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * 1.25 + 10;
    g.beginPath(); g.rect(-20, y - m.actualBoundingBoxAscent - 12, W + 40, tinggi + 6); g.clip();
    g.fillStyle = warna; g.fillText(teks, x, y + (1 - expoOut(p)) * tinggi * 1.1); g.restore();
  }
  function ketik(teks: string, x: number, y: number, font: string, warna: string, p: number, align: CanvasTextAlign = 'left') {
    const n = Math.round(teks.length * clamp(p)); if (!n) return;
    g.save(); g.font = font; g.textAlign = align; g.fillStyle = warna; g.fillText(teks.slice(0, n), x, y); g.restore();
  }
  const cakram = (x: number, y: number, r: number, warna: string) => { g.fillStyle = warna; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

  type Warna = { latar: string; cakram: string; fig: string; teks: string; aksen: string; gelap: string; T: string[] };
  function warnaKartu(hue: string): Warna {
    const T = HUE[hue], terang = hue === 'pasir';
    return { latar: T[1], cakram: hue === 'netral' ? T[3] : T[terang ? 3 : 2], fig: terang ? INK : CREAM, teks: terang ? INK : CREAM, aksen: hue === 'netral' ? HUE.pasir[3] : T[4], gelap: T[0], T };
  }
  function warnaPeran(p: Peran, c: Warna): string | null {
    switch (p) {
      case 'langit': return c.T[3];
      case 'jauh': return c.T[1];
      case 'tanah': return c.gelap;
      case 'air': return c.T[3];
      case 'cahaya': return c.aksen;
      case 'kain': return c.T[4];
      case 'gelap': case 'tokoh': return c.gelap;
      case 'aksen': case 'atap': case 'logam': return c.aksen;
      default: return c.fig; // bangunan
    }
  }

  // ---------- panggung ----------
  const STAGE = { x: 540, y: 1080, r: 330 };
  function panggung(i: number, ts: number, c: Warna) {
    const ps = expoOut(ramp(ts, 0, .45));
    g.save(); g.beginPath();
    for (let j = 0; j < 4; j++) { const y0 = STAGE.y - STAGE.r + j * STAGE.r / 2, dx = (j % 2 ? 1 : -1) * (1 - ps) * 700; g.rect(dx, y0, W, STAGE.r / 2 + 1); }
    g.clip();
    cakram(STAGE.x, STAGE.y, STAGE.r, c.cakram);
    g.save(); g.beginPath(); g.arc(STAGE.x, STAGE.y, STAGE.r, 0, TAU); g.clip();
    const sk = .64, lapisMaks = Math.max(0, ...BAG[i].map((b) => b.lapis));
    for (const b of [...BAG[i]].sort((a, z) => a.lapis - z.lapis)) {
      const q = expoOut(ramp(ts, .15 + b.lapis * .14, .6 + b.lapis * .14)); if (q <= 0) continue;
      const warna = warnaPeran(b.peran, c); if (!warna) continue;
      const bob = b.peran === 'tokoh' ? Math.sin(ts * 3.2) * 6 : b.lapis === lapisMaks ? 0 : Math.sin(ts * 1.4 + b.lapis) * 4;
      g.save(); g.translate(STAGE.x, STAGE.y + (1 - q) * 160 + bob); g.scale(sk, sk); g.translate(-500, -560);
      g.globalAlpha = q; g.fillStyle = warna; g.fill(b.p); g.restore();
    }
    // sapuan cahaya
    const sw = ((ts * .35) % 1.6) - .3, x0 = STAGE.x - STAGE.r + sw * 2 * STAGE.r;
    const gr = g.createLinearGradient(x0 - 120, 0, x0 + 120, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.restore(); g.restore();
  }

  function hud(i: number, c: Warna, ts: number) {
    g.save(); g.font = `500 24px ${F.hud}`; g.fillStyle = c.teks; g.globalAlpha = .85; g.letterSpacing = '4px';
    g.fillText((d.kicker || 'SUNNAH DAILY').toUpperCase().slice(0, 30), 60, 140);
    g.textAlign = 'right'; g.fillText(`${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`, 1020, 140); g.restore();
    const lebar = 960 / N;
    for (let k = 0; k < N; k++) { g.fillStyle = c.teks; g.globalAlpha = k < i ? .45 : k === i ? 1 : .18; g.fillRect(60 + k * lebar, 166, lebar - 16, k === i ? 10 : 5); }
    g.globalAlpha = 1;
    g.save(); g.letterSpacing = '4px'; ketik(bab(i), 60, 230, `500 24px ${F.hud}`, c.aksen, ramp(ts, .1, .5)); g.restore();
  }

  function kartu(i: number, t: number) {
    const s = S[i], ts = t - t0[i], hue = hueSeg[i], c = warnaKartu(hue);
    gambarPola(hue, (i + 1) * 31, t, s.jenis === 'dalil' ? .16 : .3);
    hud(i, c, ts);
    if (s.jenis === 'dalil') return dalil(i, ts, c);
    const judul = judulSegmen(s).toUpperCase();
    let yBawah = 300;
    if (judul) {
      const besar = s.jenis === 'penutup' ? 120 : 170, fs = pasFont(g, judul, FJ, besar, 64, 960, 3);
      g.font = FJ.replace('{s}', String(fs)); const baris = bungkus(g, judul, 960);
      baris.forEach((l, k) => topengNaik(l, 56, 300 + fs * .82 + k * fs * 1.0, FJ.replace('{s}', String(fs)), c.teks, ramp(ts, k * .06, .4 + k * .06)));
      yBawah = 300 + fs * .82 + (baris.length - 1) * fs + 40;
    }
    const geser = Math.max(0, yBawah + 40 - (STAGE.y - STAGE.r));
    g.save(); g.translate(0, geser * .6);
    panggung(i, ts, c);
    g.restore();
    if (s.jenis === 'penutup') {
      const p = ramp(ts, 1, 1.5);
      if (p > 0) { g.save(); g.globalAlpha = p; g.font = `500 30px ${F.hud}`; g.letterSpacing = '3px'; g.textAlign = 'center'; g.fillStyle = c.aksen; g.fillText((d.handle || '@sun_nahdaily').toUpperCase(), 540, 1470 - 30); g.restore(); }
    }
  }

  function dalil(i: number, ts: number, c: Warna) {
    const s = S[i];
    let fs = 60; g.save(); g.font = `400 ${fs}px Amiri`; g.direction = 'rtl'; let baris = bungkus(g, s.arab || '', 920);
    while (baris.length > 7 && fs > 36) { fs -= 4; g.font = `400 ${fs}px Amiri`; baris = bungkus(g, s.arab || '', 920); }
    g.restore();
    const lh = fs * 1.95, lama = Math.max(1, s.ucapAkhir - s.mulai - 1.2);
    baris.forEach((l, k) => topengNaik(l, 1020, 360 + k * lh, `400 ${fs}px Amiri`, CREAM, ramp(ts, .2 + k * lama / baris.length * .5, .6 + k * lama / baris.length * .5), 'right', true));
    const y = 360 + baris.length * lh;
    const der = derajatRapi(s), chip = `${(s.sumber || 'DALIL').toUpperCase()}${der ? ' · ' + der.toUpperCase() : ''}`;
    g.save(); g.font = `500 28px ${F.hud}`; let w = g.measureText(chip).width + 48; const p = ramp(ts, 1.6, 2);
    if (w > 960) w = 960;
    if (p > 0) { g.globalAlpha = p; g.fillStyle = HUE.pasir[3]; g.beginPath(); g.roundRect(60, y, w, 64, 32); g.fill(); g.fillStyle = INK; g.fillText(chip, 84, y + 43, w - 48); }
    g.restore();
    // cakram kecil berdenyut: tanda dalil sedang dibacakan
    const q = expoOut(ramp(ts, 2.2, 2.8));
    if (q > 0) { const yc = Math.min(1250, y + 340); cakram(540, yc, 150 * q, HUE.netral[3]); cakram(540, yc, 70 * q * (1 + .06 * Math.sin(ts * 4)), HUE.pasir[3]); }
  }

  function transisi(t: number) {
    for (let i = 1; i < N; i++) {
      const tc = t0[i], p = (t - (tc - .22)) / .44; if (p <= 0 || p >= 1) continue;
      const rows = Math.ceil(H / CELL);
      for (let j = 0; j < rows; j++) {
        const arah = (j + i) % 2 ? 1 : -1, q = expoInOut(p), x = arah * (q < .5 ? (1 - q * 2) : -(q - .5) * 2) * W;
        g.save(); g.beginPath(); g.rect(x, j * CELL, W, CELL + 1); g.clip(); gambarPola(hueSeg[i], i * 53, t, 1, j % 3); g.restore();
      }
    }
  }

  function keterangan(t: number, c: Warna) {
    const s = subPada(SUB, t); if (!s) return;
    const p = expoOut(ramp(t, s.t0 - .05, s.t0 + .2));
    g.save(); g.font = `600 42px ${F.teks}, Amiri`; const baris = bungkus(g, s.text, 900);
    const w = Math.max(...baris.map((l) => g.measureText(l).width)) + 64, h = baris.length * 56 + 40, y0 = 1490;
    g.fillStyle = c.gelap; g.fillRect(36, y0, w * p, h); g.beginPath(); g.rect(36, y0, w * p, h); g.clip();
    g.fillStyle = CREAM; baris.forEach((l, i) => g.fillText(l, 68, y0 + 62 + i * 56)); g.restore();
  }

  return {
    gambar(t: number) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]); g.letterSpacing = '0px';
      let i = segmenPada(d, t); if (i < N - 1 && t >= t0[i + 1]) i++;
      kartu(i, t);
      transisi(t);
      keterangan(t, warnaKartu(hueSeg[i]));
      void lerp;
    },
  };
}
