// Template 2 — HD-2D Pixel: diorama 3D bertekstur pixel-art + sprite, diolah bloom (cahaya berpendar),
// tilt-shift (tepi atas-bawah kabur seperti miniatur) dan vignette. Kamera hanya geser + zoom pelan;
// pergantian segmen berupa potongan biasa. Lapisan teks sama dengan template 1 (font & palet guideline).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { VignetteShader } from 'three/examples/jsm/shaders/VignetteShader.js';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { Dunia, buatDunia } from './dunia';
import { ilustrasiSegmen } from '../lemo/lafaz';
import { tanpaGPU } from '../lemo/gpu';
import { gambarTeks } from '../lowpoly/LemoLowPoly';
import { DataLemo, H, W, clamp, potongSub, segmenPada } from '../lemo/umum';

type Mesin = { r: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; kom: EffectComposer; lintas: RenderPass; adegan: Dunia[] };

function siapkan(c: HTMLCanvasElement, d: DataLemo): Mesin {
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: false, preserveDrawingBuffer: true });
  const cpu = tanpaGPU(r), sk = cpu ? .7 : 1, w = Math.round(W * sk), h = Math.round(H * sk);
  r.setPixelRatio(1); r.setSize(w, h, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
  const S = d.segmen, adegan: Dunia[] = [];
  S.forEach((s, i) => {
    if (s.jenis === 'penutup') adegan.push(buatDunia(ilustrasiSegmen(S[0])));
    else if (!s.ilustrasi) adegan.push(buatDunia(undefined, i ? adegan[i - 1].tema : 'siang'));
    else adegan.push(buatDunia(ilustrasiSegmen(s)));
  });
  const cam = new THREE.PerspectiveCamera(30, W / H, .1, 120);
  const kom = new EffectComposer(r); kom.setPixelRatio(1); kom.setSize(w, h);
  const lintas = new RenderPass(adegan[0].scene, cam); kom.addPass(lintas);
  kom.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .55, .5, .86));
  const th = new ShaderPass(HorizontalTiltShiftShader); th.uniforms.h.value = 5 / w; th.uniforms.r.value = .5; kom.addPass(th);
  const tv = new ShaderPass(VerticalTiltShiftShader); tv.uniforms.v.value = 5 / h; tv.uniforms.r.value = .5; kom.addPass(tv);
  const vg = new ShaderPass(VignetteShader); vg.uniforms.offset.value = .95; vg.uniforms.darkness.value = 1.05; kom.addPass(vg);
  kom.addPass(new OutputPass());
  return { r, cam, kom, lintas, adegan };
}

function gambar3D(m: Mesin, d: DataLemo, t: number) {
  const i = segmenPada(d, t), s = d.segmen[i], a = m.adegan[i];
  const u = clamp((t - s.mulai) / Math.max(1, s.akhir - s.mulai)), arah = i % 2 ? -1 : 1;
  a.gerak.forEach((f) => f(t - s.mulai, u));
  // Kamera diorama: agak tinggi menatap ke bawah; geser pelan kiri-kanan + zoom pelan maju.
  const geser = (u - .5) * .8 * arah, jarak = a.jarak * 1.75 * (1.07 - u * .12);
  m.cam.position.set(a.fokus.x + geser, a.fokus.y + jarak * .42, a.fokus.z + jarak);
  m.cam.lookAt(a.fokus.x + geser, a.fokus.y, a.fokus.z);
  m.lintas.scene = a.scene;
  m.kom.render();
}

export const LemoPixel: React.FC<DataLemo> = (d) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref3 = useRef<HTMLCanvasElement>(null), ref2 = useRef<HTMLCanvasElement>(null);
  const mesin = useRef<Mesin | null>(null), subs = useRef<ReturnType<typeof potongSub> | null>(null);
  const [tunggu] = useState(() => delayRender('Pixel: menunggu font'));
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
