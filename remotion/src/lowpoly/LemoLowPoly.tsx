// Template 3D low-poly: tiap segmen = satu adegan three.js (flatShading, palet Pastel Minimalis, 2 lampu),
// kamera hanya geser pelan + zoom pelan; pergantian segmen berupa potongan biasa (tanpa transisi baru).
// Teks (judul, subtitle, kartu dalil) digambar di kanvas 2D di atasnya dengan font guideline (Fraunces + Nunito).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { Adegan, PALET, buatAdegan, lampu } from './kit';
import { DataLemo, H, W, bungkus, clamp, derajatRapi, easeOut, judulSegmen, pasFont, potongSub, segmenPada, subPada } from '../lemo/umum';

const TEPI = 96;

type Mesin = { r: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; scene: THREE.Scene[]; adegan: Adegan[] };

function siapkan(c: HTMLCanvasElement, d: DataLemo): Mesin {
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const S = d.segmen, hook = S[0];
  // Segmen tanpa ilustrasi: dalil memakai latar umum bertema sama dengan segmen sebelumnya; penutup mengulang adegan hook.
  const adegan: Adegan[] = [];
  S.forEach((s, i) => {
    if (s.jenis === 'penutup') adegan.push(buatAdegan(hook.ilustrasi, hook.tokoh));
    else if (!s.ilustrasi) adegan.push(buatAdegan('latar', '', i ? adegan[i - 1].tema : 'siang'));
    else adegan.push(buatAdegan(s.ilustrasi, s.tokoh));
  });
  const scene = adegan.map((a) => {
    const sc = new THREE.Scene(), bg = PALET[a.tema].latar;
    sc.background = new THREE.Color(bg); sc.fog = new THREE.Fog(bg, 12, 30);
    sc.add(a.grup); lampu(sc, a.tema);
    return sc;
  });
  const cam = new THREE.PerspectiveCamera(36, W / H, .1, 100);
  return { r, cam, scene, adegan };
}

function gambar3D(m: Mesin, d: DataLemo, t: number) {
  const i = segmenPada(d, t), s = d.segmen[i], a = m.adegan[i];
  const u = clamp((t - s.mulai) / Math.max(1, s.akhir - s.mulai));
  const arah = i % 2 ? -1 : 1;
  // Geser pelan (kiri-kanan) + zoom pelan (maju), keduanya linear lembut.
  const geser = (u - .5) * .9 * arah, jarak = a.jarak * 1.5 * (1.08 - u * .14);
  a.gerak.forEach((f) => f(t - s.mulai, u));
  m.cam.position.set(a.fokus.x + geser, a.fokus.y + .55, a.fokus.z + jarak);
  m.cam.lookAt(a.fokus.x + geser, a.fokus.y, a.fokus.z);
  m.r.render(m.scene[i], m.cam);
}

