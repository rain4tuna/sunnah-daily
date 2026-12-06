// Pustaka motif bersama untuk semua style Lemo: 21 ilustrasi storyboard_ikon.ILUSTRASI + figur tanpa wajah (8 pose).
// Motif hanya BENTUK (Path2D) dalam kotak 1000×1000 (tanah sekitar y=820) dengan PERAN dan LAPIS;
// tiap style mengolahnya dengan bahannya sendiri (pigmen + daun emas, bidang datar, lembar kertas berlampu).
// Aturan: figur TIDAK PERNAH punya mata/alis/mulut; tidak ada makhluk lain selain manusia tanpa wajah dan unta.
import { P2, TAU } from './umum';

export type Peran = 'langit' | 'jauh' | 'tanah' | 'bangunan' | 'atap' | 'aksen' | 'logam' | 'air' | 'cahaya' | 'kain' | 'gelap' | 'tokoh';
/** hiasLangit: bulan/bintang milik adegan; style yang sudah punya langit sendiri (lentera) boleh melewatinya. */
export type Bagian = { p: Path2D; peran: Peran; lapis: number; hiasLangit?: boolean };
type B = Bagian[];

// ---------- bentuk dasar ----------
export function kapsul(q: Path2D, x1: number, y1: number, x2: number, y2: number, r: number) {
  const a = Math.atan2(y2 - y1, x2 - x1), n = a + Math.PI / 2;
  q.moveTo(x1 + Math.cos(n) * r, y1 + Math.sin(n) * r);
  q.arc(x1, y1, r, n, n + Math.PI);
  q.lineTo(x2 + Math.cos(n + Math.PI) * r, y2 + Math.sin(n + Math.PI) * r);
  q.arc(x2, y2, r, n + Math.PI, n + TAU);
  q.closePath();
}
/** Lengkung runcing (pintu/relung/mihrab) dengan dasar di yb. */
export function lengkung(q: Path2D, x: number, yb: number, w: number, h: number) {
  const ys = yb - h + w * .72;
  q.moveTo(x - w / 2, yb); q.lineTo(x - w / 2, ys);
  q.bezierCurveTo(x - w / 2, ys - w * .42, x - w * .12, ys - w * .6, x, ys - w * .72);
  q.bezierCurveTo(x + w * .12, ys - w * .6, x + w / 2, ys - w * .42, x + w / 2, ys);
  q.lineTo(x + w / 2, yb); q.closePath();
}
function kubah(q: Path2D, x: number, yb: number, w: number, h: number) {
  q.moveTo(x - w / 2, yb); q.bezierCurveTo(x - w / 2 - w * .05, yb - h * .8, x - w * .15, yb - h, x, yb - h);
  q.bezierCurveTo(x + w * .15, yb - h, x + w / 2 + w * .05, yb - h * .8, x + w / 2, yb); q.closePath();
  q.moveTo(x - 5, yb - h + 4); q.lineTo(x, yb - h - 46); q.lineTo(x + 5, yb - h + 4); q.closePath();
}
function menara(q: Path2D, x: number, yb: number, w: number, h: number) {
  q.rect(x - w / 2, yb - h, w, h);
  q.rect(x - w / 2 - 10, yb - h * .62, w + 20, 14);
  q.moveTo(x - w / 2 - 6, yb - h); q.lineTo(x, yb - h - w * 1.5); q.lineTo(x + w / 2 + 6, yb - h); q.closePath();
}
function bukit(q: Path2D, y0: number, amp: number, seed: number, bawah = 1000, n = 6) {
  let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pts: number[][] = []; for (let i = 0; i <= n; i++) pts.push([-60 + i * (1120 / n), y0 - r() * amp]);
  q.moveTo(-60, bawah); q.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i - 1], [x, y] = pts[i]; q.quadraticCurveTo(px + (x - px) / 2, Math.min(py, y) - amp * .35, x, y); }
  q.lineTo(1060, bawah); q.closePath();
}
function tanah(q: Path2D, y = 820) { q.moveTo(-60, y + 14); q.bezierCurveTo(250, y - 16, 700, y + 26, 1060, y); q.lineTo(1060, 1060); q.lineTo(-60, 1060); q.closePath(); }
function awan(q: Path2D, x: number, y: number, w: number) {
  const n = 4, r = w / n / 2; q.moveTo(x - w / 2, y);
  for (let i = 0; i < n; i++) q.arc(x - w / 2 + r + i * 2 * r, y - (i % 2 ? r * .35 : 0), r * (i % 2 ? 1.25 : 1), Math.PI, 0);
  q.lineTo(x + w / 2, y + r * .7); q.lineTo(x - w / 2, y + r * .7); q.closePath();
}
/** Bulan sabit: lingkaran (cx,cy,r) dikurangi lingkaran yang digeser (kanan-atas). */
export function sabit(q: Path2D, cx: number, cy: number, r: number) {
  const dx = r * .42, dy = -r * .26, r2 = r * .86, d = Math.hypot(dx, dy);
  const a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a)), ux = dx / d, uy = dy / d;
  const mx = cx + ux * a, my = cy + uy * a, p1 = [mx - uy * h, my + ux * h], p2 = [mx + uy * h, my - ux * h];
  const a1 = Math.atan2(p1[1] - cy, p1[0] - cx), a2 = Math.atan2(p2[1] - cy, p2[0] - cx);
  const b1 = Math.atan2(p1[1] - (cy + dy), p1[0] - (cx + dx)), b2 = Math.atan2(p2[1] - (cy + dy), p2[0] - (cx + dx));
  q.moveTo(p1[0], p1[1]); q.arc(cx, cy, r, a1, a2, false); q.arc(cx + dx, cy + dy, r2, b2, b1, true); q.closePath();
}
function bintang(q: Path2D, x: number, y: number, s: number, n = 8) { for (let k = 0; k < n * 2; k++) { const t = k / (n * 2) * TAU - Math.PI / 2, rr = k % 2 ? s * .42 : s; k ? q.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr) : q.moveTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } q.closePath(); }
function kendi(q: Path2D, cx: number, cy: number, s: number) {
  const X = (x: number) => cx + x * s, Y = (y: number) => cy + y * s;
  q.moveTo(X(-70), Y(-150)); q.bezierCurveTo(X(-70), Y(-60), X(-190), Y(-40), X(-190), Y(90)); q.bezierCurveTo(X(-190), Y(220), X(-90), Y(260), X(0), Y(260));
  q.bezierCurveTo(X(90), Y(260), X(190), Y(220), X(190), Y(90)); q.bezierCurveTo(X(190), Y(-40), X(70), Y(-60), X(70), Y(-150)); q.closePath();
  q.moveTo(X(-60), Y(-150)); q.lineTo(X(-80), Y(-250)); q.lineTo(X(80), Y(-250)); q.lineTo(X(60), Y(-150)); q.closePath();
  q.moveTo(X(150), Y(40)); q.bezierCurveTo(X(230), Y(20), X(260), Y(-120), X(330), Y(-190)); q.lineTo(X(350), Y(-170)); q.bezierCurveTo(X(300), Y(-90), X(260), Y(60), X(175), Y(110)); q.closePath();
  q.moveTo(X(-150), Y(-20)); q.bezierCurveTo(X(-300), Y(-40), X(-300), Y(170), X(-175), Y(170)); q.lineTo(X(-180), Y(140)); q.bezierCurveTo(X(-260), Y(140), X(-255), Y(0), X(-160), Y(15)); q.closePath();
}
function unta(q: Path2D, x: number, yb: number, s: number) { // siluet unta (hewan, tanpa wajah)
  const X = (v: number) => x + v * s, Y = (v: number) => yb + v * s;
  q.moveTo(X(-90), Y(-120)); q.bezierCurveTo(X(-80), Y(-190), X(-20), Y(-200), X(0), Y(-150)); q.bezierCurveTo(X(20), Y(-210), X(70), Y(-190), X(80), Y(-130));
  q.lineTo(X(110), Y(-150)); q.lineTo(X(120), Y(-200)); q.lineTo(X(150), Y(-205)); q.lineTo(X(150), Y(-185)); q.lineTo(X(135), Y(-180)); q.lineTo(X(125), Y(-120)); q.lineTo(X(85), Y(-95));
  q.lineTo(X(80), Y(0)); q.lineTo(X(66), Y(0)); q.lineTo(X(60), Y(-85)); q.lineTo(X(-60), Y(-85)); q.lineTo(X(-66), Y(0)); q.lineTo(X(-80), Y(0)); q.lineTo(X(-86), Y(-95));
  q.quadraticCurveTo(X(-110), Y(-100), X(-90), Y(-120)); q.closePath();
}
function lentera(q: Path2D, cx: number, cy: number, s: number, kaca: Path2D) {
  const X = (v: number) => cx + v * s, Y = (v: number) => cy + v * s;
  q.rect(X(-6), Y(-260), 12 * s, 90 * s); q.moveTo(X(-60), Y(-150)); q.lineTo(X(0), Y(-190)); q.lineTo(X(60), Y(-150)); q.closePath();
  q.rect(X(-70), Y(-155), 140 * s, 22 * s); q.rect(X(-80), Y(110), 160 * s, 26 * s);
  for (const v of [-70, -12, 52]) q.rect(X(v), Y(-133), 18 * s, 243 * s);
  kaca.moveTo(X(-62), Y(-133)); kaca.lineTo(X(62), Y(-133)); kaca.lineTo(X(70), Y(110)); kaca.lineTo(X(-70), Y(110)); kaca.closePath();
}
function api(q: Path2D, x: number, y: number, s: number) { q.moveTo(x, y + 30 * s); q.bezierCurveTo(x - 30 * s, y, x - 6 * s, y - 46 * s, x, y - 80 * s); q.bezierCurveTo(x + 10 * s, y - 46 * s, x + 30 * s, y, x, y + 30 * s); q.closePath(); }
function mushaf(q: Path2D, x: number, y: number, s: number, kertas: Path2D) { // mushaf terbuka di atas rehal
  const X = (v: number) => x + v * s, Y = (v: number) => y + v * s;
  q.moveTo(X(-230), Y(120)); q.lineTo(X(0), Y(40)); q.lineTo(X(230), Y(120)); q.lineTo(X(230), Y(140)); q.lineTo(X(0), Y(60)); q.lineTo(X(-230), Y(140)); q.closePath(); // rehal atas
  q.moveTo(X(-150), Y(150)); q.lineTo(X(150), Y(250)); q.lineTo(X(130), Y(260)); q.lineTo(X(-170), Y(160)); q.closePath();
  q.moveTo(X(150), Y(150)); q.lineTo(X(-150), Y(250)); q.lineTo(X(-130), Y(260)); q.lineTo(X(170), Y(160)); q.closePath();
  kertas.moveTo(X(0), Y(30)); kertas.bezierCurveTo(X(-60), Y(-10), X(-160), Y(-10), X(-220), Y(30)); kertas.lineTo(X(-220), Y(110)); kertas.bezierCurveTo(X(-160), Y(80), X(-60), Y(80), X(0), Y(110)); kertas.closePath();
  kertas.moveTo(X(0), Y(30)); kertas.bezierCurveTo(X(60), Y(-10), X(160), Y(-10), X(220), Y(30)); kertas.lineTo(X(220), Y(110)); kertas.bezierCurveTo(X(160), Y(80), X(60), Y(80), X(0), Y(110)); kertas.closePath();
}

