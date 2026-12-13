import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Composition, Sequence, cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { FONTS } from "./fontdata";
import data from "./data.json";
import { Grade, Grain, Kepala, Latar, Vignette } from "./Layers";
import { Dalil, Faedah, Hook, Penutup, Poin, Segmen } from "./Scenes";
import { Ilustrasi, JENIS, POSE } from "./Ilustrasi";
import { DataPanjang, H, VideoPanjang, W } from "./Panjang";
import contohPanjang from "./contoh_panjang.json";
import { DataClay, VideoClay } from "./Clay";
import contohClay from "./contoh_clay.json";
import { DataKaya, GaleriKaya, SunnahMotion } from "./SunnahMotion";
import { LemoEmas, LemoLentera, LemoPiktogram } from "./lemo/LemoKanvas";
import { DataLemo } from "./lemo/umum";
import { LemoPixel } from "./pixel/LemoPixel";
import { LemoSketsa } from "./sketsa/LemoSketsa";
import { LemoGlossy } from "./glossy/LemoGlossy";

const FPS = 30;

// Font dimuat dari data yang ditanam (bukan lewat jaringan): pemuatan lewat URL kadang menggantung saat render.
// Handle delayRender dibuat di dalam komponen Root, bukan di tingkat modul: handle tingkat modul dibuat sebelum Remotion
// siap, sehingga continueRender tidak menghentikan timernya dan render yang lebih lama dari batas waktu ikut gagal.
const fontSiap = Promise.all(FONTS.map(({ family, weight, b64 }) => {
  const biner = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const f = new FontFace(family, biner.buffer, { weight });
  document.fonts.add(f);
  return f.load();
}));

type Data = { kicker: string; handle?: string; durasi: number; frame?: number; audio?: string; segmen: Segmen[] };

const ADEGAN = { hook: Hook, poin: Poin, dalil: Dalil, faedah: Faedah, penutup: Penutup } as const;

/** Lapisan dari bawah ke atas: latar -> adegan -> kepala -> grade -> grain -> vignette. */
const Video: React.FC<Data> = ({ kicker, handle, audio, segmen }) => {
  const batas = segmen.map((s) => Math.round(s.mulai * FPS));
  return (
    <AbsoluteFill>
      <Latar />
      {segmen.map((s, i) => {
        const Adegan = ADEGAN[s.jenis];
        const akhir = i + 1 < segmen.length ? batas[i + 1] : Math.round(s.akhir * FPS);
        return (
          <Sequence key={i} from={batas[i]} durationInFrames={akhir - batas[i]}>
            <Adegan s={s} />
          </Sequence>
        );
      })}
      <Kepala kicker={kicker} handle={handle ?? "@sun_nahdaily"} batas={batas} />
      <Grade />
      <Grain />
      <Vignette />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

/** Lembar periksa: semua ilustrasi dalam satu layar (bukan untuk tayang). */
const Galeri: React.FC = () => (
  <AbsoluteFill style={{ background: "#0C1A1D", padding: 30, display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 18, alignContent: "flex-start" }}>
    {JENIS.map((j, i) => (
      <div key={j} style={{ width: 328 }}>
        <Ilustrasi jenis={j} tokoh={i % 5 === 4 ? "" : POSE[i % 4]} tinggi={520} lebar={328} />
        <div style={{ color: "#F6F1E7", fontFamily: "Poppins", fontSize: 24, marginTop: 6 }}>{j}{i % 5 === 4 ? "" : ` + ${POSE[i % 4]}`}</div>
      </div>
    ))}
  </AbsoluteFill>
);

export const Root: React.FC = () => {
  const [tunggu] = useState(() => delayRender("font"));
  useEffect(() => { fontSiap.then(() => continueRender(tunggu), (e) => cancelRender(e)); }, [tunggu]);
  return <Daftar />;
};

const Daftar: React.FC = () => (
  <>
    <Composition
      id="SunnahDaily"
      component={Video}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={Math.ceil((data as Data).durasi * FPS)}
      defaultProps={data as Data}
      calculateMetadata={({ props }) => ({ durationInFrames: props.frame ?? Math.ceil(props.durasi * FPS) })}
    />
    <Composition
      id="SunnahPanjang"
      component={VideoPanjang}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={Math.ceil((contohPanjang as DataPanjang).durasi * FPS)}
      defaultProps={contohPanjang as DataPanjang}
      calculateMetadata={({ props }) => ({ durationInFrames: props.frame ?? Math.ceil(props.durasi * FPS) })}
    />
    <Composition
      id="SunnahClay"
      component={VideoClay}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={Math.ceil((contohClay as DataClay).durasi * FPS)}
      defaultProps={contohClay as DataClay}
      calculateMetadata={({ props }) => ({ durationInFrames: props.frame ?? Math.ceil(props.durasi * FPS) })}
    />
    <Composition
      id="SunnahMotion"
      component={SunnahMotion}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={Math.ceil((data as DataKaya).durasi * FPS)}
      defaultProps={data as DataKaya}
      calculateMetadata={({ props }) => ({ durationInFrames: props.frame ?? Math.ceil(props.durasi * FPS) })}
    />
    {([["LemoEmas", LemoEmas], ["LemoPiktogram", LemoPiktogram], ["LemoLentera", LemoLentera], ["LemoPixel", LemoPixel], ["LemoSketsa", LemoSketsa], ["LemoGlossy", LemoGlossy]] as const).map(([id, K]) => (
      <Composition
        key={id}
        id={id}
        component={K}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={Math.ceil((data as DataLemo).durasi * FPS)}
        defaultProps={data as DataLemo}
        calculateMetadata={({ props }) => ({ durationInFrames: props.frame ?? Math.ceil(props.durasi * FPS) })}
      />
    ))}
    <Composition id="Galeri" component={Galeri} width={1080} height={1920} fps={FPS} durationInFrames={300} />
    <Composition id="GaleriKaya" component={GaleriKaya} width={1080} height={1920} fps={FPS} durationInFrames={180} />
  </>
);
