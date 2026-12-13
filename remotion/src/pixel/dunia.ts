// Dunia HD-2D: diorama blok 3D bertekstur pixel-art + sprite tegak (pohon, lentera, tokoh), cahaya titik hangat
// yang berpendar (bloom di LemoPixel), partikel kunang-kunang/debu, dan sinar cahaya.
import * as THREE from 'three';
import {
  PX, gradasiSinar, langit, lembarTokoh, Pakaian, PoseTokoh, spriteBintang, spriteBulan, spriteBurung, spriteHati, spriteKunang,
  spriteLentera, spritePohon, spritePohonKurma, spriteSemak, tingkat, ubinBata, ubinBatu, ubinKarpet, ubinKayu, ubinKubah, ubinPlester, ubinRumput,
} from './seni';
import { lafazPixel } from '../lemo/lafaz3d';
import type { JenisLafaz } from '../lemo/lafaz';

export type Gerak = (t: number, u: number) => void;
export type Dunia = { scene: THREE.Scene; tema: 'siang' | 'malam'; fokus: THREE.Vector3; jarak: number; gerak: Gerak[] };
const PIX = 2; // ubin per satuan dunia

// ---------- pembangun ----------
const cacheLambert = new Map<THREE.Texture, THREE.Material>();
function bahanTex(t: THREE.Texture) { if (!cacheLambert.has(t)) cacheLambert.set(t, new THREE.MeshLambertMaterial({ map: t })); return cacheLambert.get(t)!; }
/** Balok bertekstur; UV tiap sisi diskalakan dengan ukurannya supaya piksel ubin tetap sama besar. */
function blok(t: THREE.Texture | THREE.Material, w: number, h: number, d: number, x: number, y0: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const ukuran: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * ukuran[f][0] * PIX / 2, uv.getY(k) * ukuran[f][1] * PIX / 2); }
  const m = new THREE.Mesh(g, t instanceof THREE.Texture ? bahanTex(t) : t); m.position.set(x, y0 + h / 2, z); m.castShadow = true; m.receiveShadow = true; return m;
}
function nyala(warna: string) { return new THREE.MeshBasicMaterial({ color: warna }); }
/** Sprite tegak (bidang menghadap kamera), alas di y0. */
function sprite(t: THREE.Texture, tinggi: number, x: number, y0: number, z: number, opsi: { nyala?: boolean; lebarRasio?: number; bayang?: boolean } = {}) {
  const img = t.image as HTMLCanvasElement, rasio = opsi.lebarRasio ?? (img.width * (t.repeat.x || 1)) / img.height;
  const m = opsi.nyala ? new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .38 });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(tinggi * rasio, tinggi), m); o.position.set(x, y0 + tinggi / 2, z);
  const gr = new THREE.Group(); gr.add(o);
  if (opsi.bayang !== false && !opsi.nyala) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(tinggi * rasio * .42, 12), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .28, depthWrite: false }));
    b.rotation.x = -Math.PI / 2; b.scale.y = .45; b.position.set(x, .012, z); gr.add(b);
  }
  return { gr, o };
}
function langitLatar(atas: string, bawah: string) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.MeshBasicMaterial({ map: langit(atas, bawah), fog: false, depthWrite: false }));
  m.position.set(0, 14, -32); return m;
}
function kunang(n: number, area: [number, number, number, number, number, number], warna = 'kunang', seed = 1): { obj: THREE.Group; gerak: Gerak } {
  const gr = new THREE.Group(), t = warna === 'kunang' ? spriteKunang() : spriteKunang(), ms: THREE.Mesh[] = [];
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.07, .07), mat); gr.add(m); ms.push(m); }
  const [x0, x1, y0, y1, z0, z1] = area;
  return {
    obj: gr, gerak: (tt) => ms.forEach((m, i) => {
      const a = i * 12.9898 + seed, fx = (Math.sin(a) * .5 + .5), fz = (Math.sin(a * 1.7) * .5 + .5), fy = (Math.sin(a * 2.3) * .5 + .5);
      m.position.set(x0 + (x1 - x0) * fx + Math.sin(tt * .6 + i) * .3, y0 + (y1 - y0) * fy + Math.sin(tt * .9 + i * 2) * .25, z0 + (z1 - z0) * fz);
      m.scale.setScalar(.6 + .6 * (.5 + .5 * Math.sin(tt * 2.2 + i * 1.3)));
    }),
  };
}
function sinar(x: number, y: number, z: number, tinggi: number, lebar: number, miring: number, opas = .22) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), new THREE.MeshBasicMaterial({ map: gradasiSinar(), transparent: true, opacity: opas, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.z = miring; return m;
}
function bintangLangit(titik: [number, number, number][]): { obj: THREE.Group; gerak: Gerak } {
  const gr = new THREE.Group(), t = spriteBintang(), ms = titik.map(([x, y, z]) => { const s = sprite(t, .28, x, y, z, { nyala: true }); gr.add(s.gr); return s.o; });
  return { obj: gr, gerak: (tt) => ms.forEach((m, i) => m.scale.setScalar(.6 + .5 * (.5 + .5 * Math.sin(tt * (1.4 + i * .2) + i * 2)))) };
}
function lampuTitik(warna: string, kuat: number, x: number, y: number, z: number, jarak = 7) { const l = new THREE.PointLight(warna, kuat, jarak, 1.6); l.position.set(x, y, z); return l; }
/** Tokoh sprite beranimasi (bingkai berganti), menghadap kamera atau membelakangi. */
function tokoh(pakaian: Pakaian, pose: PoseTokoh, arah: 'depan' | 'belakang', x: number, z: number, tinggi = 1.9): { obj: THREE.Group; gerak: Gerak } {
  const { tex, N } = lembarTokoh(pakaian, pose, arah), s = sprite(tex, tinggi, x, 0, z, { lebarRasio: 20 / 38 });
  const cepat = pose === 'berjalan' ? 6 : 1.4;
  return { obj: s.gr, gerak: (t) => { tex.offset.x = (Math.floor(t * cepat) % N) / N; } };
}

type Kerja = { scene: THREE.Scene; gerak: Gerak[]; pasang: (b: { obj: THREE.Object3D; gerak: Gerak }) => void; add: (...o: THREE.Object3D[]) => void };
function mulai(malam: boolean, langitAtas: string, langitBawah: string): Kerja {
  const scene = new THREE.Scene(), gerak: Gerak[] = [];
  scene.background = new THREE.Color(langitBawah);
  scene.fog = new THREE.Fog(langitBawah, malam ? 16 : 22, malam ? 40 : 60);
  scene.add(langitLatar(langitAtas, langitBawah));
  scene.add(new THREE.AmbientLight(malam ? '#8FA6B8' : '#FFF4E4', malam ? .55 : 1.1));
  const arah = new THREE.DirectionalLight(malam ? '#C9D6E8' : '#FFE2C0', malam ? .5 : 1.6); arah.position.set(-6, 10, 6); arah.castShadow = true;
  arah.shadow.mapSize.set(1024, 1024); const c = arah.shadow.camera; c.left = -10; c.right = 10; c.top = 10; c.bottom = -10;
  scene.add(arah);
  return { scene, gerak, pasang: (b) => { scene.add(b.obj); gerak.push(b.gerak); }, add: (...o) => o.forEach((x) => scene.add(x)) };
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function rumah(k: Kerja, x: number, z: number, w: number, h: number, dinding: THREE.Texture, malam: boolean) {
  k.add(blok(dinding, w, h, 1.6, x, 0, z));
  k.add(blok(ubinKayu(PX.terakotaTua), w + .2, .18, 1.8, x, h, z));
  for (const dx of [-w * .25, w * .25]) {
    const j = new THREE.Mesh(new THREE.BoxGeometry(.32, .45, .04), nyala(malam ? '#FFD9A8' : tingkat(PX.tinta, .1))); j.position.set(x + dx, h * .55, z + .81); k.add(j);
  }
  if (malam) k.add(lampuTitik('#FFB878', 1.4, x, h * .55, z + 1.3, 4));
}
function masjid(k: Kerja, x: number, z: number, s: number, malam: boolean) {
  const pl = ubinPlester(PX.gading2), kb = ubinKubah(PX.sage);
  k.add(blok(pl, 3 * s, 1.8 * s, 2 * s, x, 0, z));
  const kubah = new THREE.Mesh(new THREE.SphereGeometry(1.05 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), bahanTex(kb)); kubah.position.set(x, 1.8 * s, z); kubah.castShadow = true; k.add(kubah);
  k.add(blok(pl, .3 * s, 3.6 * s, .3 * s, x + 1.8 * s, 0, z + .3));
  const kr = new THREE.Mesh(new THREE.ConeGeometry(.26 * s, .6 * s, 4), bahanTex(kb)); kr.position.set(x + 1.8 * s, 3.9 * s, z + .3); kr.rotation.y = Math.PI / 4; k.add(kr);
  const pintu = new THREE.Mesh(new THREE.BoxGeometry(.6 * s, 1 * s, .04), nyala(malam ? '#FFC98E' : tingkat(PX.terakota, .1))); pintu.position.set(x, .5 * s, z + 1.01 * s); k.add(pintu);
  if (malam) k.add(lampuTitik('#FFB070', 2, x, .8, z + 1.8, 5));
}
function tanah(k: Kerja, t: THREE.Texture) { const g = blok(t, 40, .4, 30, 0, -.4, -8); g.castShadow = false; k.add(g); }

// ---------- adegan ----------
const ADEGAN: Record<string, () => Dunia | (Kerja & { fokus: THREE.Vector3; jarak: number; tema: 'siang' | 'malam' })> = {
  kota_malam() {
    const k = mulai(true, PX.malam, '#3A4A40');
    tanah(k, ubinBatu(tingkat(PX.redup, .15)));
    k.add(sprite(spriteBulan(), 1.6, 3.2, 7.5, -14, { nyala: true }).gr);
    k.pasang(bintangLangit([[-4, 9, -16], [-1, 11, -17], [5, 10.5, -18], [-6, 7.5, -15], [1.5, 8.5, -15], [6.5, 8, -16]]));
    const bt = ubinBata(PX.gading2), pl = ubinPlester(tingkat(PX.persik, -.1));
    rumah(k, -3.4, -4, 2.2, 2.6, bt, true); rumah(k, 3.6, -4.4, 2.4, 3, pl, true); rumah(k, -1.4, -6.5, 1.8, 2, pl, true);
    masjid(k, .6, -3.2, 1, true);
    k.add(blok(ubinKayu(PX.redup), .1, 2.2, .1, -1.6, 0, -.4));
    const ln = sprite(spriteLentera(), .7, -1.6, 2.2, -.4, { nyala: true }); k.add(ln.gr); k.add(lampuTitik('#FFB070', 2.4, -1.6, 2.5, .2, 6));
    k.add(sprite(spritePohon(3), 2.4, 2.8, 0, -1.2).gr); k.add(sprite(spriteSemak(1), .6, -2.6, 0, .4).gr);
    k.pasang(kunang(18, [-4, 4, .4, 3, -3, 1.5]));
    return { ...k, fokus: V(0, 1.7, -2.4), jarak: 10, tema: 'malam' };
  },
  lentera() {
    const k = mulai(true, PX.malam, '#34443A');
    tanah(k, ubinRumput(tingkat(PX.sageTua, -.25)));
    k.add(sprite(spriteBulan(), 1.2, 2.6, 6.2, -12, { nyala: true }).gr);
    k.pasang(bintangLangit([[-3, 7.5, -13], [3.8, 8.5, -14], [-1, 9, -15], [5, 6.6, -13]]));
    k.add(blok(ubinKayu(PX.redup), .14, 4.2, .14, -1.2, 0, 0)); k.add(blok(ubinKayu(PX.redup), 1.3, .12, .12, -.6, 4.1, 0));
    k.add(blok(ubinKayu(PX.sageTua), .03, .7, .03, 0, 3.4, 0));
    const ln = sprite(spriteLentera(), 1.6, 0, 1.8, 0, { nyala: true }); k.add(ln.gr);
    k.add(lampuTitik('#FFB070', 3.2, 0, 2.6, .8, 8));
    k.gerak.push((t) => { ln.o.rotation.z = Math.sin(t * .9) * .05; });
    for (const [x, z, s] of [[-3.2, -3, 2.6], [3.4, -3.5, 2.9], [-4.6, -6, 3.2]] as const) k.add(sprite(spritePohon(Math.round(x * 3 + 9)), s, x, 0, z).gr);
    k.add(sprite(spriteSemak(3), .7, -1.8, 0, .6).gr); k.add(sprite(spriteSemak(4), .6, 1.6, 0, .4).gr);
    k.pasang(kunang(26, [-3, 3, .3, 4, -2, 1.6], 'kunang', 3));
    return { ...k, fokus: V(0, 2.3, 0), jarak: 8, tema: 'malam' };
  },
  hati() {
    const k = mulai(false, '#EFE8DA', '#F6F1E7');
    tanah(k, ubinRumput(PX.sage));
    k.add(blok(ubinBatu(PX.gading2, 7), 2.4, .5, 2.4, 0, 0, 0)); k.add(blok(ubinBatu(PX.gading2, 8), 1.8, .4, 1.8, 0, .5, 0));
    const h = sprite(spriteHati(), 2.4, 0, 1.25, .2, { nyala: true }); k.add(h.gr);
    k.gerak.push((t) => { const d = Math.max(0, Math.sin(t * 2.6)) ** 6 * .06; h.o.scale.setScalar(1 + d); h.o.position.y = 1.25 + 1.2 + Math.sin(t * 1.2) * .08; });
    k.add(sinar(-.6, 5, -.5, 7, 1.2, .25), sinar(.7, 5, -.6, 7, .9, -.2), sinar(0, 5.4, -.8, 7, .7, .05));
    for (const [x, z, s] of [[-3, -2.6, 2.6], [3.2, -2.2, 2.4], [-1.6, -5, 2.8], [2, -6, 3]] as const) k.add(sprite(spritePohon(Math.round(x * 5 + 11)), s, x, 0, z).gr);
    k.add(sprite(spriteSemak(5), .7, -2, 0, 1).gr); k.add(sprite(spriteSemak(6), .7, 2.2, 0, .8).gr);
    k.pasang(kunang(16, [-2.5, 2.5, 1, 4.5, -1, 1.5], 'kunang', 7));
    return { ...k, fokus: V(0, 2.2, 0), jarak: 8.5, tema: 'siang' };
  },
  doa_malam() {
    const k = mulai(true, PX.malam, '#2A322C');
    tanah(k, ubinKayu(tingkat(PX.redup, -.1)));
    k.add(blok(ubinKarpet(), 2.2, .04, 3.4, 0, 0, .2));
    const pl = ubinPlester(tingkat(PX.gading2, -.15));
    k.add(blok(pl, 12, 6, .5, 0, 0, -2.4));
    k.add(blok(ubinPlester(PX.sageTua), 2, 3, .2, 0, 0, -2.1));
    k.add(blok(ubinBata(tingkat(PX.gading2, -.05)), .45, 3.4, .5, -1.2, 0, -2), blok(ubinBata(tingkat(PX.gading2, -.05)), .45, 3.4, .5, 1.2, 0, -2), blok(ubinBata(tingkat(PX.gading2, -.05)), 2.9, .5, .5, 0, 3.2, -2));
    const jendela = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.2, .05), nyala('#3A4A40')); jendela.position.set(-3.4, 3, -2.12); k.add(jendela);
    k.add(sprite(spriteBulan(), .5, -3.3, 3.1, -2.08, { nyala: true }).gr);
    k.add(sinar(-2.6, 2.2, -1.2, 4, .9, .55, .16));
    k.add(blok(ubinKayu(PX.sageTua), .03, 1.4, .03, 0, 3.3, -1));
    const ln = sprite(spriteLentera(), .8, 0, 2.5, -1, { nyala: true }); k.add(ln.gr); k.add(lampuTitik('#FFB070', 3, 0, 2.6, -.2, 7));
    k.gerak.push((t) => { ln.o.rotation.z = Math.sin(t * .8) * .04; });
    k.pasang(tokoh('jubah', 'berdoa', 'belakang', 0, .4));
    k.pasang(kunang(14, [-2, 2, .5, 3, -1.5, 1.5], 'debu', 9));
    return { ...k, fokus: V(0, 1.6, -.4), jarak: 7.5, tema: 'malam' };
  },
  waktu_subuh() {
    const k = mulai(false, '#F3DFD3', '#F6F1E7');
    tanah(k, ubinRumput(PX.sage, 9));
    const mh = new THREE.Mesh(new THREE.CircleGeometry(2.6, 14), nyala('#FFD9BE')); mh.position.set(0, 1, -20); k.add(mh);
    k.gerak.push((t, u) => { mh.position.y = .4 + u * 1.2; });
    k.add(sinar(-1.5, 3, -10, 9, 1.4, .4, .07), sinar(1.8, 3, -10, 9, 1.1, -.35, .07));
    masjid(k, .4, -6, 1.2, false);
    for (const [x, z, s] of [[-3.4, -3, 2.8], [3.6, -2.2, 2.4]] as const) k.add(sprite(spritePohon(Math.round(x * 4 + 13)), s, x, 0, z).gr);
    k.add(sprite(spritePohonKurma(2), 3.4, -2.2, 0, -4.6).gr);
    k.add(sprite(spriteSemak(7), .7, 1.6, 0, .6).gr);
    k.pasang(tokoh('jubah2', 'berdiri', 'depan', -.9, .6));
    const b0 = spriteBurung(0), b1 = spriteBurung(1);
    for (let i = 0; i < 3; i++) {
      const s = sprite(b0, .25, 0, 0, -5, { nyala: true }); k.add(s.gr);
      k.gerak.push((t) => { const a = t * .3 + i * 2; s.gr.position.set(Math.cos(a) * 3, 4 + Math.sin(t * 1.3 + i) * .2, Math.sin(a) * 1.2); (s.o.material as THREE.MeshBasicMaterial).map = Math.floor(t * 6 + i) % 2 ? b1 : b0; });
    }
    k.pasang(kunang(14, [-3, 3, .5, 4, -2, 1.5], 'debu', 11));
    return { ...k, fokus: V(0, 1.7, -1.5), jarak: 10, tema: 'siang' };
  },
  lafaz_allah: () => lafazAdegan('allah'),
  lafaz_muhammad: () => lafazAdegan('muhammad'),
};
/** Lafaz Allah / Muhammad ﷺ sebagai balok pixel-art bercahaya di atas tugu batu, malam berbintang. */
function lafazAdegan(j: JenisLafaz): Kerja & { fokus: THREE.Vector3; jarak: number; tema: 'siang' | 'malam' } {
  const k = mulai(true, PX.malam, '#34443A');
  tanah(k, ubinBatu(tingkat(PX.redup, .1), 21));
  k.add(blok(ubinBatu(PX.gading2, 22), 3.6, .45, 1.8, 0, 0, 0), blok(ubinBata(PX.gading2, 23), 3, .4, 1.4, 0, .45, 0));
  const lf = lafazPixel(j, 3.6, '#FFF1DC', PX.terakotaTua, .3); lf.position.set(0, 2.4, .1); k.add(lf);
  k.add(lampuTitik('#FFC98E', 3.4, 0, 2.2, 1.4, 7), sinar(-.9, 4.6, -1.2, 7, 1.1, .3, .14), sinar(.9, 4.6, -1.2, 7, .9, -.25, .14));
  k.pasang(bintangLangit([[-4, 8, -14], [-1, 9.5, -15], [3, 8.5, -14], [5.5, 7, -13], [1, 7, -12], [-5, 6.2, -12]]));
  for (const [x, z, s] of [[-3.4, -3, 2.6], [3.5, -3.4, 2.8]] as const) k.add(sprite(spritePohon(Math.round(x * 5 + 31), tingkat(PX.sage, -.2)), s, x, 0, z).gr);
  k.pasang(kunang(22, [-3, 3, .5, 4, -1.5, 1.5], 'kunang', 29));
  k.gerak.push((t) => { lf.position.y = 2.4 + Math.sin(t * .9) * .06; });
  return { ...k, fokus: V(0, 2.3, 0), jarak: 8.5, tema: 'malam' };
}
function latar(tema: 'siang' | 'malam'): Kerja & { fokus: THREE.Vector3; jarak: number; tema: 'siang' | 'malam' } {
  const m = tema === 'malam', k = mulai(m, m ? PX.malam : '#EFE8DA', m ? '#34443A' : '#F6F1E7');
  tanah(k, ubinRumput(m ? tingkat(PX.sageTua, -.25) : PX.sage, 13));
  const rp = ubinRumput(m ? tingkat(PX.sageTua, -.15) : PX.sageTua, 14);
  k.add(blok(rp, 4, .8, 3, -3.4, 0, -4), blok(rp, 3, 1.4, 3, 3.6, 0, -5), blok(rp, 2, .6, 2, -3.8, .8, -4.4));
  for (const [x, z, s] of [[-2.6, -2, 2.4], [2.8, -2.6, 2.8], [0, -7, 3.2]] as const) k.add(sprite(spritePohon(Math.round(x * 3 + 21), m ? tingkat(PX.sage, -.2) : PX.sage), s, x, 0, z).gr);
  if (m) { k.pasang(bintangLangit([[-4, 8, -14], [-1, 9.5, -15], [3, 8.5, -14], [5.5, 7, -13], [1, 7, -12]])); k.add(sprite(spriteBulan(), 1.2, 3.4, 6.5, -12, { nyala: true }).gr); }
  k.pasang(kunang(20, [-3, 3, .5, 4, -2, 1.5], 'kunang', 17));
  return { ...k, fokus: V(0, 1.8, -1.5), jarak: 9, tema };
}

export function buatDunia(ilustrasi: string | undefined, temaLatar: 'siang' | 'malam' = 'siang'): Dunia {
  const f = ilustrasi ? ADEGAN[ilustrasi] : undefined, a: any = f ? f() : latar(temaLatar);
  return { scene: a.scene, tema: a.tema, fokus: a.fokus, jarak: a.jarak, gerak: a.gerak };
}