// ---------- figur tanpa wajah ----------
type Pose = { lean: number; hL: number; kL: number; hR: number; kR: number; sL: number; eL: number; sR: number; eR: number; duduk?: boolean };
const POSE: Record<string, Pose> = {
  berdiri: { lean: 0, hL: .07, kL: 0, hR: -.07, kR: 0, sL: .14, eL: 0, sR: -.14, eR: 0 },
  berjalan: { lean: .06, hL: .38, kL: .1, hR: -.34, kR: .45, sL: -.45, eL: -.25, sR: .45, eR: -.3 },
  menunjuk: { lean: 0, hL: .07, kL: 0, hR: -.07, kR: 0, sL: .14, eL: 0, sR: -1.5, eR: -.05 },
  berdoa: { lean: 0, hL: .07, kL: 0, hR: -.07, kR: 0, sL: -.55, eL: -2.0, sR: .55, eR: 2.0 },
  berbagi: { lean: .1, hL: .2, kL: 0, hR: -.15, kR: .1, sL: .2, eL: 0, sR: -1.2, eR: -.2 },
  panik: { lean: -.15, hL: .3, kL: 0, hR: -.3, kR: 0, sL: 2.6, eL: .3, sR: -2.6, eR: -.3 },
  takut: { lean: .45, hL: -.9, kL: 1.9, hR: -1.1, kR: 2.1, sL: -2.4, eL: -1.0, sR: -2.2, eR: -1.2 },
  duduk_membaca: { lean: 0, hL: -1.45, kL: 1.3, hR: -1.6, kR: 1.5, sL: -.9, eL: -1.0, sR: -.7, eR: -1.2, duduk: true },
};
/** Figur bersendi (kepala cakram polos), asal di pinggul. U = tinggi badan. Mengembalikan Path2D satu kesatuan. */
export function figur(x: number, y: number, U: number, nama: string, arah = 1): Path2D {
  const ps = POSE[nama] || POSE.berdiri, w = U * .058, L = U * .25, A = U * .19;
  const q = new Path2D(), sx = (v: number) => x + v * arah;
  const nx = Math.sin(ps.lean) * U * .34, ny = -Math.cos(ps.lean) * U * .34;
  const kaki = (h: number, k: number) => { const kx = Math.sin(h) * L, ky = Math.cos(h) * L; kapsul(q, sx(0), y, sx(kx), y + ky, w); kapsul(q, sx(kx), y + ky, sx(kx + Math.sin(h + k) * L), y + ky + Math.cos(h + k) * L, w * .92); };
  const lengan = (s: number, e: number) => { const ox = nx, oy = y + ny + U * .03, ex = ox + Math.sin(s) * A, ey = oy + Math.cos(s) * A; kapsul(q, sx(ox), oy, sx(ex), ey, w * .85); kapsul(q, sx(ex), ey, sx(ex + Math.sin(s + e) * A), ey + Math.cos(s + e) * A, w * .78); };
  kaki(ps.hL, ps.kL); kaki(ps.hR, ps.kR);
  kapsul(q, sx(0), y, sx(nx), y + ny, w * 1.35);
  lengan(ps.sL, ps.eL); lengan(ps.sR, ps.eR);
  q.moveTo(sx(nx + Math.sin(ps.lean) * U * .13) + U * .085, y + ny - Math.cos(ps.lean) * U * .13);
  q.arc(sx(nx + Math.sin(ps.lean) * U * .13), y + ny - Math.cos(ps.lean) * U * .13, U * .085, 0, TAU);
  return q;
}
/** Tinggi pinggul dari tanah untuk pose (duduk lebih rendah). */
export const angkatPinggul = (nama: string, U: number) => (POSE[nama]?.duduk ? U * .06 : nama === 'takut' ? U * .3 : U * .5);

