// Paper-cut Lightbox (generik): kotak kertas berlapis yang diterangi dari belakang. Langit + bulan sabit berlubang + bintang
// tetap di belakang; tiap segmen menaikkan lapisan kertas motifnya (lapis = kedalaman), lalu turun saat segmen berganti.
// Malam bergeser ke fajar di bagian faedah. Teks = pita kertas. Tanpa wajah (figur hanya siluet kertas).
import { adegan, Bagian, Peran } from './motif';
import {
  bungkus, clamp, DataLemo, derajatRapi, ease, easeOut, G, H, judulSegmen, kanvas, lerp, P2, pasFont, potongSub, ramp, rng,
  Style, subPada, TAU, W,
} from './umum';

export const FONT_LENTERA = { judul: 'Fraunces', teks: 'Lora' };

export function buatLentera(g: G, d: DataLemo): Style {
  const FJ = `${FONT_LENTERA.judul}, Amiri`, FT = `${FONT_LENTERA.teks}, Amiri`; // Amiri: cadangan untuk ﷺ
  const S = d.segmen, N = S.length, SUB = potongSub(d, 60), DUR = d.durasi;

  // ---------- tangga warna ----------
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a: string, b: string, k: number) => rgb(a).map((v, i) => lerp(v, rgb(b)[i], k));
  const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const css = (c: number[], m = 1) => `rgb(${c.map((v) => Math.round(v * m)).join(',')})`;
  type Tangga = { langit: string; jauh: string; tengah: string; dekat: string; depan: string; cahaya: string; merah: string };
  const MALAM: Tangga = { langit: '#0a1330', jauh: '#5c7ab6', tengah: '#3b5690', dekat: '#1f2c58', depan: '#0b1029', cahaya: '#ffb862', merah: '#9c3a2a' };
  const FAJAR: Tangga = { langit: '#2a1f4e', jauh: '#b98ab0', tengah: '#7c5a8e', dekat: '#3e2c56', depan: '#140c22', cahaya: '#ffc070', merah: '#b8452c' };
  let TANGGA: Tangga = MALAM, LAMPU = { x: 760, y: 520, k: 1 };

  // ---------- tekstur kertas ----------
  const SERAT = (() => { const c = kanvas(256, 256), x = c.getContext('2d')!, r = rng(5); for (let i = 0; i < 2200; i++) { x.strokeStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.lineWidth = .6 + r(); const px = r() * 256, py = r() * 256, a = r() * TAU, l = 2 + r() * 9; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } return g.createPattern(c, 'repeat')!; })();
  const BUBUR = (() => { const c = kanvas(512, 512), x = c.getContext('2d')!, r = rng(9); for (let i = 0; i < 70; i++) { const px = r() * 512, py = r() * 512, rr = 20 + r() * 70, gr = x.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(255,255,255,${.05 + r() * .08})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { x.save(); x.translate(ox, oy); x.beginPath(); x.arc(px, py, rr, 0, TAU); x.fill(); x.restore(); } } return g.createPattern(c, 'repeat')!; })();
  const SABIT = kanvas(400, 400), SX = SABIT.getContext('2d')!;
  const BINTANG = (() => { const r = rng(77), s: number[][] = []; for (let i = 0; i < 90; i++) s.push([r() * 1080, -300 + r() * 1300, .8 + r() * 1.8, r() * 6]); return s; })();

  /** Satu lembar kertas berlampu: warna dasar, cahaya tembus dari LAMPU, serat, tepi atas hangat & tepi bawah gelap. */
  // Ringan untuk render tanpa GPU: bayangan = salinan bergeser (bukan shadowBlur), tekstur hanya diisi di kotak lembar.
  function lembar(path: Path2D, warna: string, o: { trans?: number; nyala?: number; bayang?: boolean; kotak?: number[] } = {}) {
    const { trans = .3, nyala = 1, bayang = true, kotak = [-400, -800, 2000, 3600] } = o;
    const [kx, ky, kw, kh] = kotak;
    const dasar = rgb(warna), cahaya = rgb(TANGGA.cahaya), m = .2 + .8 * nyala;
    g.save();
    if (bayang) { g.save(); g.translate(0, 18); g.fillStyle = 'rgba(0,0,0,.22)'; g.fill(path); g.translate(0, -8); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(path); g.restore(); }
    g.fillStyle = css(dasar, m); g.fill(path);
    g.restore();
    g.save(); g.clip(path);
    if (trans * nyala > .01) {
      g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(LAMPU.x, LAMPU.y, 0, LAMPU.x, LAMPU.y, 900), k = trans * nyala * LAMPU.k;
      gr.addColorStop(0, `rgba(${cahaya.join(',')},${.55 * k})`); gr.addColorStop(.45, `rgba(${cahaya.join(',')},${.2 * k})`); gr.addColorStop(1, `rgba(${cahaya.join(',')},0)`);
      g.fillStyle = gr; g.fillRect(kx, ky, kw, kh);
      g.globalAlpha = .7 * k; g.fillStyle = BUBUR; g.fillRect(kx, ky, kw, kh);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    g.fillStyle = SERAT; g.fillRect(kx, ky, kw, kh);
    g.save(); g.translate(0, 4); g.strokeStyle = `rgba(${cahaya.join(',')},${.35 + .4 * nyala})`; g.lineWidth = 5; g.stroke(path); g.restore();
    g.save(); g.translate(0, -6); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 9; g.stroke(path); g.restore();
    g.restore();
  }
  /** Bagian bercahaya (jendela, bulan, sinar): kertas tipis yang tembus terang. */
  function nyalaPath(path: Path2D, k: number, t: number) {
    if (k <= 0) return;
    const fl = 1 + .06 * Math.sin(7.3 * t) * Math.sin(3.1 * t + 1);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    for (const [lw, a] of [[44, .07], [22, .12]]) { g.lineWidth = lw; g.strokeStyle = `rgba(255,184,98,${a * k})`; g.stroke(path); }
    g.fillStyle = `rgba(255,190,110,${.85 * k * fl})`; g.fill(path);
    g.globalAlpha = .4 * k; g.fillStyle = BUBUR; g.fill(path);
    g.restore();
  }

  // ---------- kamera & paralaks ----------
  const ilu = (i: number) => S[i].ilustrasi || (S[i].jenis === 'faedah' ? 'lentera' : S[i].jenis === 'penutup' ? 'hati' : S[i].jenis === 'hook' ? (S[1]?.ilustrasi || 'masjid') : 'quran');
  const BAG: Bagian[][] = S.map((s, i) => (s.jenis === 'dalil' ? [] : adegan(ilu(i), s.tokoh).filter((b) => !b.hiasLangit)));
  const t0 = S.map((s, i) => (i === 0 ? 0 : s.mulai - .5));
  const t1 = S.map((_, i) => (i < N - 1 ? t0[i + 1] : DUR + 5));
  const KAM = S.map((s, i) => ({ x: s.jenis === 'dalil' ? 60 : ((i % 3) - 1) * 30, y: s.jenis === 'hook' ? -120 : s.jenis === 'dalil' ? 40 : -40 - (i % 2) * 40, z: s.jenis === 'dalil' ? 1.12 : s.jenis === 'penutup' ? .97 : 1.02 + (i % 2) * .03 }));
  function kamera(t: number) {
    let i = 0; while (i < N - 1 && t >= t0[i + 1]) i++;
    const a = KAM[i], b = KAM[i + 1] || a, pindah = i < N - 1 ? ease(clamp((t - (t1[i] - 1.4)) / 1.4)) : 0;
    const pelan = (t - t0[i]) / Math.max(1, t1[i] - t0[i]) * .03;
    return { x: lerp(a.x, b.x, pindah) + Math.sin(t * .7) * 1.2, y: lerp(a.y, b.y, pindah) + Math.sin(t * .53) * 1.4, z: lerp(a.z, b.z, pindah) + pelan };
  }
  type Kam = ReturnType<typeof kamera>;
  function pasangLapis(cam: Kam, dd: number, dy = 0) { const s = 1 + (cam.z - 1) * (.35 + .65 * dd); g.setTransform(s, 0, 0, s, W / 2 - s * (W / 2 + cam.x * (.3 + .7 * dd)), H / 2 - s * (H / 2 + cam.y * (.35 + .65 * dd)) + dy); }

  // ---------- lapis depan tetap (tanah + kurma + semak) ----------
  const DEPAN = P2((q) => {
    q.moveTo(-200, 1520); q.bezierCurveTo(200, 1470, 600, 1540, 1300, 1490); q.lineTo(1300, 2300); q.lineTo(-200, 2300); q.closePath();
    const daun = (cx: number, cy: number, a: number, l: number) => { q.moveTo(cx, cy); q.quadraticCurveTo(cx + Math.cos(a - .3) * l * .6, cy + Math.sin(a - .3) * l * .6, cx + Math.cos(a) * l, cy + Math.sin(a) * l); q.quadraticCurveTo(cx + Math.cos(a + .25) * l * .55, cy + Math.sin(a + .25) * l * .55, cx, cy); };
    q.moveTo(-10, 1520); q.lineTo(16, 1180); q.lineTo(38, 1180); q.lineTo(24, 1520); q.closePath();
    for (const [a, l] of [[-2.2, 200], [-1.7, 170], [-1.1, 200], [-.5, 210], [.1, 160]]) daun(27, 1175, a, l);
    for (let i = 0; i < 5; i++) { q.moveTo(900 + i * 50, 1520); q.arc(900 + i * 50, 1510, 46 + (i % 2) * 16, Math.PI, 0); }
  });

  // ---------- warna kertas per peran ----------
  function kertas(p: Peran): { w: string; trans: number } | null {
    switch (p) {
      case 'langit': return { w: TANGGA.jauh, trans: .7 };
      case 'jauh': return { w: TANGGA.jauh, trans: .8 };
      case 'air': return { w: TANGGA.jauh, trans: .6 };
      case 'bangunan': case 'atap': return { w: TANGGA.tengah, trans: .45 };
      case 'tanah': return { w: TANGGA.dekat, trans: .2 };
      case 'aksen': case 'kain': return { w: TANGGA.merah, trans: .35 };
      case 'gelap': case 'tokoh': return { w: TANGGA.depan, trans: .06 };
      default: return null; // cahaya, logam → menyala
    }
  }
  /** Motif segmen i sebagai lapisan kertas; masuk naik dari bawah, keluar turun. */
  function motif(i: number, t: number, cam: Kam) {
    const masuk = easeOut(ramp(t, t0[i] - .1, t0[i] + .9)), keluar = ease(ramp(t, t1[i] - .6, t1[i] + .4));
    if (masuk <= 0 || keluar >= 1) return;
    const nyala = ramp(t, t0[i] + .2, t0[i] + 1.4);
    const bag = [...BAG[i]].sort((a, z) => a.lapis - z.lapis), maks = Math.max(1, ...bag.map((b) => b.lapis));
    for (const b of bag) {
      const dd = .3 + .45 * b.lapis / maks, lambat = b.lapis * .08;
      const naik = (1 - easeOut(ramp(t, t0[i] - .1 + lambat, t0[i] + .9 + lambat))) * 900 + ease(ramp(t, t1[i] - .6 + lambat * .5, t1[i] + .4)) * 1000;
      pasangLapis(cam, dd, naik);
      g.translate(40, 610);
      const k = kertas(b.peran);
      if (k) lembar(b.p, k.w, { trans: k.trans, nyala: .5 + .5 * nyala, kotak: [-20, -20, 1040, 1100] });
      else nyalaPath(b.p, nyala * (b.peran === 'logam' ? .7 : 1), t);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- pita kertas ----------
  function pita(teks: string, x: number, y: number, p: number, o: { font?: string; warna?: string; kertas?: string; pad?: number; align?: 'left' | 'center' } = {}) {
    if (p <= 0 || !teks) return 0;
    const { font = `600 54px ${FJ}`, warna = '#2a1a10', kertas: kw = '#f1dcb0', pad = 34, align = 'left' } = o;
    g.save(); g.font = font; const w = g.measureText(teks).width + pad * 2, h = parseInt((font.match(/(\d+)px/) || ['', '54'])[1]) * 1.5;
    const x0 = align === 'center' ? x - w / 2 : x, ww = w * easeOut(p);
    const path = P2((q) => { q.moveTo(x0, y - h / 2); q.lineTo(x0 + ww, y - h / 2); q.lineTo(x0 + ww - 14, y); q.lineTo(x0 + ww, y + h / 2); q.lineTo(x0, y + h / 2); q.closePath(); });
    g.save(); g.translate(0, 10); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(path); g.restore(); g.fillStyle = kw; g.fill(path);
    g.clip(path); g.fillStyle = SERAT; g.fillRect(x0, y - h, w, h * 2);
    g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(LAMPU.x, LAMPU.y, 0, LAMPU.x, LAMPU.y, 800); gr.addColorStop(0, 'rgba(255,180,90,.25)'); gr.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = gr; g.fillRect(x0, y - h, w, h * 2); g.globalCompositeOperation = 'source-over';
    g.fillStyle = warna; g.textBaseline = 'middle'; g.fillText(teks, x0 + pad, y + 2);
    g.restore();
    return w;
  }
  /** Teks panjang → beberapa pita bertumpuk (maks n baris), ukuran huruf menyesuaikan. */
  function pitaBaris(teks: string, x: number, y: number, t: number, mulai: number, o: { besar: number; kecil: number; n: number; berat?: number; align?: 'left' | 'center'; kertas?: string; warna?: string; italic?: boolean }) {
    const fam = `${o.italic ? 'italic ' : ''}${o.berat || 600} {s}px ${FJ}`, maks = 940 - 68;
    const fs = pasFont(g, teks, fam, o.besar, o.kecil, maks, o.n), font = fam.replace('{s}', String(fs));
    g.font = font; const baris = bungkus(g, teks, maks);
    baris.forEach((l, k) => pita(l, x, y + k * fs * 1.62, ramp(t, mulai + k * .45, mulai + .7 + k * .45), { font, align: o.align, kertas: o.kertas, warna: o.warna }));
    return y + baris.length * fs * 1.62;
  }

  // ---------- overlay per segmen ----------
  function teksSegmen(i: number, t: number, a: number) {
    if (a <= 0) return;
    const s = S[i];
    g.save(); g.globalAlpha = a;
    if (s.jenis === 'hook') pitaBaris(judulSegmen(s), 70, 300, t, s.mulai + 1.2, { besar: 88, kecil: 52, n: 3, berat: 600 });
    else if (s.jenis === 'poin') {
      pita(`${s.no || i}`, 70, 260, ramp(t, s.mulai + .2, s.mulai + .7), { font: `600 58px ${FJ}`, kertas: TANGGA.merah, warna: '#fbeede' });
      pitaBaris(judulSegmen(s), 70, 380, t, s.mulai + .5, { besar: 62, kecil: 40, n: 3 });
    } else if (s.jenis === 'faedah') {
      pita('Amalkan', 70, 280, ramp(t, s.mulai + .3, s.mulai + 1), { font: `600 66px ${FJ}`, kertas: TANGGA.merah, warna: '#fbeede' });
    } else if (s.jenis === 'penutup') {
      const y = pitaBaris(judulSegmen(s), 540, 340, t, s.mulai + .3, { besar: 64, kecil: 40, n: 3, align: 'center' });
      pita('Sunnah Daily', 540, y + 50, ramp(t, s.mulai + 2.2, s.mulai + 3), { align: 'center', font: `italic 500 50px ${FT}`, kertas: TANGGA.merah, warna: '#fbeede' });
    } else if (s.jenis === 'dalil') kartuArab(i, t);
    g.restore();
  }
  function kartuArab(i: number, t: number) {
    const s = S[i], x0 = 80, y0 = 240, w = 920;
    let fs = 52; g.save(); g.font = `400 ${fs}px Amiri`; g.direction = 'rtl'; let baris = bungkus(g, s.arab || '', w - 110);
    while (baris.length > 8 && fs > 34) { fs -= 4; g.font = `400 ${fs}px Amiri`; baris = bungkus(g, s.arab || '', w - 110); }
    g.restore();
    const lh = fs * 2.15, h = 110 + baris.length * lh;
    lembar(P2((q) => q.roundRect(x0, y0, w, h, 6)), '#141a36', { trans: .06, nyala: .6, kotak: [x0, y0, w, h] });
    const lama = Math.max(1, s.ucapAkhir - s.mulai - 1.2) * .6;
    g.save(); g.font = `400 ${fs}px Amiri`; g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.globalCompositeOperation = 'lighter';
    baris.forEach((l, k) => {
      const kk = ramp(t, s.mulai + .3 + k * lama / baris.length, s.mulai + 1.3 + k * lama / baris.length); if (kk <= 0) return;
      const y = y0 + 80 + k * lh;
      g.save(); g.shadowColor = '#ffb862'; g.shadowBlur = 24 * kk; g.fillStyle = `rgba(255,196,120,${kk})`;
      g.beginPath(); g.rect(x0 + w - 55 - (w - 110) * easeOut(kk), y - lh / 2, (w - 110) * easeOut(kk) + 10, lh); g.clip(); g.fillText(l, x0 + w - 55, y); g.restore();
    });
    g.restore();
    const der = derajatRapi(s);
    pitaBaris(`${s.sumber || ''}${der ? ' · ' + der : ''}`, 540, y0 + h + 70, t, s.mulai + 2.6, { besar: 42, kecil: 30, n: 2, berat: 500, italic: true, align: 'center' });
  }

  function subtitle(t: number) {
    const s = subPada(SUB, t); if (!s) return;
    const a = ramp(t, s.t0 - .15, s.t0 + .15) * (1 - ramp(t, s.t1 - .15, s.t1));
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.font = `500 44px ${FT}`; g.textAlign = 'center';
    const baris = bungkus(g, s.text, 940), y0 = 1660 - (baris.length - 1) * 56;
    g.fillStyle = 'rgba(5,6,16,.35)'; g.fillRect(0, y0 - 60, W, baris.length * 56 + 60);
    g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 12; g.fillStyle = '#f6ead2'; baris.forEach((l, i) => g.fillText(l, W / 2, y0 + i * 56));
    g.restore();
  }

  const iFaedah = Math.max(0, S.findIndex((s) => s.jenis === 'faedah')), iPen = N - 1;
  return {
    gambar(t: number) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowColor = 'transparent';
      const fajar = ease(ramp(t, S[iFaedah].mulai - 1.2, S[iFaedah].mulai + 1.2)) * (1 - ease(ramp(t, S[iPen].mulai + 1, S[iPen].mulai + 3)) * .3);
      TANGGA = Object.fromEntries((Object.keys(MALAM) as (keyof Tangga)[]).map((k) => [k, hex(mix(MALAM[k], FAJAR[k], fajar))])) as Tangga;
      const lubang = ease(ramp(t, .2, 1.4)), nyala0 = ease(ramp(t, .8, 1.6));
      const cam = kamera(t);
      g.fillStyle = '#03050f'; g.fillRect(0, 0, W, H);
      // langit + bulan sabit (lubang) + bintang
      pasangLapis(cam, 0);
      const bx = 820, by = 300 - fajar * 100;
      LAMPU = { x: bx, y: by + 120, k: lerp(.25, 1, nyala0) };
      lembar(P2((q) => q.rect(-400, -900, 1900, 3000)), TANGGA.langit, { trans: .9, nyala: nyala0, bayang: false, kotak: [-400, -900, 1900, 3000] });
      g.save(); g.globalCompositeOperation = 'lighter';
      const rb = 30 + 60 * lubang;
      SX.clearRect(0, 0, 400, 400); SX.globalCompositeOperation = 'source-over'; SX.fillStyle = `rgba(255,214,150,${.25 + .75 * lubang})`;
      SX.beginPath(); SX.arc(200, 200, Math.max(3, rb), 0, TAU); SX.fill();
      SX.globalCompositeOperation = 'destination-out'; SX.beginPath(); SX.arc(200 + rb * .42 * lubang, 200 - rb * .24 * lubang, Math.max(0, rb * .88 * lubang), 0, TAU); SX.fill();
      g.shadowColor = TANGGA.cahaya; g.shadowBlur = 70 * lubang; g.drawImage(SABIT, bx - 200, by - 200);
      g.shadowBlur = 0;
      for (const [x, y, s, ph] of BINTANG) { const k = nyala0 * (.5 + .5 * Math.sin(t * 1.3 + ph)) * (1 - fajar * .8); if (k > .05) { g.fillStyle = `rgba(255,200,140,${k * .14})`; g.beginPath(); g.arc(x, y, s * 3.2, 0, TAU); g.fill(); g.fillStyle = `rgba(255,230,190,${k})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); } }
      g.restore();
      // motif segmen (yang keluar + yang masuk)
      for (let i = 0; i < N; i++) if (S[i].jenis !== 'dalil' && t > t0[i] - .2 && t < t1[i] + .5) motif(i, t, cam);
      // depan tetap
      pasangLapis(cam, 1); lembar(DEPAN, TANGGA.depan, { trans: .05, nyala: .3 + .7 * nyala0, kotak: [-200, 1050, 1500, 1250] });
      g.setTransform(1, 0, 0, 1, 0, 0);
      // teks per segmen (larut)
      for (let i = 0; i < N; i++) { const a = ramp(t, t0[i], t0[i] + .6) * (1 - ramp(t, t1[i] - .3, t1[i] + .3)); teksSegmen(i, t, a); }
      const v = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const hangat = ramp(t, DUR - 1.4, DUR); if (hangat > 0) { g.fillStyle = `rgba(255,190,110,${.25 * hangat})`; g.fillRect(0, 0, W, H); }
      subtitle(t);
    },
  };
}
