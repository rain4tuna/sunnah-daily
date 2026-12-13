// Lembar periksa aset low-poly (bukan untuk tayang): semua adegan lalu semua klip gerak tokoh, berurutan.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { Adegan, NAMA_ADEGAN, PALET, buatAdegan, lampu, tanah, pohon } from './kit';
import { BUSANA, Klip, tokohHidup } from './tokoh';
import { H, W } from '../lemo/umum';

const CONTOH_TOKOH: Record<string, string> = {
  masjid: 'berjalan', fajar: 'berdoa', air: 'berdiri', hidangan: 'duduk', belajar_ilmu: 'duduk_membaca', doa_malam: 'shalat',
  waktu_subuh: 'berjalan', pintu: 'menunjuk', taman_berkah: 'berjalan', kota_malam: 'berdiri', badai: 'panik', lentera: '',
};
const KLIP: [Klip, string, number][] = [
  ['diam', 'Berdiri (napas & goyang halus)', 3.5], ['berjalan', 'Berjalan', 3.5], ['berdoa', 'Berdoa', 3.5],
  ['shalat', 'Shalat: takbir, qiyam, rukuk, i’tidal, sujud, duduk', 13], ['membaca', 'Duduk membaca', 3.5], ['duduk', 'Duduk', 3],
  ['berbagi', 'Berbagi', 4], ['menunjuk', 'Menunjuk', 3], ['panik', 'Panik', 3], ['takut', 'Takut', 3],
];
const DUR_ADEGAN = 2.8;

type Item = { judul: string; sub: string; dur: number; a: Adegan; dekat?: boolean };
function daftar(): Item[] {
  const out: Item[] = NAMA_ADEGAN.map((n, i) => ({ judul: n.replace(/_/g, ' '), sub: `Adegan ${i + 1}/${NAMA_ADEGAN.length}`, dur: DUR_ADEGAN, a: buatAdegan(n, CONTOH_TOKOH[n]) }));
  KLIP.forEach(([k, label, dur], i) => {
    const p = PALET.siang, g = new THREE.Group(), gerak: Adegan['gerak'] = [];
    g.add(tanah(p, 5)); const ph = pohon(p, 1.6, -1.5, 1, 3); g.add(ph.obj); gerak.push(ph.gerak);
    const jalan = k === 'berjalan';
    const t = tokohHidup(p, k, jalan ? -1.2 : 0, .6, { putar: jalan ? Math.PI / 2 : k === 'shalat' ? Math.PI / 2 : .35, ke: jalan ? [1.2, .6] : undefined, busana: (['jubah', 'jubah2', 'jubah3'] as const)[i % 3] });
    g.add(t.obj); gerak.push(t.gerak);
    out.push({ judul: label, sub: `Gerak tokoh ${i + 1}/${KLIP.length}`, dur, dekat: true, a: { grup: g, tema: 'siang', fokus: new THREE.Vector3(0, 1, .6), jarak: 3.6, gerak } });
  });
  {
    const p = PALET.siang, g = new THREE.Group(), gerak: Adegan['gerak'] = [];
    g.add(tanah(p, 5));
    BUSANA.forEach((b, i) => { const t = tokohHidup(p, 'diam', i < 5 ? (i - 2) * .52 : (i - 6) * .62, i < 5 ? -.5 : .75, { busana: b, benih: i * .8, putar: .15 }); g.add(t.obj); gerak.push(t.gerak); });
    out.push({ judul: 'Busana pria, wanita & anak', sub: 'Variasi pakaian', dur: 4, dekat: true, a: { grup: g, tema: 'siang', fokus: new THREE.Vector3(0, 1, .45), jarak: 6.4, gerak } });
  }
  return out;
}
export const DURASI_GALERI = NAMA_ADEGAN.length * DUR_ADEGAN + KLIP.reduce((s, k) => s + k[2], 0) + 4;

export const GaleriLowPoly: React.FC = () => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref3 = useRef<HTMLCanvasElement>(null), ref2 = useRef<HTMLCanvasElement>(null);
  const st = useRef<{ r: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; items: Item[]; scene: THREE.Scene[] } | null>(null);
  const [tunggu] = useState(() => delayRender('Galeri: font'));
  const [siap, setSiap] = useState(false);
  useEffect(() => { document.fonts.ready.then(() => { setSiap(true); continueRender(tunggu); }); }, [tunggu]);
  useLayoutEffect(() => {
    if (!siap || !ref3.current || !ref2.current) return;
    if (!st.current) {
      const r = new THREE.WebGLRenderer({ canvas: ref3.current, antialias: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.outputColorSpace = THREE.SRGBColorSpace;
      const items = daftar();
      const scene = items.map((it) => { const sc = new THREE.Scene(), bg = PALET[it.a.tema].latar; sc.background = new THREE.Color(bg); sc.fog = new THREE.Fog(bg, 12, 30); sc.add(it.a.grup); lampu(sc, it.a.tema); return sc; });
      st.current = { r, cam: new THREE.PerspectiveCamera(36, W / H, .1, 100), items, scene };
    }
    const { r, cam, items, scene } = st.current;
    let t = frame / fps, i = 0;
    while (i < items.length - 1 && t >= items[i].dur) { t -= items[i].dur; i++; }
    const it = items[i], u = Math.min(1, t / it.dur), a = it.a;
    a.gerak.forEach((f) => f(t, u));
    const jarak = a.jarak * (it.dekat ? 1 : 1.5) * (1.06 - u * .1), geser = (u - .5) * .6;
    cam.position.set(a.fokus.x + geser, a.fokus.y + .5, a.fokus.z + jarak); cam.lookAt(a.fokus.x + geser, a.fokus.y, a.fokus.z);
    r.render(scene[i], cam);
    const g = ref2.current.getContext('2d')!, P = PALET[a.tema];
    g.clearRect(0, 0, W, H); g.textAlign = 'center';
    g.font = '800 30px Nunito'; g.fillStyle = P.sage; g.fillText(it.sub.toUpperCase(), W / 2, 270);
    g.font = '600 72px Fraunces'; g.fillStyle = P.tinta;
    const kata = it.judul.split(' '); let baris = '', y = 360;
    for (const k of kata) { const coba = baris ? baris + ' ' + k : k; if (g.measureText(coba).width > W - 200 && baris) { g.fillText(baris, W / 2, y); y += 80; baris = k; } else baris = coba; }
    g.fillText(baris, W / 2, y);
  }, [frame, fps, siap]);
  return (
    <AbsoluteFill style={{ background: '#F6F1E7' }}>
      <canvas ref={ref3} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <canvas ref={ref2} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
    </AbsoluteFill>
  );
};