// ---------- 21 adegan ----------
const ADEGAN: Record<string, () => B> = {
  badai() {
    const langit = P2((q) => { awan(q, 330, 260, 420); awan(q, 700, 200, 380); }), kilat = P2((q) => { q.moveTo(560, 290); q.lineTo(470, 520); q.lineTo(540, 520); q.lineTo(450, 760); q.lineTo(620, 470); q.lineTo(545, 470); q.lineTo(610, 290); q.closePath(); });
    const hujan = P2((q) => { for (let i = 0; i < 14; i++) { const x = 160 + i * 52, y = 340 + (i % 3) * 60; kapsul(q, x, y, x - 30, y + 110, 5); } });
    return [{ p: P2((q) => bukit(q, 760, 90, 3)), peran: 'jauh', lapis: 0 }, { p: hujan, peran: 'air', lapis: 1 }, { p: langit, peran: 'langit', lapis: 1 },
      { p: kilat, peran: 'cahaya', lapis: 2 }, { p: P2((q) => tanah(q)), peran: 'tanah', lapis: 3 }];
  },
  kota_malam() {
    const bg = P2((q) => { q.rect(60, 560, 180, 270); q.rect(250, 600, 160, 230); q.rect(600, 590, 170, 240); q.rect(780, 540, 170, 290); kubah(q, 505, 560, 230, 170); q.rect(400, 560, 210, 270); menara(q, 690, 590, 46, 260); });
    const jendela = P2((q) => { for (const [x, y] of [[110, 640], [180, 640], [300, 680], [650, 660], [830, 610], [890, 700], [470, 650], [540, 650]]) lengkung(q, x, y + 60, 34, 60); });
    return [{ p: P2((q) => sabit(q, 760, 260, 110)), peran: 'cahaya', lapis: 0, hiasLangit: true }, { p: P2((q) => { bintang(q, 230, 200, 18); bintang(q, 420, 120, 12); bintang(q, 900, 420, 14); }), peran: 'cahaya', lapis: 0, hiasLangit: true },
      { p: P2((q) => bukit(q, 700, 80, 9)), peran: 'jauh', lapis: 0 }, { p: bg, peran: 'bangunan', lapis: 1 }, { p: jendela, peran: 'cahaya', lapis: 1 }, { p: P2((q) => tanah(q, 830)), peran: 'tanah', lapis: 2 }];
  },
  quran() {
    const rangka = new Path2D(), kertas = new Path2D(); mushaf(rangka, 500, 470, 1.6, kertas);
    const sinar = P2((q) => { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .22; q.moveTo(500, 500); q.lineTo(500 + Math.cos(a - .05) * 420, 500 + Math.sin(a - .05) * 420); q.lineTo(500 + Math.cos(a + .05) * 420, 500 + Math.sin(a + .05) * 420); q.closePath(); } });
    return [{ p: sinar, peran: 'cahaya', lapis: 0 }, { p: rangka, peran: 'kain', lapis: 1 }, { p: kertas, peran: 'logam', lapis: 2 }, { p: P2((q) => tanah(q, 900)), peran: 'tanah', lapis: 2 }];
  },
  kafilah() {
    const untaP = P2((q) => { unta(q, 300, 760, 1.15); unta(q, 560, 740, 1); unta(q, 790, 724, .85); });
    const tali = P2((q) => { kapsul(q, 470, 640, 470, 640, 1); });
    return [{ p: P2((q) => q.arc(760, 380, 120, 0, TAU)), peran: 'cahaya', lapis: 0 }, { p: P2((q) => bukit(q, 640, 120, 21)), peran: 'jauh', lapis: 0 },
      { p: P2((q) => bukit(q, 760, 60, 5)), peran: 'tanah', lapis: 1 }, { p: untaP, peran: 'gelap', lapis: 2 }, { p: tali, peran: 'gelap', lapis: 2 }, { p: P2((q) => tanah(q, 800)), peran: 'tanah', lapis: 3 }];
  },
  kabah() {
    const lantai = P2((q) => q.ellipse(500, 780, 440, 120, 0, 0, TAU));
    const kubus = P2((q) => { q.moveTo(330, 760); q.lineTo(330, 420); q.lineTo(500, 360); q.lineTo(670, 420); q.lineTo(670, 760); q.lineTo(500, 820); q.closePath(); });
    const sisi = P2((q) => { q.moveTo(500, 820); q.lineTo(500, 480); q.lineTo(670, 420); q.lineTo(670, 760); q.closePath(); });
    const sabuk = P2((q) => { q.moveTo(330, 470); q.lineTo(500, 530); q.lineTo(670, 470); q.lineTo(670, 500); q.lineTo(500, 560); q.lineTo(330, 500); q.closePath(); q.rect(545, 600, 70, 140); });
    const orang = P2((q) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = 500 + Math.cos(a) * 400, y = 790 + Math.sin(a) * 96; if (Math.sin(a) < -.3 && Math.abs(Math.cos(a)) < .5) continue; q.moveTo(x + 14, y - 44); q.arc(x, y - 44, 14, 0, TAU); kapsul(q, x, y - 26, x, y + 10, 12); } });
    return [{ p: lantai, peran: 'tanah', lapis: 0 }, { p: kubus, peran: 'gelap', lapis: 1 }, { p: sisi, peran: 'gelap', lapis: 1 }, { p: sabuk, peran: 'logam', lapis: 2 }, { p: orang, peran: 'tokoh', lapis: 3 }];
  },
  masjid() {
    const badan = P2((q) => { q.rect(250, 560, 500, 270); menara(q, 180, 830, 56, 420); menara(q, 820, 830, 56, 420); });
    const atap = P2((q) => { kubah(q, 500, 560, 320, 250); kubah(q, 320, 560, 110, 80); kubah(q, 680, 560, 110, 80); });
    const pintu = P2((q) => { lengkung(q, 500, 830, 120, 190); for (const x of [330, 400, 600, 670]) lengkung(q, x, 700, 40, 80); });
    return [{ p: P2((q) => bukit(q, 760, 60, 13)), peran: 'jauh', lapis: 0 }, { p: badan, peran: 'bangunan', lapis: 1 }, { p: atap, peran: 'atap', lapis: 1 }, { p: pintu, peran: 'cahaya', lapis: 2 }, { p: P2((q) => tanah(q, 830)), peran: 'tanah', lapis: 2 }];
  },
  gua() {
    const gunung = P2((q) => { q.moveTo(-60, 860); q.lineTo(160, 420); q.lineTo(300, 520); q.lineTo(480, 220); q.lineTo(640, 430); q.lineTo(760, 330); q.lineTo(1060, 860); q.closePath(); });
    const mulut = P2((q) => { q.moveTo(400, 700); q.bezierCurveTo(400, 560, 600, 560, 600, 700); q.closePath(); });
    return [{ p: P2((q) => bukit(q, 600, 140, 31)), peran: 'jauh', lapis: 0 }, { p: gunung, peran: 'gelap', lapis: 1 }, { p: mulut, peran: 'cahaya', lapis: 2 }, { p: P2((q) => tanah(q, 860)), peran: 'tanah', lapis: 3 }];
  },
  majelis() {
    const permadani = P2((q) => q.ellipse(500, 760, 400, 110, 0, 0, TAU));
    const orang = P2((q) => { for (let i = 0; i < 6; i++) { const a = Math.PI + i / 5 * Math.PI, x = 500 + Math.cos(a) * 330, y = 760 + Math.sin(a) * 40 + (i % 2) * 6; q.addPath(figur(x, y, 230, 'duduk_membaca', x < 500 ? 1 : -1)); } });
    return [{ p: P2((q) => { lengkung(q, 500, 640, 520, 520); }), peran: 'bangunan', lapis: 0 }, { p: permadani, peran: 'kain', lapis: 1 }, { p: orang, peran: 'tokoh', lapis: 2 }];
  },
  lentera() {
    const kaca = new Path2D(), rangka = new Path2D(); lentera(rangka, 500, 470, 1.35, kaca);
    return [{ p: P2((q) => sabit(q, 800, 200, 70)), peran: 'cahaya', lapis: 0, hiasLangit: true }, { p: kaca, peran: 'cahaya', lapis: 1 }, { p: rangka, peran: 'logam', lapis: 2 },
      { p: P2((q) => api(q, 500, 460, 1.4)), peran: 'aksen', lapis: 2 }, { p: P2((q) => bukit(q, 860, 40, 17)), peran: 'tanah', lapis: 3 }];
  },
  fajar() {
    const mt = P2((q) => q.arc(500, 640, 170, Math.PI, 0)), sinar = P2((q) => { for (let i = 0; i < 11; i++) { const a = Math.PI + (i + .5) / 11 * Math.PI; q.moveTo(500 + Math.cos(a) * 200, 640 + Math.sin(a) * 200); q.lineTo(500 + Math.cos(a - .04) * 360, 640 + Math.sin(a - .04) * 360); q.lineTo(500 + Math.cos(a + .04) * 360, 640 + Math.sin(a + .04) * 360); q.closePath(); } });
    return [{ p: sinar, peran: 'cahaya', lapis: 0 }, { p: mt, peran: 'cahaya', lapis: 0 }, { p: P2((q) => bukit(q, 660, 90, 41)), peran: 'jauh', lapis: 1 }, { p: P2((q) => bukit(q, 780, 70, 44)), peran: 'tanah', lapis: 2 }];
  },
  air() {
    const k = P2((q) => kendi(q, 400, 420, .9)), aliran = P2((q) => { q.moveTo(700, 250); q.bezierCurveTo(740, 380, 640, 560, 600, 690); q.lineTo(630, 690); q.bezierCurveTo(670, 560, 770, 380, 726, 250); q.closePath(); });
    const baskom = P2((q) => { q.moveTo(360, 690); q.lineTo(840, 690); q.bezierCurveTo(820, 820, 700, 860, 600, 860); q.bezierCurveTo(500, 860, 380, 820, 360, 690); q.closePath(); });
    return [{ p: baskom, peran: 'bangunan', lapis: 1 }, { p: aliran, peran: 'air', lapis: 1 }, { p: k, peran: 'aksen', lapis: 2 }, { p: P2((q) => q.ellipse(600, 692, 230, 26, 0, 0, TAU)), peran: 'air', lapis: 2 }, { p: P2((q) => tanah(q, 870)), peran: 'tanah', lapis: 3 }];
  },
  hidangan() {
    const alas = P2((q) => { q.moveTo(80, 760); q.lineTo(920, 760); q.lineTo(1000, 900); q.lineTo(0, 900); q.closePath(); });
    const piring = P2((q) => { q.ellipse(380, 740, 190, 48, 0, 0, TAU); q.ellipse(740, 730, 120, 36, 0, 0, TAU); });
    const kurma = P2((q) => { for (let i = 0; i < 7; i++) q.ellipse(300 + (i % 4) * 52, 712 - Math.floor(i / 4) * 30, 30, 18, -.4, 0, TAU); });
    const roti = P2((q) => { q.ellipse(740, 700, 100, 46, 0, Math.PI, 0); q.closePath(); });
    const gelas = P2((q) => { q.moveTo(560, 560); q.lineTo(640, 560); q.lineTo(628, 720); q.lineTo(572, 720); q.closePath(); });
    return [{ p: alas, peran: 'kain', lapis: 0 }, { p: piring, peran: 'logam', lapis: 1 }, { p: kurma, peran: 'gelap', lapis: 2 }, { p: roti, peran: 'aksen', lapis: 2 }, { p: gelas, peran: 'air', lapis: 2 }];
  },
  pintu() {
    const dinding = P2((q) => { q.rect(200, 380, 600, 450); q.moveTo(170, 390); q.lineTo(500, 220); q.lineTo(830, 390); q.closePath(); });
    const lubang = P2((q) => lengkung(q, 500, 830, 220, 360)), daun = P2((q) => { q.moveTo(390, 830); q.lineTo(390, 560); q.lineTo(320, 520); q.lineTo(320, 860); q.closePath(); });
    return [{ p: dinding, peran: 'bangunan', lapis: 0 }, { p: lubang, peran: 'cahaya', lapis: 1 }, { p: daun, peran: 'kain', lapis: 2 }, { p: P2((q) => { lengkung(q, 290, 600, 70, 110); lengkung(q, 710, 600, 70, 110); }), peran: 'cahaya', lapis: 1 }, { p: P2((q) => tanah(q, 850)), peran: 'tanah', lapis: 3 }];
  },
  sedekah() {
    const tangan = P2((q) => { kapsul(q, 1000, 260, 620, 330, 46); q.ellipse(560, 340, 80, 52, -.2, 0, TAU); kapsul(q, 500, 360, 470, 400, 18); });
    const koin = P2((q) => { q.ellipse(520, 470, 40, 40, 0, 0, TAU); q.ellipse(470, 600, 40, 40, 0, 0, TAU); });
    const mangkuk = P2((q) => { q.moveTo(260, 690); q.lineTo(740, 690); q.bezierCurveTo(720, 830, 600, 860, 500, 860); q.bezierCurveTo(400, 860, 280, 830, 260, 690); q.closePath(); });
    return [{ p: tangan, peran: 'tokoh', lapis: 1 }, { p: koin, peran: 'logam', lapis: 2 }, { p: mangkuk, peran: 'bangunan', lapis: 2 }, { p: P2((q) => q.ellipse(500, 692, 240, 30, 0, 0, TAU)), peran: 'logam', lapis: 3 }];
  },
  hati() {
    const h = P2((q) => { q.moveTo(500, 780); q.bezierCurveTo(200, 580, 180, 330, 360, 300); q.bezierCurveTo(440, 290, 490, 340, 500, 390); q.bezierCurveTo(510, 340, 560, 290, 640, 300); q.bezierCurveTo(820, 330, 800, 580, 500, 780); q.closePath(); });
    const cincin = P2((q) => { q.arc(500, 520, 380, 0, TAU); q.arc(500, 520, 350, 0, TAU, true); });
    return [{ p: cincin, peran: 'cahaya', lapis: 0 }, { p: h, peran: 'aksen', lapis: 1 }, { p: P2((q) => { bintang(q, 400, 420, 30, 4); }), peran: 'cahaya', lapis: 2 }];
  },
  doa_malam() {
    const mihrab = P2((q) => { q.rect(150, 260, 700, 600); }), relung = P2((q) => lengkung(q, 500, 800, 380, 500));
    const sajadah = P2((q) => { q.moveTo(330, 820); q.lineTo(670, 820); q.lineTo(720, 940); q.lineTo(280, 940); q.closePath(); });
    const kaca = new Path2D(), rangka = new Path2D(); lentera(rangka, 500, 470, .55, kaca);
    return [{ p: mihrab, peran: 'bangunan', lapis: 0 }, { p: relung, peran: 'gelap', lapis: 1 }, { p: kaca, peran: 'cahaya', lapis: 2 }, { p: rangka, peran: 'logam', lapis: 2 }, { p: sajadah, peran: 'kain', lapis: 3 }];
  },
  belajar_ilmu() {
    const rak = P2((q) => { q.rect(120, 220, 760, 22); q.rect(120, 420, 760, 22); for (let i = 0; i < 12; i++) q.rect(150 + i * 58, 250 + (i % 3) * 14, 40, 170 - (i % 3) * 14); });
    const rangka = new Path2D(), kertas = new Path2D(); mushaf(rangka, 470, 600, 1, kertas);
    const kaca = new Path2D(), lr = new Path2D(); lentera(lr, 800, 680, .45, kaca);
    return [{ p: rak, peran: 'bangunan', lapis: 0 }, { p: rangka, peran: 'kain', lapis: 1 }, { p: kertas, peran: 'logam', lapis: 2 }, { p: kaca, peran: 'cahaya', lapis: 1 }, { p: lr, peran: 'logam', lapis: 2 }, { p: P2((q) => tanah(q, 880)), peran: 'tanah', lapis: 3 }];
  },
  keluarga_hangat() {
    const ruang = P2((q) => q.rect(0, 120, 1000, 760)), jendela = P2((q) => lengkung(q, 500, 560, 300, 400));
    const permadani = P2((q) => q.ellipse(500, 820, 420, 90, 0, 0, TAU)), bantal = P2((q) => { q.ellipse(210, 760, 120, 50, 0, 0, TAU); q.ellipse(790, 760, 120, 50, 0, 0, TAU); });
    return [{ p: ruang, peran: 'bangunan', lapis: 0 }, { p: jendela, peran: 'cahaya', lapis: 1 }, { p: P2((q) => sabit(q, 540, 330, 50)), peran: 'aksen', lapis: 1 }, { p: permadani, peran: 'kain', lapis: 2 }, { p: bantal, peran: 'aksen', lapis: 3 }];
  },
  hijrah_perjalanan() {
    const jalan = P2((q) => { q.moveTo(380, 1000); q.bezierCurveTo(470, 860, 430, 760, 500, 660); q.lineTo(520, 660); q.bezierCurveTo(470, 760, 560, 860, 640, 1000); q.closePath(); });
    const jejak = P2((q) => { for (let i = 0; i < 6; i++) { const y = 940 - i * 52, x = 500 + Math.sin(i * 1.3) * 30 + (i % 2 ? 16 : -16); q.ellipse(x, y, 11, 17, 0, 0, TAU); } });
    return [{ p: P2((q) => q.arc(500, 600, 140, Math.PI, 0)), peran: 'cahaya', lapis: 0 }, { p: P2((q) => bukit(q, 620, 150, 61)), peran: 'jauh', lapis: 0 }, { p: P2((q) => bukit(q, 720, 90, 66)), peran: 'tanah', lapis: 1 }, { p: jalan, peran: 'kain', lapis: 2 }, { p: jejak, peran: 'gelap', lapis: 3 }];
  },
  taman_berkah() {
    const pohon = P2((q) => { for (const [x, s] of [[180, 1.1], [420, .8], [700, 1.2], [880, .7]]) { kapsul(q, x, 760, x, 560, 16 * s); q.moveTo(x + 120 * s, 470); q.arc(x, 470, 120 * s, 0, TAU); q.moveTo(x + 80 * s + 60, 540); q.arc(x + 60, 540, 80 * s, 0, TAU); } });
    const sungai = P2((q) => { q.moveTo(-60, 860); q.bezierCurveTo(300, 800, 500, 900, 1060, 820); q.lineTo(1060, 880); q.bezierCurveTo(500, 960, 300, 860, -60, 920); q.closePath(); });
    return [{ p: P2((q) => q.arc(820, 220, 80, 0, TAU)), peran: 'cahaya', lapis: 0 }, { p: P2((q) => bukit(q, 700, 60, 71)), peran: 'jauh', lapis: 0 }, { p: pohon, peran: 'tanah', lapis: 1 }, { p: P2((q) => tanah(q, 780)), peran: 'jauh', lapis: 2 }, { p: sungai, peran: 'air', lapis: 3 }];
  },
  waktu_subuh() {
    const m = P2((q) => { q.rect(300, 600, 400, 230); kubah(q, 500, 600, 260, 200); menara(q, 760, 830, 44, 380); });
    return [{ p: P2((q) => q.arc(500, 830, 330, Math.PI, 0)), peran: 'cahaya', lapis: 0 }, { p: P2((q) => { bintang(q, 200, 220, 14); bintang(q, 820, 160, 11); }), peran: 'cahaya', lapis: 0 }, { p: P2((q) => bukit(q, 760, 70, 81)), peran: 'jauh', lapis: 1 }, { p: m, peran: 'gelap', lapis: 2 }, { p: P2((q) => { for (const x of [380, 450, 550, 620]) lengkung(q, x, 760, 34, 70); }), peran: 'cahaya', lapis: 2 }, { p: P2((q) => tanah(q, 830)), peran: 'tanah', lapis: 3 }];
  },
};
export const JENIS_ADEGAN = Object.keys(ADEGAN);

/** Ilustrasi + tokoh tanpa wajah (bila ada). Tokoh berdiri di sisi kiri, menghadap ke tengah. */
export function adegan(ilustrasi?: string, tokoh?: string): Bagian[] {
  const f = ADEGAN[ilustrasi || ''] || ADEGAN.lentera, b = f();
  if (tokoh && ilustrasi !== 'majelis') {
    const U = 330;
    b.push({ p: figur(200, 830 - angkatPinggul(tokoh, U), U, tokoh, 1), peran: 'tokoh', lapis: 3 });
  }
  return b;
}
