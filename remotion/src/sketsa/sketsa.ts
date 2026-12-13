// Template 3 — Sketchbook: halaman buku sketsa; adegan "digambar" di depan penonton (garis → arsiran → cat air),
// lalu garis bergetar halus (boil) seperti animasi tangan. Warna dari palet guideline.
// Tokoh mengikuti aturan busana: pria jubah + sorban, wanita gamis + hijab sejajar telapak tangan + cadar, wajah polos.
import { W, H, clamp } from '../lemo/umum';

export type G = CanvasRenderingContext2D;
export type P = [number, number];
export const WARNA = {
  kertas: '#F6F1E7', pensil: '#3F5A45', tinta: '#2E2A24', sage: '#7FA087', sageTua: '#5E7F68', sageMuda: '#E3ECE4',
  terakota: '#D98E73', terakotaTua: '#A9563F', persik: '#F3DFD3', gading2: '#EFE8DA', redup: '#6B6358',
};

/** Elemen gambar: g = garis, a = arsiran (diisi garis sejajar), c = cat air. w0/w1 = jendela waktu muncul (detik). */
export type El =
  | { k: 'g'; pts: P[]; tutup?: boolean; tebal?: number; warna?: string; w0: number; w1: number }
  | { k: 'a'; poli: P[]; sudut?: number; jarak?: number; warna?: string; w0: number; w1: number }
  | { k: 'c'; poli: P[]; warna: string; alfa?: number; opak?: boolean; w0: number; w1: number };

function hash(n: number) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// ---------- pembentuk titik ----------
export const elips = (cx: number, cy: number, rx: number, ry: number, n = 26, a0 = 0, a1 = Math.PI * 2): P[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });
export const kotak = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function kurva(p0: P, c: P, p1: P, n = 14): P[] {
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]] as P; });
}
export function kubik(p0: P, c0: P, c1: P, p1: P, n = 18): P[] {
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u ** 3 * p0[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t ** 3 * p1[0], u ** 3 * p0[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t ** 3 * p1[1]] as P; });
}
/** Lengkung pintu/relung: sisi tegak + setengah lingkaran. */
export function lengkung(cx: number, yAlas: number, w: number, h: number): P[] {
  const r = w / 2; return [[cx - r, yAlas], [cx - r, yAlas - h + r], ...elips(cx, yAlas - h + r, r, r, 16, Math.PI, Math.PI * 2).slice(1), [cx + r, yAlas]];
}