// ---------- lapisan teks ----------
function bulat(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** Lapisan teks bersama (dipakai juga template lain): cukup tahu tema warna tiap segmen. */
export function gambarTeks(g: CanvasRenderingContext2D, m: { adegan: { tema: 'siang' | 'malam' }[] }, d: DataLemo, subs: ReturnType<typeof potongSub>, t: number) {
  g.clearRect(0, 0, W, H);
  const i = segmenPada(d, t), s = d.segmen[i], tema = m.adegan[i].tema, P = PALET[tema];
  const masuk = easeOut((t - s.mulai) / .5);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';

  // Kicker
  g.globalAlpha = 1; g.font = '800 30px Nunito'; g.fillStyle = P.sage;
  g.letterSpacing = '6px'; g.fillText(d.kicker || 'SUNNAH DAILY', W / 2, 262); g.letterSpacing = '0px';

  if (s.jenis === 'dalil') return kartuDalil(g, s, P, masuk, subs, t);

  // Judul segmen
  const judul = s.jenis === 'penutup' ? (s as any).loopEcho?.replace(/\.+$/, '') || judulSegmen(s) : judulSegmen(s);
  let y = 330;
  if (s.jenis === 'poin' && s.no) {
    g.globalAlpha = masuk; g.font = '800 28px Nunito'; const lab = `POIN ${s.no}`, lw = g.measureText(lab).width + 48;
    g.fillStyle = P.terakota; bulat(g, W / 2 - lw / 2, y - 6, lw, 50, 25); g.fill();
    g.fillStyle = tema === 'malam' ? '#1F2621' : '#FFFFFF'; g.fillText(lab, W / 2, y + 30); y += 74;
  }
  if (judul) {
    const fam = '600 {s}px Fraunces, Amiri', fs = pasFont(g, judul, fam, 86, 54, W - 2 * TEPI, 3);
    g.font = fam.replace('{s}', String(fs)); const baris = bungkus(g, judul, W - 2 * TEPI);
    g.globalAlpha = masuk; g.fillStyle = P.tinta;
    baris.forEach((b, k) => g.fillText(b, W / 2, y + fs + k * fs * 1.12 + (1 - masuk) * 24));
  }
  if (s.jenis === 'penutup') {
    g.globalAlpha = easeOut((t - s.mulai - .6) / .5);
    g.font = '800 40px Nunito'; const aj = s.ajakan || 'Simpan agar mudah diamalkan', aw = Math.min(W - 2 * TEPI, g.measureText(aj).width + 80);
    g.fillStyle = P.terakota; bulat(g, W / 2 - aw / 2, y + 250, aw, 84, 42); g.fill();
    g.fillStyle = tema === 'malam' ? '#1F2621' : '#FFFFFF'; g.fillText(aj, W / 2, y + 306);
    g.font = '600 44px Fraunces'; g.fillStyle = P.tinta; g.fillText(d.handle || '@sun_nahdaily', W / 2, y + 400);
  }
  g.globalAlpha = 1;
  subtitle(g, P, tema, subs, t, 1400);
}

/** Subtitle di pita lembut; kata yang sedang diucapkan diwarnai terakota (perkiraan proporsional). */
function subtitle(g: CanvasRenderingContext2D, P: (typeof PALET)['siang'] | (typeof PALET)['malam'], tema: string, subs: ReturnType<typeof potongSub>, t: number, y0: number) {
  const sb = subPada(subs, t); if (!sb) return;
  g.font = '600 46px Nunito, Amiri'; const maks = W - 2 * TEPI - 60, baris = bungkus(g, sb.text, maks);
  const lh = 62, h = baris.length * lh + 44;
  g.fillStyle = tema === 'malam' ? 'rgba(42,50,44,.88)' : 'rgba(246,241,231,.9)';
  bulat(g, TEPI, y0, W - 2 * TEPI, h, 30); g.fill();
  const kata = sb.text.split(/\s+/), total = sb.text.length, u = clamp((t - sb.t0) / Math.max(.3, sb.t1 - sb.t0 - .3));
  let hitung = 0, idx = 0; const aktif = kata.findIndex((k) => (hitung += k.length + 1) / total >= u);
  g.textAlign = 'left';
  baris.forEach((b, k) => {
    const kk = b.split(' '); let x = W / 2 - g.measureText(b).width / 2; const y = y0 + 22 + lh * (k + 1) - 16;
    for (const w of kk) { g.fillStyle = idx === aktif ? P.terakotaTua : P.tinta; g.fillText(w, x, y); x += g.measureText(w + ' ').width; idx++; }
  });
  g.textAlign = 'center';
}

function kartuDalil(g: CanvasRenderingContext2D, s: DataLemo['segmen'][number], P: (typeof PALET)['siang'] | (typeof PALET)['malam'], masuk: number, subs: ReturnType<typeof potongSub>, t: number) {
  const x = TEPI - 20, w = W - 2 * x, y = 340 + (1 - masuk) * 40;
  g.font = '400 52px Amiri'; g.direction = 'rtl';
  let fs = 52, ar = bungkus(g, s.arab || '', w - 110);
  while (ar.length > 7 && fs > 34) { fs -= 4; g.font = `400 ${fs}px Amiri`; ar = bungkus(g, s.arab || '', w - 110); }
  g.direction = 'ltr';
  const h = 150 + ar.length * fs * 1.75 + 120;
  g.globalAlpha = masuk;
  g.fillStyle = P === PALET.malam ? 'rgba(42,50,44,.94)' : 'rgba(255,253,248,.95)'; bulat(g, x, y, w, h, 36); g.fill();
  g.strokeStyle = P.sage; g.lineWidth = 3; bulat(g, x + 14, y + 14, w - 28, h - 28, 26); g.stroke();
  g.font = '800 30px Nunito'; g.letterSpacing = '5px'; g.fillStyle = P.sage; g.fillText((s.label || 'DALIL').toUpperCase(), W / 2, y + 82); g.letterSpacing = '0px';
  g.font = `400 ${fs}px Amiri`; g.fillStyle = P.tinta; g.direction = 'rtl';
  ar.forEach((b, k) => g.fillText(b, W / 2, y + 150 + (k + .8) * fs * 1.75));
  g.direction = 'ltr';
  const yb = y + h - 62; g.font = '600 32px Nunito'; g.fillStyle = P.redup;
  const der = derajatRapi(s), src = s.sumber || '', tw = g.measureText(src).width;
  if (der) {
    g.font = '800 26px Nunito'; const dw = g.measureText(der).width + 36; const tot = tw + 18 + dw; const x0 = W / 2 - tot / 2;
    g.font = '600 32px Nunito'; g.textAlign = 'left'; g.fillText(src, x0, yb + 10);
    g.fillStyle = P.sage; bulat(g, x0 + tw + 18, yb - 26, dw, 46, 23); g.fill();
    g.font = '800 26px Nunito'; g.fillStyle = P === PALET.malam ? '#1F2621' : '#FFFFFF'; g.fillText(der, x0 + tw + 36, yb + 6); g.textAlign = 'center';
  } else g.fillText(src, W / 2, yb + 10);
  g.globalAlpha = 1;
  subtitle(g, P, P === PALET.malam ? 'malam' : 'siang', subs, t, Math.max(1400, y + h + 40));
}

export const LemoLowPoly: React.FC<DataLemo> = (d) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref3 = useRef<HTMLCanvasElement>(null), ref2 = useRef<HTMLCanvasElement>(null);
  const mesin = useRef<Mesin | null>(null), subs = useRef<ReturnType<typeof potongSub> | null>(null);
  const [tunggu] = useState(() => delayRender('LowPoly: menunggu font'));
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    let h = 0;
    const cek = () => {
      const semua = [...document.fonts];
      if (semua.length && semua.every((f) => f.status === 'loaded' || f.status === 'error')) { setSiap(true); continueRender(tunggu); }
      else h = window.setTimeout(cek, 50);
    };
    cek();
    return () => window.clearTimeout(h);
  }, [tunggu]);
  useLayoutEffect(() => {
    if (!siap || !ref3.current || !ref2.current) return;
    if (!mesin.current) { mesin.current = siapkan(ref3.current, d); subs.current = potongSub(d, 64); }
    const t = frame / fps;
    gambar3D(mesin.current, d, t);
    gambarTeks(ref2.current.getContext('2d')!, mesin.current, d, subs.current!, t);
  }, [frame, fps, d, siap]);
  return (
    <AbsoluteFill style={{ background: '#F6F1E7' }}>
      <canvas ref={ref3} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <canvas ref={ref2} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
    </AbsoluteFill>
  );
};
