// Adegan sketsa (koordinat halaman 1080×1920; subjek di pita y≈620–1360 antara judul dan subtitle).
import { El, P, Sketsa, WARNA as C, elips, kotak, kubik, kurva, lengkung } from './sketsa';
import { JenisLafaz, LAFAZ } from '../lemo/lafaz';
import { clamp } from '../lemo/umum';

export type AdeganSketsa = { els: El[]; tokoh?: (t: number) => El[]; gambar?: (g: CanvasRenderingContext2D, t: number) => void; fokus: [number, number] };
const LANTAI = 1300;

function bintang(s: Sketsa, x: number, y: number, r: number) {
  s.garis([[x - r, y], [x + r, y]], { tebal: 2.4 }).garis([[x, y - r], [x, y + r]], { tebal: 2.4 }).garis([[x - r * .6, y - r * .6], [x + r * .6, y + r * .6]], { tebal: 1.6 });
}
function pohon(s: Sketsa, x: number, y: number, k = 1) {
  s.garis([[x - 8 * k, y], [x - 6 * k, y - 120 * k]], { tebal: 3 }).garis([[x + 8 * k, y], [x + 6 * k, y - 120 * k]], { tebal: 3 });
  const tajuk = elips(x, y - 175 * k, 78 * k, 70 * k, 22).map(([px, py], i) => [px + Math.sin(i * 2.3) * 9 * k, py + Math.cos(i * 1.7) * 7 * k] as P);
  s.bentuk(tajuk).cat(tajuk, C.sage, .6).arsir(tajuk.slice(10, 22).concat([[x, y - 175 * k]]), { sudut: .9, jarak: 10 });
}
function masjid(s: Sketsa, cx: number, alas: number, k = 1, cat = C.gading2) {
  const badan = kotak(cx - 170 * k, alas - 200 * k, 340 * k, 200 * k), kubah = [...elips(cx, alas - 200 * k, 120 * k, 120 * k, 20, Math.PI, Math.PI * 2)];
  const menara = kotak(cx + 210 * k, alas - 400 * k, 40 * k, 400 * k);
  s.bentuk(badan).bentuk(kubah).bentuk(menara).garis([[cx + 200 * k, alas - 400 * k], [cx + 230 * k, alas - 470 * k], [cx + 260 * k, alas - 400 * k]])
    .garis([[cx, alas - 320 * k], [cx, alas - 355 * k]]).bentuk(lengkung(cx, alas, 80 * k, 120 * k));
  for (const dx of [-110, 110]) s.bentuk(lengkung(cx + dx * k, alas - 70 * k, 40 * k, 70 * k));
  s.cat(badan, cat, .7).cat(kubah, C.sage, .7).cat(menara, cat, .7).cat(lengkung(cx, alas, 80 * k, 120 * k), C.terakota, .8)
    .arsir(kotak(cx + 60 * k, alas - 200 * k, 110 * k, 200 * k), { sudut: -1, jarak: 12 });
}
function lentera(s: Sketsa, cx: number, cy: number, k = 1) {
  const kaca = [[cx - 70 * k, cy - 90 * k], [cx + 70 * k, cy - 90 * k], [cx + 60 * k, cy + 90 * k], [cx - 60 * k, cy + 90 * k]] as P[];
  s.garis([[cx, cy - 260 * k], [cx, cy - 170 * k]], { tebal: 2 }).bentuk(elips(cx, cy - 158 * k, 14 * k, 14 * k, 12))
    .bentuk([[cx - 90 * k, cy - 90 * k], [cx, cy - 145 * k], [cx + 90 * k, cy - 90 * k]]).bentuk(kaca)
    .garis([[cx - 25 * k, cy - 90 * k], [cx - 22 * k, cy + 90 * k]]).garis([[cx + 25 * k, cy - 90 * k], [cx + 22 * k, cy + 90 * k]])
    .bentuk(kotak(cx - 80 * k, cy + 90 * k, 160 * k, 24 * k)).bentuk(kotak(cx - 40 * k, cy + 114 * k, 80 * k, 22 * k));
  const api = kubik([cx, cy + 40 * k], [cx - 30 * k, cy + 10 * k], [cx - 6 * k, cy - 30 * k], [cx, cy - 50 * k], 10).concat(kubik([cx, cy - 50 * k], [cx + 6 * k, cy - 30 * k], [cx + 30 * k, cy + 10 * k], [cx, cy + 40 * k], 10));
  s.bentuk(api, { warna: C.terakotaTua }).cat(kaca, C.persik, .8).cat(api, C.terakota, .9).cat([[cx - 90 * k, cy - 90 * k], [cx, cy - 145 * k], [cx + 90 * k, cy - 90 * k]], C.sageTua, .7);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r0 = 150 * k, r1 = 200 * k; s.garis([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], { tebal: 2, warna: C.terakotaTua }); }
}
/** Bidang bulat bergelombang (sapuan cat tanpa tepi kotak). */
export function gumpal(x0: number, y0: number, x1: number, y1: number): P[] {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  return Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 + Math.sin(i * 2.7) * .04;
    return [cx + Math.sign(c) * Math.abs(c) ** .45 * rx * k, cy + Math.sign(s) * Math.abs(s) ** .45 * ry * k] as P; });
}
function langitMalam(s: Sketsa, y1 = 1150) {
  const langit = gumpal(120, 640, 1000, y1);
  s.cat(langit, C.sageTua, .4).arsir(langit, { sudut: -.6, jarak: 24, warna: C.pensil });
}