// ---------- menggambar ----------
/** Titik digoyang sedikit; benih berganti 6x per detik (boil). */
function goyang(p: P, i: number, benih: number, amp: number): P {
  return [p[0] + (hash(i * 3.1 + benih) - .5) * amp, p[1] + (hash(i * 7.7 + benih * 1.3) - .5) * amp];
}
function jalur(g: G, pts: P[], kemajuan: number, benih: number, amp: number, tutup?: boolean) {
  const titik = tutup ? [...pts, pts[0]] : pts;
  let total = 0; const pj: number[] = [0];
  for (let i = 1; i < titik.length; i++) { total += Math.hypot(titik[i][0] - titik[i - 1][0], titik[i][1] - titik[i - 1][1]); pj.push(total); }
  const batas = total * kemajuan;
  g.beginPath();
  for (let i = 0; i < titik.length; i++) {
    const q = goyang(titik[i], i, benih, amp);
    if (pj[i] > batas) {
      const a = titik[i - 1], f = (batas - pj[i - 1]) / Math.max(1e-6, pj[i] - pj[i - 1]);
      const b = goyang(a, i - 1, benih, amp); g.lineTo(b[0] + (q[0] - b[0]) * f, b[1] + (q[1] - b[1]) * f); break;
    }
    if (i === 0) g.moveTo(q[0], q[1]); else g.lineTo(q[0], q[1]);
  }
  g.stroke();
}
function poliPath(g: G, poli: P[], benih: number, amp: number) {
  g.beginPath(); poli.forEach((p, i) => { const q = goyang(p, i, benih, amp); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath();
}
function kotakBatas(poli: P[]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of poli) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; }

/** Gambar satu daftar elemen pada waktu t (detik sejak adegan mulai). Urutan lapis: cat air → arsiran → garis. */
export function gambarEl(g: G, els: El[], t: number, benihDasar = 0) {
  const boil = Math.floor(t * 6) + benihDasar * 31;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const lapis of ['c', 'a', 'g'] as const) for (let n = 0; n < els.length; n++) {
    const e = els[n]; if (e.k !== lapis) continue;
    const k = clamp((t - e.w0) / Math.max(.01, e.w1 - e.w0)); if (k <= 0) continue;
    const benih = boil + n * 17;
    if (e.k === 'c') {
      // Cat air: beberapa lapis tipis yang tidak persis sama + tepi pigmen yang lebih pekat; menyapu dari kiri.
      const [x0, y0, x1, y1] = kotakBatas(e.poli);
      g.save(); g.beginPath(); g.rect(x0 - 20, y0 - 20, (x1 - x0 + 40) * k, y1 - y0 + 40); g.clip();
      g.globalCompositeOperation = e.opak ? 'source-over' : 'multiply';
      const a = e.alfa ?? .5;
      for (let l = 0; l < 3; l++) { g.globalAlpha = e.opak ? (l ? .25 : a) : a * .38; g.fillStyle = e.warna; poliPath(g, e.poli, n * 5 + l * 11, 7); g.fill(); }
      g.globalAlpha = a * .35; g.strokeStyle = e.warna; g.lineWidth = 3; poliPath(g, e.poli, n * 5 + 3, 6); g.stroke();
      g.restore();
    } else if (e.k === 'a') {
      const [x0, y0, x1, y1] = kotakBatas(e.poli), sd = e.sudut ?? -.8, jr = e.jarak ?? 11;
      g.save(); poliPath(g, e.poli, n, 0); g.clip();
      g.strokeStyle = e.warna ?? WARNA.pensil; g.lineWidth = 1.6; g.globalAlpha = .55;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 10, dx = Math.cos(sd), dy = Math.sin(sd);
      const nGaris = Math.ceil(2 * R / jr), tampil = Math.floor(nGaris * k);
      for (let i = 0; i < tampil; i++) {
        const o = -R + i * jr + (hash(i + n) - .5) * 3, px = cx - dy * o, py = cy + dx * o;
        jalur(g, [[px - dx * R, py - dy * R], [px + dx * R, py + dy * R]], 1, benih + i, 2.5);
      }
      g.restore();
    } else {
      g.strokeStyle = e.warna ?? WARNA.pensil; g.lineWidth = e.tebal ?? 3; g.globalAlpha = .9;
      jalur(g, e.pts, k, benih, 2.6, e.tutup);
      g.globalAlpha = .35; g.lineWidth = (e.tebal ?? 3) * .6; jalur(g, e.pts, k, benih + 5, 4.5, e.tutup); g.globalAlpha = 1;
    }
  }
  g.restore();
}

/** Penyusun adegan: tiap elemen otomatis mendapat jendela waktu berurutan (garis dulu, lalu arsiran, lalu cat). */
export class Sketsa {
  els: El[] = []; private ig = 0; private ia = 0; private ic = 0;
  constructor(private laju = .13, private durGaris = .55, private opak = false) {}
  garis(pts: P[], o: { tutup?: boolean; tebal?: number; warna?: string } = {}) { const w0 = this.ig++ * this.laju; this.els.push({ k: 'g', pts, ...o, w0, w1: w0 + this.durGaris }); return this; }
  bentuk(poli: P[], o: { tebal?: number; warna?: string } = {}) { return this.garis(poli, { ...o, tutup: true }); }
  arsir(poli: P[], o: { sudut?: number; jarak?: number; warna?: string } = {}) { const w0 = 1 + this.ia++ * .12; this.els.push({ k: 'a', poli, ...o, w0, w1: w0 + .7 }); return this; }
  cat(poli: P[], warna: string, alfa = .55) { const w0 = 1.4 + this.ic++ * .1; this.els.push({ k: 'c', poli, warna, alfa, opak: this.opak, w0, w1: w0 + .8 }); return this; }
}

// ---------- kertas ----------
let kertasCache: HTMLCanvasElement | null = null;
export function kertas() {
  if (kertasCache) return kertasCache;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = WARNA.kertas; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (hash(i * .37) - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(107,99,88,.06)'; g.lineWidth = 1;
  for (let i = 0; i < 260; i++) { const x = hash(i) * W, y = hash(i + 99) * H, a = hash(i + 7) * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); g.stroke(); }
  const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(107,99,88,.18)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  // Jilid spiral di tepi kiri.
  for (let y = 70; y < H; y += 64) {
    g.fillStyle = 'rgba(46,42,36,.55)'; g.beginPath(); g.arc(34, y, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6B6358'; g.lineWidth = 4; g.beginPath(); g.ellipse(22, y - 2, 16, 9, -.2, Math.PI * .9, Math.PI * 2.1); g.stroke();
  }
  kertasCache = c; return c;
}
