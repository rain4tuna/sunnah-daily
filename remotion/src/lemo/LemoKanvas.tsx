// Komposisi Lemo: satu <canvas> 1080×1920; style dibuat sekali (tekstur, tata letak) lalu gambar(t) tiap frame.
// Audio tidak dipasang di sini: suara + SFX dicampur dan disatukan oleh remotion_video.py setelah render.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { buatEmas } from './emas';
import { buatLentera } from './lentera';
import { buatPiktogram } from './piktogram';
import { DataLemo, H, PembuatStyle, Style, W } from './umum';

export const STYLE_LEMO: Record<string, PembuatStyle> = { emas: buatEmas, piktogram: buatPiktogram, lentera: buatLentera };

const LemoKanvas: React.FC<{ data: DataLemo; style: string }> = ({ data, style }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null), gaya = useRef<Style | null>(null);
  // Jangan menggambar sebelum semua font selesai dimuat: gambar canvas yang berat bisa menahan pemuatan font
  // (tab render lalu kena batas waktu delayRender "font"), dan teks yang tergambar dengan font cadangan jadi salah.
  const [tunggu] = useState(() => delayRender('Lemo: menunggu font'));
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    // document.fonts.ready bisa selesai sebelum font yang ditanam benar-benar terurai; cek status tiap FontFace.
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
    const c = ref.current; if (!c || !siap) return;
    const g = c.getContext('2d')!;
    if (!gaya.current) gaya.current = STYLE_LEMO[style](g, data);
    gaya.current.gambar(frame / fps);
  }, [frame, fps, data, style, siap]);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <canvas ref={ref} width={W} height={H} style={{ width: '100%', height: '100%' }} />
    </AbsoluteFill>
  );
};

export const LemoEmas: React.FC<DataLemo> = (p) => <LemoKanvas data={p} style="emas" />;
export const LemoPiktogram: React.FC<DataLemo> = (p) => <LemoKanvas data={p} style="piktogram" />;
export const LemoLentera: React.FC<DataLemo> = (p) => <LemoKanvas data={p} style="lentera" />;