/** Tokoh sketsa tanpa wajah. x = tengah, y = alas kaki, h = tinggi. */
export function tokohSketsa(x: number, y: number, h: number, busana: 'jubah' | 'jubah2' | 'gamis', pose: 'berdiri' | 'berdoa', arah: 'depan' | 'belakang', t: number, w0 = .8): El[] {
  const s = new Sketsa(.07, .4, true), napas = Math.sin(t * 1.9) * h * .006, top = y - h + napas;
  const kp: [number, number] = [x, top + h * .075], wanita = busana === 'gamis';
  const kain = busana === 'jubah' ? C.gading2 : busana === 'jubah2' ? C.sage : C.sageTua;
  const bahuY = top + h * .2, hemY = y - h * .03;
  const badan: P[] = [[x - h * .12, bahuY], [x + h * .12, bahuY], [x + h * .15, hemY], [x - h * .15, hemY]];
  s.bentuk(badan).cat(badan, kain, .75).garis([[x + h * .04, bahuY + h * .1], [x + h * .07, hemY]], { tebal: 2 });
  if (arah === 'depan' && !wanita) s.garis([[x, bahuY + h * .02], [x, bahuY + h * .16]], { tebal: 2 });
  // Lengan
  const lengan = (sisi: number): P[] => pose === 'berdoa'
    ? [[x + sisi * h * .12, bahuY + h * .02], [x + sisi * h * .17, bahuY + h * .2], [x + sisi * h * .07, bahuY + h * .14]]
    : [[x + sisi * h * .12, bahuY + h * .02], [x + sisi * h * .16, bahuY + h * .22], [x + sisi * h * .15, bahuY + h * .36]];
  for (const sd of [-1, 1]) {
    const l = lengan(sd); s.garis(l, { tebal: 9, warna: kain }).garis(l, { tebal: 2 });
    const tg = l[l.length - 1]; if (arah === 'depan' || pose !== 'berdoa') s.bentuk(elips(tg[0], tg[1] + h * .015, h * .022, h * .028, 10)).cat(elips(tg[0], tg[1] + h * .015, h * .022, h * .028, 10), '#E3B89C', .9);
  }
  // Kaki
  for (const sd of [-1, 1]) s.bentuk(elips(x + sd * h * .06, y - h * .01, h * .04, h * .018, 10)).cat(elips(x + sd * h * .06, y - h * .01, h * .04, h * .018, 10), C.tinta, .8);
  const kepala = elips(kp[0], kp[1], h * .055, h * .068, 18);
  if (wanita) {
    // Hijab panjang sampai sejajar telapak tangan, menutup lengan; cadar dengan celah mata tipis.
    const hijab: P[] = [...elips(kp[0], kp[1], h * .07, h * .08, 14, Math.PI, Math.PI * 2), [x + h * .19, top + h * .5], [x - h * .19, top + h * .5]];
    s.bentuk(hijab).cat(hijab, C.persik, .9).garis([[x - h * .03, kp[1] - h * .005], [x + h * .03, kp[1] - h * .005]], { tebal: 2 });
    if (arah === 'depan') s.cat(elips(x, kp[1] - h * .005, h * .032, h * .006, 8), '#E3B89C', .9);
  } else {
    s.bentuk(kepala).cat(kepala, arah === 'depan' ? '#E3B89C' : C.gading2, .85);
    const sorban = elips(kp[0], kp[1] - h * .045, h * .066, h * .04, 16);
    s.bentuk(sorban).cat(sorban, busana === 'jubah2' ? C.kertas : C.gading2, .9)
      .garis(kurva([kp[0] - h * .06, kp[1] - h * .05], [kp[0], kp[1] - h * .02], [kp[0] + h * .06, kp[1] - h * .055]), { tebal: 2 });
    if (arah === 'belakang') s.garis([[kp[0] + h * .02, kp[1] - h * .02], [kp[0] + h * .03, kp[1] + h * .12]], { tebal: 7, warna: C.gading2 });
  }
  return s.els.map((e) => ({ ...e, w0: e.w0 + w0, w1: e.w1 + w0 }));
}

