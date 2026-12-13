// Template 3 — Sketchbook: halaman buku sketsa; tiap segmen adegannya digambar ulang (garis → arsiran → cat air),
// kamera hanya geser + zoom pelan di atas kertas. Lapisan teks sama dengan template 1 & 2.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { AdeganSketsa, buatAdeganSketsa } from './adegan';
import { gambarEl, kertas } from './sketsa';
import { ilustrasiSegmen } from '../lemo/lafaz';
import { gambarTeks } from '../lowpoly/LemoLowPoly';
import { DataLemo, H, W, clamp, potongSub, segmenPada } from '../lemo/umum';

type Mesin = { adegan: (AdeganSketsa & { tema: 'siang' })[] };

function siapkan(d: DataLemo): Mesin {
  const S = d.segmen;
  return { adegan: S.map((s) => ({ ...buatAdeganSketsa(ilustrasiSegmen(s.jenis === 'penutup' ? S[0] : s)), tema: 'siang' as const })) };
}

function gambarHalaman(g: CanvasRenderingContext2D, m: Mesin, d: DataLemo, t: number) {
  const i = segmenPada(d, t), s = d.segmen[i], a = m.adegan[i], ts = t - s.mulai;
  const u = clamp(ts / Math.max(1, s.akhir - s.mulai)), arah = i % 2 ? -1 : 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(kertas(), 0, 0);
  // Kamera: zoom pelan maju + geser pelan kiri-kanan, berpusat di titik fokus adegan.
  const z = .94 + u * .07, geser = (u - .5) * 40 * arah, [fx, fy] = a.fokus;
  g.setTransform(z, 0, 0, z, fx - fx * z + geser, fy - fy * z + 60);
  gambarEl(g, a.els, ts, i);
  if (a.tokoh) gambarEl(g, a.tokoh(ts), ts, i + 50);
  a.gambar?.(g, ts);
  g.setTransform(1, 0, 0, 1, 0, 0);
}

export const LemoSketsa: React.FC<DataLemo> = (d) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref1 = useRef<HTMLCanvasElement>(null), ref2 = useRef<HTMLCanvasElement>(null);
  const mesin = useRef<Mesin | null>(null), subs = useRef<ReturnType<typeof potongSub> | null>(null);
  const [tunggu] = useState(() => delayRender('Sketsa: menunggu font'));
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
    if (!siap || !ref1.current || !ref2.current) return;
    if (!mesin.current) { mesin.current = siapkan(d); subs.current = potongSub(d, 64); }
    const t = frame / fps;
    gambarHalaman(ref1.current.getContext('2d')!, mesin.current, d, t);
    gambarTeks(ref2.current.getContext('2d')!, mesin.current, d, subs.current!, t);
  }, [frame, fps, d, siap]);
  return (
    <AbsoluteFill style={{ background: '#F6F1E7' }}>
      <canvas ref={ref1} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <canvas ref={ref2} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
    </AbsoluteFill>
  );
};
