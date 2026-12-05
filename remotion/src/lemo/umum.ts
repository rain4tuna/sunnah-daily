// Alat bersama template Lemo (style canvas). Semua style menerima DataLemo yang sama dari remotion_video.susun_props.
export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => (t = clamp(t), t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const expoOut = (t: number) => (t = clamp(t), t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const expoInOut = (t: number) => (t = clamp(t), t === 0 ? 0 : t === 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export function hash(n: number) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function rng(seed: number) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function benih(teks: string) { let h = 7; for (let i = 0; i < teks.length; i++) h = (h * 31 + teks.charCodeAt(i)) >>> 0; return h; }
export const P2 = (f: (p: Path2D) => void) => { const p = new Path2D(); f(p); return p; };
export type G = CanvasRenderingContext2D;

export type SegLemo = {
  jenis: string; mulai: number; akhir: number; ucapMulai: number; ucapAkhir: number;
  subMulai?: number; subAkhir?: number; ucap?: string;
  judul?: string; label?: string; narasi?: string; no?: number; ilustrasi?: string; tokoh?: string;
  arab?: string; terjemah?: string; sumber?: string; derajat?: string; ajakan?: string; kredit?: string;
};
export type DataLemo = { kicker: string; handle?: string; seri?: string; durasi: number; frame?: number; segmen: SegLemo[] };

/** Sebuah style: dibuat sekali per video (tekstur, tata letak), lalu gambar(t) dipanggil tiap frame. */
export type Style = { gambar: (t: number) => void };
export type PembuatStyle = (g: G, d: DataLemo) => Style;

/** Segmen yang sedang tampil pada waktu t. */
export function segmenPada(d: DataLemo, t: number) {
  const s = d.segmen;
  let i = 0;
  while (i < s.length - 1 && t >= s[i + 1].mulai) i++;
  return i;
}

export type Sub = { text: string; t0: number; t1: number };
/** Potong ucapan tiap segmen jadi subtitle (≤ maks huruf, di batas kalimat/koma), waktunya proporsional jumlah huruf. */
export function potongSub(d: DataLemo, maks = 70): Sub[] {
  const out: Sub[] = [];
  for (const b of d.segmen) {
    const teks = (b.ucap || b.narasi || '').replace(/shallallahu 'alaihi wa sallam/gi, 'ﷺ').replace(/\s+ﷺ/g, ' ﷺ').trim();
    if (!teks) continue;
    const t0 = b.subMulai ?? b.ucapMulai, t1 = b.subAkhir ?? b.ucapAkhir, dur = Math.max(.5, t1 - t0);
    const kal = (teks.match(/[^.?!]+[.?!]?/g) || [teks]).map((s) => s.trim()).filter(Boolean);
    const pot: string[] = [];
    for (const k of kal) {
      if (k.length <= maks) { pot.push(k); continue; }
      let sisa = k;
      while (sisa.length > maks) {
        const tengah = sisa.length / Math.ceil(sisa.length / maks);
        let best = -1, bd = 1e9;
        for (const m of sisa.matchAll(/[,;:] /g)) { const dd = Math.abs((m.index ?? 0) - tengah); if (dd < bd && (m.index ?? 0) > 12) { bd = dd; best = (m.index ?? 0) + 1; } }
        if (best < 0) { const sp = sisa.lastIndexOf(' ', Math.round(tengah) + 8); best = sp > 10 ? sp : Math.round(tengah); }
        pot.push(sisa.slice(0, best).trim()); sisa = sisa.slice(best).trim();
      }
      if (sisa) pot.push(sisa);
    }
    const gab: string[] = [];
    for (const p of pot) { if (gab.length && (gab[gab.length - 1] + ' ' + p).length <= maks) gab[gab.length - 1] += ' ' + p; else gab.push(p); }
    const total = gab.reduce((s, p) => s + p.length, 0);
    let t = t0;
    gab.forEach((p, i) => { const dd = dur * p.length / total; out.push({ text: p, t0: t, t1: i === gab.length - 1 ? t1 + .35 : t + dd }); t += dd; });
  }
  return out;
}
export const subPada = (subs: Sub[], t: number) => subs.find((s) => t >= s.t0 - .05 && t < s.t1);

export function bungkus(g: G, teks: string, maks: number) {
  const kata = teks.split(/\s+/), baris: string[] = [];
  let cur = '';
  for (const k of kata) { const coba = cur ? cur + ' ' + k : k; if (g.measureText(coba).width > maks && cur) { baris.push(cur); cur = k; } else cur = coba; }
  if (cur) baris.push(cur);
  return baris;
}
/** Ukuran font terbesar (≤ besar) yang membuat teks muat dalam n baris selebar maks. fam memakai {s} untuk ukuran. */
export function pasFont(g: G, teks: string, fam: string, besar: number, kecil: number, maks: number, n: number) {
  for (let s = besar; s >= kecil; s -= 2) { g.font = fam.replace('{s}', String(s)); const b = bungkus(g, teks, maks); if (b.length <= n && b.every((l) => g.measureText(l).width <= maks)) return s; }
  return kecil;
}
export function kanvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/** Teks layar untuk segmen: judul hook, label poin, ajakan penutup. */
export function judulSegmen(s: SegLemo) {
  if (s.jenis === 'hook') return s.judul || '';
  if (s.jenis === 'poin') return s.label || '';
  if (s.jenis === 'faedah') return 'Amalkan';
  if (s.jenis === 'penutup') return s.ajakan || 'Sunnah Daily';
  return '';
}
export function derajatRapi(s: SegLemo) { const d = (s.derajat || '').trim(); return d ? d[0].toUpperCase() + d.slice(1) : ''; }