const ADEGAN: Record<string, () => AdeganSketsa> = {
  kota_malam() {
    const s = new Sketsa(); langitMalam(s);
    s.bentuk(elips(820, 700, 60, 60, 20, -1.2, 4.2)).bentuk(elips(850, 680, 50, 50, 16, -1.6, 2.2)).cat(elips(800, 705, 52, 56, 18), C.persik, .9);
    for (const [x, y, r] of [[230, 660, 14], [420, 610, 10], [640, 700, 12], [930, 860, 10], [330, 800, 9]]) bintang(s, x, y, r);
    for (const [x, w, h] of [[120, 170, 300], [860, 160, 360]]) { const r = kotak(x, LANTAI - 100 - h, w, h); s.bentuk(r).cat(r, C.redup, .6); for (const dy of [60, 150]) { const j = kotak(x + w / 2 - 26, LANTAI - 100 - h + dy, 52, 60); s.bentuk(j).cat(j, C.terakota, .9); } }
    masjid(s, 560, LANTAI - 100, 1.05, C.persik);
    s.garis([[90, LANTAI - 100], [1030, LANTAI - 100]], { tebal: 3 }).arsir(kotak(90, LANTAI - 100, 950, 160), { sudut: .2, jarak: 18 });
    return { els: s.els, fokus: [560, 1000] };
  },
  lentera() {
    const s = new Sketsa(); langitMalam(s, 1300);
    lentera(s, 560, 980, 1.5);
    for (const [x, y, r] of [[230, 680, 14], [880, 720, 12], [190, 1150, 10], [930, 1180, 11]]) bintang(s, x, y, r);
    return { els: s.els, fokus: [560, 960] };
  },
  hati() {
    const s = new Sketsa(), cx = 560, cy = 950;
    const h = kubik([cx, cy + 210], [cx - 330, cy - 10], [cx - 210, cy - 260], [cx, cy - 120], 20).concat(kubik([cx, cy - 120], [cx + 210, cy - 260], [cx + 330, cy - 10], [cx, cy + 210], 20).slice(1));
    s.bentuk(h, { tebal: 4 }).cat(h, C.terakota, .85).arsir(h.slice(20, 34).concat([[cx, cy + 100]]), { sudut: -.9, jarak: 12, warna: C.terakotaTua });
    s.bentuk(elips(cx, cy, 330, 330, 40), { tebal: 2, warna: C.sageTua });
    for (const [x, y, r] of [[300, 720, 18], [830, 760, 14], [270, 1180, 12], [860, 1200, 16]]) bintang(s, x, y, r);
    for (const sd of [-1, 1]) { const d = kurva([cx + sd * 120, LANTAI], [cx + sd * 200, LANTAI - 90], [cx + sd * 260, LANTAI - 40]); s.garis(d).cat([...d, [cx + sd * 140, LANTAI - 40]], C.sage, .6); }
    return { els: s.els, fokus: [560, 980] };
  },
  doa_malam() {
    const s = new Sketsa();
    const dinding = gumpal(110, 640, 1010, LANTAI + 40); s.cat(dinding, C.redup, .32).arsir(dinding, { sudut: -.5, jarak: 26 });
    const mihrab = lengkung(560, LANTAI - 60, 400, 540); s.bentuk(mihrab, { tebal: 4 }).cat(mihrab, C.sageTua, .8).bentuk(lengkung(560, LANTAI - 60, 460, 600));
    lentera(s, 560, 900, .55);
    const karpet: P[] = [[400, LANTAI - 60], [720, LANTAI - 60], [800, LANTAI + 80], [320, LANTAI + 80]];
    s.bentuk(karpet).cat(karpet, C.terakota, .85).bentuk([[480, LANTAI - 40], [640, LANTAI - 40], [680, LANTAI + 50], [440, LANTAI + 50]], { warna: C.persik });
    return { els: s.els, tokoh: (t) => tokohSketsa(560, LANTAI + 40, 420, 'jubah', 'berdoa', 'belakang', t), fokus: [560, 1000] };
  },
  waktu_subuh() {
    const s = new Sketsa();
    const mh = elips(560, 1080, 230, 230, 30, Math.PI, Math.PI * 2); s.bentuk(mh).cat(mh, C.persik, .9);
    for (let i = 0; i < 11; i++) { const a = Math.PI + (i + .5) / 11 * Math.PI; s.garis([[560 + Math.cos(a) * 260, 1080 + Math.sin(a) * 260], [560 + Math.cos(a) * 360, 1080 + Math.sin(a) * 360]], { tebal: 2, warna: C.terakotaTua }); }
    s.garis([[90, 1080], [1030, 1080]], { tebal: 3 });
    masjid(s, 600, 1080, .6, C.sageMuda);
    pohon(s, 230, 1120, .9); pohon(s, 900, 1130, .8);
    for (const [x, y] of [[300, 700], [360, 660], [780, 720]]) s.garis(kurva([x - 20, y], [x - 6, y - 14], [x, y]), { tebal: 2.4 }).garis(kurva([x, y], [x + 6, y - 14], [x + 20, y]), { tebal: 2.4 });
    const tanah = kotak(90, 1080, 950, 280); s.cat(tanah, C.sageMuda, .8).arsir(tanah, { sudut: .15, jarak: 22 });
    return { els: s.els, tokoh: (t) => tokohSketsa(380, 1330, 380, 'jubah2', 'berdiri', 'depan', t, 1.2), fokus: [560, 1000] };
  },
  lafaz_allah: () => lafazAdegan('allah'),
  lafaz_muhammad: () => lafazAdegan('muhammad'),
};
/** Lafaz Allah / Muhammad ﷺ: huruf bertimbul (bayangan balok berlapis) di tengah medali bintang delapan. */
function lafazAdegan(j: JenisLafaz): AdeganSketsa {
  const s = new Sketsa(.1), cx = 560, cy = 960;
  const medali = elips(cx, cy, 340, 340, 48); s.bentuk(medali, { tebal: 2.4 }).cat(medali, C.persik, .55);
  const bintang8 = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 250 : 318; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as P; });
  s.bentuk(bintang8, { tebal: 2, warna: C.sageTua }).cat(bintang8, C.sageMuda, .6).bentuk(elips(cx, cy, 362, 362, 48), { tebal: 1.5, warna: C.sageTua });
  for (const [x, y, r] of [[250, 640, 14], [880, 660, 12], [230, 1260, 12], [900, 1270, 14]]) bintang(s, x, y, r);
  const L = LAFAZ[j], besar = j === 'allah' ? 290 : 200, kecil = j === 'allah' ? 72 : 120;
  const tulis = (g: CanvasRenderingContext2D, teks: string, ukuran: number, y: number, lapis: number, t: number) => {
    g.font = `400 ${ukuran}px Amiri`; g.textAlign = 'center'; g.direction = 'rtl';
    g.fillStyle = C.pensil; for (let i = lapis; i >= 1; i--) { g.globalAlpha = .55; g.fillText(teks, cx + i * 1.5, y + i * 1.5); }
    g.globalAlpha = 1; g.fillStyle = C.terakota; g.fillText(teks, cx, y);
    const b = Math.floor(t * 6); g.strokeStyle = C.tinta; g.lineWidth = 2.4;
    for (let p = 0; p < 2; p++) { const dx = Math.sin(b * 12.9 + p * 4) * 1.6, dy = Math.cos(b * 7.3 + p * 2) * 1.6; g.globalAlpha = p ? .35 : .85; g.strokeText(teks, cx + dx, y + dy); }
    g.globalAlpha = 1;
  };
  const gambar = (g: CanvasRenderingContext2D, t: number) => {
    const k = clamp((t - .6) / 1.4); if (k <= 0) return;
    g.save(); g.beginPath(); g.rect(cx + 440 - 880 * k, 560, 880 * k, 820); g.clip();
    tulis(g, L.utama, besar, cy + (j === 'allah' ? 70 : 40), 14, t); tulis(g, L.bawah, kecil, cy + (j === 'allah' ? 215 : 210), 6, t);
    g.restore();
  };
  return { els: s.els, gambar, fokus: [cx, cy] };
}
function latar(): AdeganSketsa {
  const s = new Sketsa(.08);
  const bingkai = kotak(130, 600, 820, 720); s.bentuk(bingkai, { tebal: 2 }).bentuk(kotak(150, 620, 780, 680), { tebal: 1.5, warna: C.sageTua });
  for (const [x, y] of [[150, 620], [930, 620], [150, 1300], [930, 1300]]) { const d = elips(x, y, 30, 14, 12); s.bentuk(d).cat(d, C.sage, .6); }
  for (const [x, y, r] of [[260, 1400, 12], [820, 1420, 10], [540, 1460, 9]]) bintang(s, x, y, r);
  return { els: s.els, fokus: [540, 960] };
}
export function buatAdeganSketsa(ilustrasi?: string): AdeganSketsa { return (ilustrasi && ADEGAN[ilustrasi] ? ADEGAN[ilustrasi] : latar)(); }
