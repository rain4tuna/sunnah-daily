// Template 4 — Glossy Space: planet mini mengilap di angkasa malam; bloom untuk kilau/cahaya berpendar.
// Kamera hanya geser + zoom pelan; pergantian segmen berupa potongan biasa. Lapisan teks sama dengan template lain.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { Dunia, buatDunia } from './dunia';
import { ilustrasiSegmen } from '../lemo/lafaz';
import { tanpaGPU } from '../lemo/gpu';
import { gambarTeks } from '../lowpoly/LemoLowPoly';
import { DataLemo, H, W, clamp, potongSub, segmenPada } from '../lemo/umum';

type Mesin = { cam: THREE.PerspectiveCamera; kom: EffectComposer; lintas: RenderPass; adegan: Dunia[] };

function siapkan(c: HTMLCanvasElement, d: DataLemo): Mesin {
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
  // Tanpa GPU (runner CI): resolusi 3D 70% tanpa MSAA; teks tetap tajam karena di kanvas terpisah.
  const cpu = tanpaGPU(r), sk = cpu ? .7 : 1, w = Math.round(W * sk), h = Math.round(H * sk);
  r.setPixelRatio(1); r.setSize(w, h, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .9;
  const S = d.segmen, adegan = S.map((s) => buatDunia(r, ilustrasiSegmen(s.jenis === 'penutup' ? S[0] : s)));
  const cam = new THREE.PerspectiveCamera(32, W / H, .1, 120);
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: cpu ? 0 : 4, type: THREE.HalfFloatType });
  const kom = new EffectComposer(r, rt); kom.setPixelRatio(1); kom.setSize(w, h);
  const lintas = new RenderPass(adegan[0].scene, cam); kom.addPass(lintas);
  kom.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .45, .45, 1.0));
  kom.addPass(new OutputPass());
  return { cam, kom, lintas, adegan };
}

function gambar3D(m: Mesin, d: DataLemo, t: number) {
  const i = segmenPada(d, t), s = d.segmen[i], a = m.adegan[i];
  const u = clamp((t - s.mulai) / Math.max(1, s.akhir - s.mulai)), arah = i % 2 ? -1 : 1;
  a.gerak.forEach((f) => f(t - s.mulai, u));
  const geser = (u - .5) * .7 * arah, jarak = a.jarak * 1.7 * (1.07 - u * .12), naik = .6;
  m.cam.position.set(a.fokus.x + geser, a.fokus.y + naik + jarak * .14, a.fokus.z + jarak);
  m.cam.lookAt(a.fokus.x + geser * .5, a.fokus.y + naik, a.fokus.z);
  m.lintas.scene = a.scene;
  m.kom.render();
}

export const LemoGlossy: React.FC<DataLemo> = (d) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref3 = useRef<HTMLCanvasElement>(null), ref2 = useRef<HTMLCanvasElement>(null);
  const mesin = useRef<Mesin | null>(null), subs = useRef<ReturnType<typeof potongSub> | null>(null);
  const [tunggu] = useState(() => delayRender('Glossy: menunggu font'));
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
    <AbsoluteFill style={{ background: '#1F2621' }}>
      <canvas ref={ref3} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <canvas ref={ref2} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
    </AbsoluteFill>
  );
};
