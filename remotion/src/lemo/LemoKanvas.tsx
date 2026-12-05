// Komposisi Lemo: satu <canvas> 1080×1920; style dibuat sekali (tekstur, tata letak) lalu gambar(t) tiap frame.
// Audio tidak dipasang di sini: suara + SFX dicampur dan disatukan oleh remotion_video.py setelah render.
import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { buatEmas } from './emas';
import { buatLentera } from './lentera';
import { buatPiktogram } from './piktogram';
import { DataLemo, H, PembuatStyle, Style, W } from './umum';

export const STYLE_LEMO: Record<string, PembuatStyle> = { emas: buatEmas, piktogram: buatPiktogram, lentera: buatLentera };

const LemoKanvas: React.FC<{ data: DataLemo; style: string }> = ({ data, style }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null), gaya = useRef<Style | null>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return;
    const g = c.getContext('2d')!;
    if (!gaya.current) gaya.current = STYLE_LEMO[style](g, data);
    gaya.current.gambar(frame / fps);
  }, [frame, fps, data, style]);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <canvas ref={ref} width={W} height={H} style={{ width: '100%', height: '100%' }} />
    </AbsoluteFill>
  );
};

export const LemoEmas: React.FC<DataLemo> = (p) => <LemoKanvas data={p} style="emas" />;
export const LemoPiktogram: React.FC<DataLemo> = (p) => <LemoKanvas data={p} style="piktogram" />;
export const LemoLentera: React.FC<DataLemo> = (p) => <LemoKanvas data={p} style="lentera" />;
