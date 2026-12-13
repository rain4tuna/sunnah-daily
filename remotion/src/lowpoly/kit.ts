// Kit adegan 3D low-poly Sunnah Daily: properti, hewan, 21 adegan storyboard_ikon + latar umum, dan lampu.
// Pencahayaan per adegan: 1 DirectionalLight hangat + 1 AmbientLight lembut, tanpa HDRI.
// Tokoh manusia selalu tanpa wajah; Nabi ﷺ, sahabat dan malaikat tidak pernah digambar. Hewan juga tanpa wajah.
import * as THREE from 'three';
import { PALET, Pal, Tema, bahan, goyang, mesh, nyala } from './bahan';
import { Klip, klipDari, tokohHidup } from './tokoh';

export { PALET } from './bahan';
export type { Pal, Tema } from './bahan';

/** Fungsi animasi: t = detik sejak segmen mulai, u = kemajuan segmen 0..1. */
export type Gerak = (t: number, u: number) => void;
type Benda = { obj: THREE.Object3D; gerak: Gerak };
const TAU = Math.PI * 2;
const gel = (t: number, f: number, a: number, fase = 0) => Math.sin(t * f + fase) * a;

// ---------- lanskap ----------
export function tanah(p: Pal, seed = 3, warna?: string) {
  const g = new THREE.PlaneGeometry(60, 40, 18, 12); g.rotateX(-Math.PI / 2);
  goyang(g, .9, seed, [.6, .5, .6]);
  return mesh(g, bahan(warna || p.tanah), 0, 0, -8, false);
}
export function bukit(warna: string, x: number, z: number, r: number, tinggi: number, seed = 1) {
  const g = goyang(new THREE.IcosahedronGeometry(r, 1), r * .18, seed); g.scale(1.5, tinggi / r, 1);
  return mesh(g, bahan(warna), x, -r * .15, z, false);
}
export function batu(warna: string, x: number, y: number, z: number, r: number, seed = 1) {
  return mesh(goyang(new THREE.IcosahedronGeometry(r, 0), r * .35, seed), bahan(warna), x, y, z);
}
export function pohon(p: Pal, x: number, z: number, s = 1, seed = 1): Benda {
  const gr = new THREE.Group(); gr.position.set(x, 0, z);
  gr.add(mesh(new THREE.CylinderGeometry(.07 * s, .11 * s, .9 * s, 5), bahan(p.redup), 0, .45 * s, 0));
  const tajuk = new THREE.Group(); tajuk.position.y = .9 * s; gr.add(tajuk);
  tajuk.add(mesh(goyang(new THREE.IcosahedronGeometry(.55 * s, 0), .12 * s, seed), bahan(p.sage), 0, .25 * s, 0));
  tajuk.add(mesh(goyang(new THREE.IcosahedronGeometry(.38 * s, 0), .1 * s, seed + 4), bahan(p.sageTua), .3 * s, 0, .15 * s));
  return { obj: gr, gerak: (t) => { tajuk.rotation.z = gel(t, 1.1, .035, seed); tajuk.rotation.x = gel(t, .8, .025, seed * 2); } };
}
export function pohonKurma(p: Pal, x: number, z: number, s = 1, seed = 1): Benda {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.scale.setScalar(s);
  for (let i = 0; i < 5; i++) gr.add(mesh(new THREE.CylinderGeometry(.09 - i * .008, .11 - i * .008, .5, 5), bahan(p.redup), Math.sin(i * .5) * .08 * i, .25 + i * .48, 0));
  const daun = new THREE.Group(); daun.position.set(.3, 2.45, 0); gr.add(daun);
  for (let i = 0; i < 7; i++) {
    const d = new THREE.Group(); d.rotation.y = i / 7 * TAU; daun.add(d);
    const g = new THREE.ConeGeometry(.16, 1.3, 3); g.rotateZ(-Math.PI / 2); g.scale(1, 1, .35);
    const o = mesh(g, bahan(i % 2 ? p.sage : p.sageTua), .6, -.12, 0); o.rotation.z = -.45; d.add(o);
  }
  daun.add(mesh(new THREE.IcosahedronGeometry(.13, 0), bahan(p.terakotaTua), 0, -.12, .1));
  return { obj: gr, gerak: (t) => { daun.rotation.z = gel(t, .9, .05, seed); daun.rotation.y = gel(t, .5, .06, seed); } };
}
export function awan(p: Pal, x: number, y: number, z: number, s = 1, seed = 1, warna?: string): Benda {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.scale.setScalar(s);
  for (let i = 0; i < 4; i++) gr.add(mesh(goyang(new THREE.IcosahedronGeometry(.5 + (i % 2) * .25, 0), .12, seed + i), bahan(warna || p.latar2), (i - 1.5) * .55, (i % 2) * .2, 0, false));
  return { obj: gr, gerak: (t) => { gr.position.x = x + t * .08 * (seed % 2 ? 1 : -1); } };
}
export function bintang(p: Pal, x: number, y: number, z: number, s = .07) {
  return mesh(new THREE.OctahedronGeometry(s, 0), nyala(p.cahaya), x, y, z, false);
}
/** Taburan bintang yang berkelip pelan (skala naik-turun). */
export function langitBintang(p: Pal, titik: [number, number, number][], s = .09): Benda {
  const gr = new THREE.Group(), b = titik.map(([x, y, z]) => { const o = bintang(p, x, y, z, s); gr.add(o); return o; });
  return { obj: gr, gerak: (t) => b.forEach((o, i) => o.scale.setScalar(.75 + .35 * (.5 + .5 * Math.sin(t * (1.3 + i * .17) + i * 2.1)))) };
}
/** Bulan sabit: bola bercahaya yang sebagian ditutup bola sewarna langit. */
export function sabit(p: Pal, x: number, y: number, z: number, r: number) {
  const gr = new THREE.Group(); gr.position.set(x, y, z);
  gr.add(mesh(new THREE.IcosahedronGeometry(r, 1), nyala(p.cahaya), 0, 0, 0, false));
  gr.add(mesh(new THREE.IcosahedronGeometry(r * .92, 1), nyala(p.latar), r * .42, r * .22, r * .5, false));
  return gr;
}
export function matahari(warna: string, x: number, y: number, z: number, r: number, cincin?: string) {
  const gr = new THREE.Group(); gr.position.set(x, y, z);
  gr.add(mesh(new THREE.IcosahedronGeometry(r, 1), nyala(warna), 0, 0, 0, false));
  if (cincin) gr.add(mesh(new THREE.TorusGeometry(r * 1.3, .06, 3, 28), nyala(cincin), 0, 0, -.2, false));
  return gr;
}
const sayapBahan = new Map<string, THREE.Material>();
export function burung(warna: string, pusat: [number, number, number], jari: number, fase = 0, laju = .35): Benda {
  const gr = new THREE.Group();
  gr.add(mesh(new THREE.OctahedronGeometry(.08, 0), bahan(warna), 0, 0, 0, false));
  if (!sayapBahan.has(warna)) sayapBahan.set(warna, new THREE.MeshStandardMaterial({ color: warna, flatShading: true, roughness: 1, side: THREE.DoubleSide }));
  const sayap = (sisi: number) => {
    const s = new THREE.Group(); gr.add(s);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.06, 0, 0, .08, sisi * .32, 0, -.02], 3)); g.computeVertexNormals();
    s.add(new THREE.Mesh(g, sayapBahan.get(warna)!)); return s;
  };
  const kiri = sayap(1), kanan = sayap(-1);
  return {
    obj: gr, gerak: (t) => {
      const a = fase + t * laju; gr.position.set(pusat[0] + Math.cos(a) * jari, pusat[1] + gel(t, 1.3, .15, fase), pusat[2] + Math.sin(a) * jari * .4);
      gr.rotation.y = -a; const k = gel(t, 9, .7, fase); kiri.rotation.z = k; kanan.rotation.z = -k;
    },
  };
}

// ---------- bangunan ----------
export function kotak(warna: string, x: number, y0: number, z: number, w: number, h: number, d: number, glow = false) {
  return mesh(new THREE.BoxGeometry(w, h, d), glow ? nyala(warna) : bahan(warna), x, y0 + h / 2, z);
}
export function kubah(warna: string, x: number, y: number, z: number, r: number) {
  const gr = new THREE.Group(); gr.position.set(x, y, z);
  gr.add(mesh(new THREE.SphereGeometry(r, 8, 4, 0, TAU, 0, Math.PI / 2), bahan(warna)));
  gr.add(mesh(new THREE.ConeGeometry(r * .08, r * .45, 5), bahan(warna), 0, r + r * .2, 0));
  return gr;
}
export function menara(warna: string, atap: string, x: number, z: number, r: number, h: number) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z);
  gr.add(mesh(new THREE.CylinderGeometry(r * .85, r, h, 6), bahan(warna), 0, h / 2, 0));
  gr.add(mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.2, r * .5, 6), bahan(warna), 0, h * .78, 0));
  gr.add(mesh(new THREE.ConeGeometry(r * 1.05, r * 2.6, 6), bahan(atap), 0, h + r * 1.3, 0));
  return gr;
}
/** Bentuk lengkung (pintu/relung): persegi dengan setengah lingkaran di atas, sedikit segmen. */
export function lengkung(w: number, h: number, tebal: number, m: THREE.Material, x: number, y: number, z: number) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath();
  return mesh(new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: false, curveSegments: 3 }), m, x, y, z, false);
}
export function masjid(p: Pal, x: number, z: number, s = 1, dinding?: string, atap?: string) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.scale.setScalar(s);
  const w = dinding || p.bangunan, a = atap || p.sage;
  gr.add(kotak(w, 0, 0, 0, 3, 1.7, 1.8)); gr.add(kubah(a, 0, 1.7, 0, 1.05));
  gr.add(kubah(a, -1.05, 1.7, .3, .38)); gr.add(kubah(a, 1.05, 1.7, .3, .38));
  gr.add(menara(w, a, -1.9, .2, .17, 3.4)); gr.add(menara(w, a, 1.9, .2, .17, 3.4));
  gr.add(lengkung(.6, 1.05, .04, nyala(p.terakota), 0, 0, .91));
  for (const xx of [-1, -.55, .55, 1]) gr.add(lengkung(.24, .5, .03, nyala(p.terakota), xx, .55, .91));
  return gr;
}
export function rumah(p: Pal, x: number, z: number, w: number, h: number, warna?: string) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z);
  gr.add(kotak(warna || p.bangunan, 0, 0, 0, w, h, 1.3));
  gr.add(kotak(p.latar2, 0, h, 0, w + .1, .08, 1.4));
  gr.add(kotak(p.terakota, -w * .22, h * .45, .66, .22, .32, .02, true)); gr.add(kotak(p.terakota, w * .22, h * .45, .66, .22, .32, .02, true));
  return gr;
}
export function tenda(p: Pal, x: number, z: number, s = 1) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.scale.setScalar(s);
  const g = new THREE.ConeGeometry(1.2, 1.4, 4); g.rotateY(Math.PI / 4);
  gr.add(mesh(g, bahan(p.persik), 0, .7, 0)); gr.add(kotak(p.terakotaTua, 0, 0, .62, .4, .55, .02, true));
  return gr;
}

// ---------- benda ----------
export function lentera(p: Pal, x: number, y: number, z: number, s = 1): Benda {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.scale.setScalar(s);
  const logam = bahan(p.sageTua);
  gr.add(mesh(new THREE.CylinderGeometry(.42, .36, .9, 6), nyala(p.cahaya), 0, 0, 0, false));
  const api = mesh(new THREE.ConeGeometry(.13, .34, 5), nyala(p.terakota), 0, -.05, .3, false); gr.add(api);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; gr.add(mesh(new THREE.BoxGeometry(.05, .95, .05), logam, Math.sin(a) * .4, 0, Math.cos(a) * .4)); }
  gr.add(mesh(new THREE.ConeGeometry(.55, .5, 6), logam, 0, .7, 0));
  gr.add(mesh(new THREE.CylinderGeometry(.48, .4, .14, 6), logam, 0, -.52, 0));
  gr.add(mesh(new THREE.TorusGeometry(.14, .035, 4, 6), logam, 0, 1.05, 0));
  return { obj: gr, gerak: (t) => { api.scale.set(1 + gel(t, 13, .08), 1 + gel(t, 9, .15, 1) + gel(t, 23, .05), 1); gr.rotation.z = gel(t, .9, .025); } };
}
export function hati(warna: string, x: number, y: number, z: number, s = 1): Benda {
  const h = new THREE.Shape();
  h.moveTo(0, -1); h.bezierCurveTo(-1.7, .1, -1.1, 1.3, -.55, 1.25); h.bezierCurveTo(-.2, 1.22, 0, 1, 0, .7);
  h.bezierCurveTo(0, 1, .2, 1.22, .55, 1.25); h.bezierCurveTo(1.1, 1.3, 1.7, .1, 0, -1);
  const g = new THREE.ExtrudeGeometry(h, { depth: .5, bevelEnabled: true, bevelThickness: .22, bevelSize: .16, bevelSegments: 1, curveSegments: 4 });
  g.center();
  const o = mesh(g, bahan(warna), x, y, z);
  const gerak: Gerak = (t) => { const d = Math.max(0, Math.sin(t * 2.6)) ** 6 * .06; o.scale.setScalar(s * (1 + d)); o.rotation.y = gel(t, .5, .25); };
  gerak(0, 0);
  return { obj: o, gerak };
}
export function mushaf(p: Pal, x: number, y: number, z: number, s = 1) {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.scale.setScalar(s);
  for (const sisi of [-1, 1]) {
    const hal = new THREE.Group(); hal.rotation.z = sisi * .22; gr.add(hal);
    hal.add(kotak(p.sageTua, sisi * .42, -.03, 0, .86, .04, 1.15));
    hal.add(kotak(p.latar, sisi * .4, .01, 0, .78, .05, 1.05));
    for (let i = 0; i < 4; i++) hal.add(kotak(p.redup, sisi * .4, .045, -.33 + i * .2, .55, .005, .025));
  }
  return gr;
}
export function rehal(p: Pal, x: number, z: number, s = 1) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.scale.setScalar(s);
  for (const sisi of [-1, 1]) { const k = kotak(p.terakotaTua, 0, 0, 0, 1, .06, .9); k.position.set(0, .3, 0); k.rotation.x = sisi * .7; gr.add(k); }
  gr.add(mushaf(p, 0, .62, 0, .8)); return gr;
}
export function sajadah(p: Pal, x: number, z: number, putar = 0) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = putar;
  gr.add(kotak(p.terakota, 0, 0, 0, 1.1, .03, 2)); gr.add(kotak(p.persik, 0, .03, -.7, .9, .01, .35));
  const l = lengkung(.5, .5, .01, bahan(p.terakotaTua), 0, .045, -.3); l.rotation.x = -Math.PI / 2; gr.add(l);
  return gr;
}
export function kendi(p: Pal, x: number, y: number, z: number, s = 1) {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.scale.setScalar(s);
  gr.add(mesh(new THREE.SphereGeometry(.35, 7, 5), bahan(p.terakota), 0, .35, 0));
  gr.add(mesh(new THREE.CylinderGeometry(.1, .14, .3, 6), bahan(p.terakota), 0, .78, 0));
  const c = mesh(new THREE.ConeGeometry(.06, .4, 5), bahan(p.terakotaTua), .36, .55, 0); c.rotation.z = -1.1; gr.add(c);
  return gr;
}
export function piring(p: Pal, x: number, y: number, z: number, r = .5) { return mesh(new THREE.CylinderGeometry(r, r * .75, .06, 8), bahan(p.latar2), x, y + .03, z); }
export function kurma(p: Pal, x: number, y: number, z: number) {
  const g = new THREE.IcosahedronGeometry(.07, 0); g.scale(1, .75, 1.6);
  return mesh(g, bahan(p.terakotaTua), x, y + .05, z);
}
export function gelas(p: Pal, x: number, y: number, z: number) {
  const gr = new THREE.Group(); gr.position.set(x, y, z);
  gr.add(mesh(new THREE.CylinderGeometry(.13, .1, .32, 6), bahan(p.sageMuda), 0, .16, 0));
  gr.add(mesh(new THREE.CylinderGeometry(.115, .115, .02, 6), nyala(p.sage), 0, .27, 0, false));
  return gr;
}
export function rakBuku(p: Pal, x: number, z: number) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z);
  gr.add(kotak(p.redup, 0, 0, 0, 3.2, 2.6, .5));
  const warna = [p.sage, p.terakota, p.sageTua, p.persik, p.terakotaTua, p.latar2];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) {
    const h = .45 + ((i * 7 + r * 3) % 4) * .05;
    gr.add(kotak(warna[(i + r) % warna.length], -1.35 + i * .26, .15 + r * .82, .2, .2, h, .32));
  }
  return gr;
}
export function bantal(p: Pal, x: number, z: number, warna?: string) {
  const g = goyang(new THREE.IcosahedronGeometry(.4, 1), .06, Math.round(x * 10)); g.scale(1.3, .45, .8);
  return mesh(g, bahan(warna || p.terakota), x, .18, z);
}
export function koin(p: Pal, x: number, y: number, z: number) { const o = mesh(new THREE.CylinderGeometry(.11, .11, .03, 7), nyala(p.terakota), x, y, z); o.rotation.x = Math.PI / 2; return o; }

/** Unta low-poly tanpa wajah; kaki berayun saat berjalan. Menghadap +x. */
export function unta(p: Pal, x: number, z: number, s = 1, fase = 0, warna?: string): Benda {
  const gr = new THREE.Group(), m = bahan(warna || p.terakota); gr.position.set(x, 0, z); gr.scale.setScalar(s); gr.rotation.y = Math.PI / 2;
  const badan = new THREE.Group(); badan.position.y = 1.5; gr.add(badan);
  const gb = goyang(new THREE.IcosahedronGeometry(.55, 1), .08, 3); gb.scale(1, .75, 1.6); badan.add(mesh(gb, m));
  badan.add(mesh(goyang(new THREE.IcosahedronGeometry(.35, 0), .06, 5), m, 0, .42, -.1));
  const leher = new THREE.Group(); leher.position.set(0, .2, .75); badan.add(leher);
  const l = mesh(new THREE.CylinderGeometry(.12, .17, .9, 5), m, 0, .35, .2); l.rotation.x = .55; leher.add(l);
  leher.add(mesh(new THREE.BoxGeometry(.2, .2, .42), m, 0, .78, .52));
  const kaki: THREE.Group[] = [];
  for (const [kx, kz] of [[.25, .55], [-.25, .55], [.25, -.6], [-.25, -.6]]) {
    const k = new THREE.Group(); k.position.set(kx, -.2, kz); badan.add(k);
    k.add(mesh(new THREE.CylinderGeometry(.08, .06, 1.3, 5), m, 0, -.65, 0)); kaki.push(k);
  }
  return {
    obj: gr, gerak: (t) => {
      const f = (t + fase) * TAU / 1.6;
      kaki.forEach((k, i) => { k.rotation.x = Math.sin(f + (i === 0 || i === 3 ? 0 : Math.PI)) * .32; });
      badan.position.y = 1.5 + Math.abs(Math.cos(f)) * .04; leher.rotation.x = gel(f, 1, .1);
    },
  };
}

// ---------- adegan ----------
export type Tempat = { x: number; z: number; putar: number; ke?: [number, number] };
export type Adegan = { grup: THREE.Group; tema: Tema; fokus: THREE.Vector3; jarak: number; gerak: Gerak[] };
type Kerja = { g: THREE.Group; gerak: Gerak[]; pasang: (o: Benda) => void };
type Isi = { k: Kerja; fokus: THREE.Vector3; jarak: number; tema?: Tema; tempatTokoh?: Tempat };

function dasar(p: Pal, seed: number, warnaTanah?: string): Kerja {
  const g = new THREE.Group(), gerak: Gerak[] = [];
  g.add(tanah(p, seed, warnaTanah));
  g.add(bukit(p.latar2, -9, -18, 5, 4, seed + 1)); g.add(bukit(p === PALET.malam ? '#2A322C' : '#E3ECE4', 6, -16, 6, 5, seed + 2));
  return { g, gerak, pasang: (o) => { g.add(o.obj); gerak.push(o.gerak); } };
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Gurun: palet guideline tidak punya kuning pasir, jadi pasir memakai persik. */
const PASIR = '#F3DFD3';

const ADEGAN: Record<string, (p: Pal) => Isi> = {
  kota_malam(p) {
    const k = dasar(p, 5), g = k.g;
    g.add(sabit(p, 2.6, 6.3, -12, .8));
    k.pasang(langitBintang(p, [[-2.6, 8.4, -14], [-.6, 9.6, -15], [3.8, 9, -16], [-3.8, 6.4, -13], [1, 6.8, -12], [-1.8, 5.6, -11]], .1));
    for (const [x, w, h, z] of [[-2.6, 1.4, 2.4, -3], [-1.1, 1.1, 1.8, -2.2], [1.4, 1.2, 2.1, -2.6], [2.9, 1.3, 2.8, -3.4]] as const) g.add(rumah(p, x, z, w, h));
    g.add(kotak(p.bangunan, .15, 0, -1.6, 2, 1.8, 1.6)); g.add(kubah(p.sage, .15, 1.8, -1.6, .85));
    g.add(lengkung(.5, .9, .05, nyala(p.terakota), .15, 0, -.78));
    g.add(menara(p.bangunan, p.sage, 1.55, -1.2, .16, 3.2));
    return { k, fokus: V(.2, 2.3, -2), jarak: 9.5 };
  },
  lentera(p) {
    const k = dasar(p, 7), g = k.g;
    k.pasang(lentera(p, 0, 2.4, 0, 1.25));
    g.add(mesh(new THREE.CylinderGeometry(.015, .015, 3, 4), bahan(p.sageTua), 0, 4.6, 0));
    k.pasang(langitBintang(p, [[-2, 5.2, -6], [2.4, 6.1, -7], [-3.2, 3.6, -8], [3, 3.2, -6]]));
    g.add(sabit(p, 2.3, 5.6, -10, .6));
    g.add(bukit(p.sageMuda, -3, -3, 1.6, 1.2, 9)); g.add(bukit(p.latar2, 3.2, -4, 2, 1.4, 10));
    return { k, fokus: V(0, 3.0, 0), jarak: 7.5 };
  },
  hati(p) {
    const k = dasar(p, 9), g = k.g;
    k.pasang(hati(p.terakota, 0, 2.6, 0, 1.15));
    g.add(mesh(new THREE.TorusGeometry(2.1, .05, 3, 24), nyala(p.cahaya), 0, 2.6, -.6, false));
    const tt: [number, number, number][] = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; tt.push([Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0]); }
    const orbit = langitBintang(p, tt, .08); orbit.obj.position.set(0, 2.6, -1.2);
    k.pasang({ obj: orbit.obj, gerak: (t, u) => { orbit.gerak(t, u); orbit.obj.rotation.z = t * .06; } });
    g.add(mesh(new THREE.CylinderGeometry(1.2, 1.4, .25, 7), bahan(p.sageMuda), 0, .12, 0));
    return { k, fokus: V(0, 2.4, 0), jarak: 8 };
  },
  doa_malam(p) {
    const k = dasar(p, 11), g = k.g;
    g.add(kotak(p.latar2, 0, 0, -2.2, 14, 9, .4));
    g.add(lengkung(2.6, 4, .1, bahan(p.sageMuda), 0, 0, -1.95));
    k.pasang(lentera(p, 0, 3.0, -1.6, .5));
    g.add(mesh(new THREE.CylinderGeometry(.01, .01, 1.5, 4), bahan(p.sageTua), 0, 4.0, -1.6));
    g.add(sajadah(p, 0, .1));
    return { k, fokus: V(0, 1.9, 0), jarak: 7.2, tempatTokoh: { x: 0, z: .45, putar: Math.PI } };
  },
  waktu_subuh(p) {
    const k = dasar(p, 13), g = k.g;
    const mh = matahari('#F3DFD3', 0, -.3, -14, 3.2, '#D98E73'); g.add(mh);
    k.gerak.push((t, u) => { mh.position.y = -.6 + u * .8; });
    k.pasang(langitBintang(p, [[-3, 7, -13], [3.4, 8, -14]]));
    g.add(kotak(p.sageTua, 0, 0, -4, 2.6, 1.6, 1.6)); g.add(kubah(p.sageTua, 0, 1.6, -4, 1));
    g.add(menara(p.sageTua, p.sageTua, 1.8, -3.6, .18, 3.4));
    for (const x of [-.8, -.3, .3, .8]) g.add(lengkung(.26, .55, .02, nyala(p.terakota), x, .2, -3.19));
    k.pasang(pohon(p, -2.6, -2.5, 1.1, 3)); k.pasang(pohon(p, 3, -1.5, .9, 7));
    k.pasang(burung(p.tinta, [0, 4.6, -6], 2.5, 0)); k.pasang(burung(p.tinta, [0, 5, -6], 2.2, 2.4));
    return { k, fokus: V(0, 1.9, -1.5), jarak: 9, tempatTokoh: { x: -1, z: 0, putar: -Math.PI * .15, ke: [.2, -1.2] } };
  },
  badai(p) {
    const k = dasar(p, 19), g = k.g;
    for (let i = 0; i < 5; i++) k.pasang(awan(p, -3 + i * 1.6, 5.6 + (i % 2) * .5, -5 - (i % 3), 1.5, i + 1, p.sageMuda));
    const tetes: THREE.Mesh[] = [];
    for (let i = 0; i < 60; i++) { const o = mesh(new THREE.BoxGeometry(.02, .35, .02), nyala(p.sage), ((i * 37) % 80) / 10 - 4, 0, -((i * 13) % 50) / 10, false); o.rotation.z = .2; g.add(o); tetes.push(o); }
    const s = new THREE.Shape(); [[0, 0], [-.5, -1.3], [-.1, -1.3], [-.6, -2.8], [.5, -1], [.05, -1], [.45, 0]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const kilat = mesh(new THREE.ShapeGeometry(s), nyala(p.cahaya), .6, 5.2, -4.5, false); g.add(kilat);
    k.gerak.push((t) => { tetes.forEach((o, i) => { o.position.y = 5 - ((t * 6 + i * .37) % 5); }); const m = t % 3.2; kilat.visible = m > 2.9 || (m > 2.6 && m < 2.68); });
    g.add(rumah(p, -1.2, -1.5, 1.6, 1.6)); g.add(rumah(p, 1.4, -2.4, 1.4, 2));
    k.pasang(pohon(p, 2.6, -.5, 1, 9));
    return { k, fokus: V(0, 2.4, -1), jarak: 9 };
  },
  quran(p) {
    const k = dasar(p, 23), g = k.g;
    const sinar = new THREE.Group(); sinar.position.set(0, 2.1, -1); g.add(sinar);
    for (let i = 0; i < 9; i++) { const c = mesh(new THREE.ConeGeometry(.12, 3.4, 3), nyala(p.persik), 0, 0, 0, false); c.rotation.z = (i - 4) * .3; c.translateY(2.2); sinar.add(c); }
    k.gerak.push((t) => { sinar.rotation.z = gel(t, .4, .08); sinar.scale.setScalar(1 + gel(t, 1.2, .04)); });
    g.add(rehal(p, 0, 0, 1.7));
    const tt: [number, number, number][] = []; for (let i = 0; i < 12; i++) tt.push([Math.cos(i * 2.4) * (1.2 + i * .12), 1.8 + (i % 5) * .5, -.5 - (i % 3) * .4]);
    const lb = langitBintang(p, tt, .06); k.pasang({ obj: lb.obj, gerak: (t, u) => { lb.gerak(t, u); lb.obj.position.y = (t * .12) % .5; } });
    return { k, fokus: V(0, 1.6, 0), jarak: 6.5 };
  },
  kafilah(p) {
    const k = dasar(p, 29, PASIR), g = k.g;
    g.add(matahari(p.terakota, 2.2, 4.6, -12, 1.1));
    for (const [x, z, r] of [[-4, -6, 3], [3, -7, 3.5], [0, -10, 4]] as const) g.add(bukit(p.persik, x, z, r, 1.4, x + 9));
    const deret = new THREE.Group(); g.add(deret); const ug: Benda[] = [];
    for (let i = 0; i < 3; i++) { const u = unta(p, -i * 2.3, -i * .4, .8 - i * .08, i * .5); deret.add(u.obj); ug.push(u); }
    k.gerak.push((t, u) => { ug.forEach((x) => x.gerak(t, u)); deret.position.x = t * .35 - .4; });
    k.pasang(pohonKurma(p, 3, -2, 1, 2));
    return { k, fokus: V(0, 1.6, -.5), jarak: 9 };
  },
  kabah(p) {
    const k = dasar(p, 31, p.latar2), g = k.g;
    g.add(mesh(new THREE.CylinderGeometry(4.2, 4.2, .05, 24), bahan(p.latar), 0, .02, -1, false));
    g.add(kotak('#2E2A24', 0, 0, -1, 1.7, 2, 1.5)); g.add(kotak(p.terakota, 0, 1.45, -1, 1.72, .16, 1.52));
    g.add(kotak(p.terakota, .35, .2, -.24, .32, .65, .02));
    const orang: ReturnType<typeof tokohHidup>[] = [];
    for (let i = 0; i < 12; i++) { const o = tokohHidup(p, 'berjalan', 0, 0, { s: .55, benih: i * .37, busana: i % 3 === 2 ? 'gamis2' : 'ihram' }); g.add(o.obj); orang.push(o); }
    // Tawaf berlawanan arah jarum jam dilihat dari atas.
    k.gerak.push((t, u) => orang.forEach((o, i) => {
      const a = i / 12 * TAU - t * .12, r = 2.1 + (i % 3) * .45;
      o.obj.position.set(Math.cos(a) * r, 0, -1 + Math.sin(a) * r); o.obj.rotation.y = a + Math.PI; o.gerak(t, u);
    }));
    return { k, fokus: V(0, 1.2, -1), jarak: 8.5 };
  },
  masjid(p) {
    const k = dasar(p, 37), g = k.g;
    g.add(masjid(p, 0, -2, 1));
    k.pasang(pohonKurma(p, -2.6, -.6, .9, 1)); k.pasang(pohonKurma(p, 2.8, -.8, 1, 4));
    k.pasang(awan(p, -2, 5.6, -8, 1, 1)); k.pasang(awan(p, 2.4, 6.2, -9, 1.2, 2));
    k.pasang(burung(p.tinta, [0, 4.8, -4], 2.8, 1));
    return { k, fokus: V(0, 1.9, -1.5), jarak: 9 };
  },
  gua(p) {
    const k = dasar(p, 41), g = k.g;
    const gunung = goyang(new THREE.IcosahedronGeometry(3.2, 1), .7, 5); gunung.scale(1.4, 1.1, 1);
    g.add(mesh(gunung, bahan(p.redup), 0, .6, -3.4));
    g.add(lengkung(1.1, 1.3, .1, nyala('#1A201C'), 0, 0, -.45));
    for (let i = 0; i < 6; i++) g.add(batu(p.sageTua, -2.6 + i * 1.05, .2, .2 + (i % 2) * .6, .3 + (i % 3) * .12, i));
    k.pasang(langitBintang(p, [[-2.6, 6, -9], [2.2, 6.8, -10], [3.4, 5.2, -8]]));
    return { k, fokus: V(0, 1.8, -1), jarak: 9 };
  },
  majelis(p) {
    const k = dasar(p, 43), g = k.g;
    g.add(kotak(p.latar2, 0, 0, -3, 14, 9, .4)); g.add(lengkung(4.4, 4.2, .1, bahan(p.sageMuda), 0, 0, -2.75));
    g.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, .03, 10), bahan(p.terakota), 0, .015, -.6, false));
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (1.1 + i / 5 * .8), x = Math.cos(a) * 2.1, z = -.6 - Math.sin(a) * 1.3;
      k.pasang(tokohHidup(p, 'membaca', x, z, { s: .8, benih: i * .9, putar: Math.atan2(-x, -.6 - z) }));
    }
    g.add(rehal(p, 0, -1.4, .8));
    return { k, fokus: V(0, 1.4, -.8), jarak: 7.5 };
  },
  fajar(p) {
    const k = dasar(p, 47), g = k.g;
    const mh = matahari(p.terakota, 0, 0, -10, 2, p.persik); g.add(mh);
    k.gerak.push((t, u) => { mh.position.y = .2 + u * 1.6; });
    g.add(bukit(p.sage, -3, -6, 3, 2, 3)); g.add(bukit(p.sageTua, 3, -5, 3.5, 2.4, 4)); g.add(bukit(p.sageMuda, 0, -3, 2.4, 1, 5));
    k.pasang(burung(p.tinta, [0, 4.2, -5], 2.4, 0)); k.pasang(burung(p.tinta, [.5, 4.6, -5], 2, 2)); k.pasang(burung(p.tinta, [-.4, 5, -6], 2.6, 4));
    k.pasang(awan(p, -2.4, 6.2, -9, 1.1, 3));
    return { k, fokus: V(0, 2.2, -2), jarak: 9 };
  },
  air(p) {
    const k = dasar(p, 53), g = k.g;
    g.add(kotak(p.latar2, 0, 0, -2.2, 12, 6, .4));
    g.add(mesh(new THREE.CylinderGeometry(1.1, .8, .55, 8), bahan(p.bangunan), .6, .28, -.4));
    g.add(mesh(new THREE.CylinderGeometry(.95, .95, .02, 8), nyala(p.sageMuda), .6, .56, -.4, false));
    const kd = kendi(p, -.2, 1.9, -.4, 1); kd.rotation.z = -.55; g.add(kd);
    const tetes: THREE.Mesh[] = []; for (let i = 0; i < 10; i++) { const o = mesh(new THREE.OctahedronGeometry(.05, 0), nyala(p.sage), .3, 0, -.4, false); g.add(o); tetes.push(o); }
    k.gerak.push((t) => tetes.forEach((o, i) => { const f = (t * 1.4 + i / 10) % 1; o.position.set(.35 + f * .3, 2.3 - f * f * 1.7, -.4); }));
    return { k, fokus: V(0, 1.5, -.4), jarak: 6.5, tempatTokoh: { x: -1.5, z: .3, putar: .6 } };
  },
  hidangan(p) {
    const k = dasar(p, 59), g = k.g;
    g.add(kotak(p.persik, 0, 0, 0, 3.2, .03, 2)); g.add(kotak(p.terakota, 0, .02, 0, 2.9, .01, 1.7));
    g.add(piring(p, -.7, .03, 0, .55)); for (let i = 0; i < 9; i++) g.add(kurma(p, -.95 + (i % 3) * .22, .07, -.2 + Math.floor(i / 3) * .2));
    g.add(piring(p, .75, .03, .1, .45));
    const roti = goyang(new THREE.IcosahedronGeometry(.3, 1), .05, 2); roti.scale(1.2, .45, 1); g.add(mesh(roti, bahan(p.terakota), .75, .2, .1));
    g.add(gelas(p, .1, .03, -.5)); g.add(gelas(p, .35, .03, .55));
    return { k, fokus: V(0, .6, 0), jarak: 5.2, tempatTokoh: { x: -1.9, z: -.6, putar: .9 } };
  },
  pintu(p) {
    const k = dasar(p, 61), g = k.g;
    g.add(kotak(p.bangunan, 0, 0, -1, 4, 3, .4)); g.add(kotak(p.latar2, 0, 3, -1, 4.3, .2, .6));
    g.add(lengkung(1.2, 2.2, .05, nyala(p.cahaya), 0, 0, -.79));
    const daun = new THREE.Group(); daun.position.set(-.6, 0, -.72); g.add(daun);
    daun.add(kotak(p.terakotaTua, .6, 0, 0, 1.2, 1.9, .08));
    k.gerak.push((t, u) => { daun.rotation.y = -Math.min(1.25, u * 1.6); });
    for (const x of [-1.4, 1.4]) g.add(lengkung(.45, .8, .03, nyala(p.terakota), x, 1.2, -.79));
    k.pasang(pohon(p, 2.6, 0, .9, 2));
    return { k, fokus: V(0, 1.5, -.6), jarak: 7.5 };
  },
  sedekah(p) {
    const k = dasar(p, 67), g = k.g;
    g.add(rumah(p, -1.5, -3, 2.2, 2.2)); g.add(rumah(p, 1.6, -3.4, 2, 2.6));
    k.pasang(tokohHidup(p, 'berbagi', -.7, .3, { putar: Math.PI / 2 }));
    k.pasang(tokohHidup(p, 'duduk', .8, .3, { s: .95, putar: -Math.PI / 2, busana: 'jubah2' }));
    g.add(mesh(new THREE.CylinderGeometry(.22, .15, .14, 7), bahan(p.latar2), .35, .35, .3));
    const kn: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) { const o = koin(p, 0, 1, .3); g.add(o); kn.push(o); }
    k.gerak.push((t) => kn.forEach((o, i) => { const f = (t * .45 + i / 3) % 1; o.position.set(-.05 + f * .4, 1.2 - f * .75, .3); o.rotation.z = t * 3 + i; }));
    return { k, fokus: V(0, 1.1, 0), jarak: 6.8 };
  },
  belajar_ilmu(p) {
    const k = dasar(p, 71), g = k.g;
    g.add(kotak(p.latar2, 0, 0, -2, 12, 6, .3)); g.add(rakBuku(p, 0, -1.55));
    g.add(rehal(p, .2, .3, .7));
    k.pasang(lentera(p, 1.6, .4, .3, .35));
    return { k, fokus: V(0, 1.4, -.3), jarak: 7, tempatTokoh: { x: .2, z: 1.05, putar: Math.PI } };
  },
  keluarga_hangat(p) {
    const k = dasar(p, 73), g = k.g;
    g.add(kotak(p.latar2, 0, 0, -2, 12, 6, .3)); g.add(lengkung(1.8, 2.4, .05, nyala(p.sageMuda), 0, 1, -1.84));
    g.add(sabit(p, .3, 2.7, -1.78, .28));
    g.add(mesh(new THREE.CylinderGeometry(2.2, 2.2, .03, 10), bahan(p.terakota), 0, .015, 0, false));
    g.add(bantal(p, -1.8, -.6, p.persik)); g.add(bantal(p, 1.8, -.6, p.sage));
    k.pasang(tokohHidup(p, 'duduk', -.9, -.2, { s: .9, putar: .5, benih: 1, busana: 'jubah' }));
    k.pasang(tokohHidup(p, 'membaca', .9, -.2, { s: .9, putar: -.5, benih: 2, busana: 'gamis' }));
    k.pasang(tokohHidup(p, 'duduk', -.35, .5, { putar: Math.PI, benih: 3, busana: 'anak' }));
    k.pasang(tokohHidup(p, 'duduk', .35, .5, { putar: Math.PI, benih: 4, busana: 'anakPutri' }));
    k.pasang(lentera(p, 2.2, .35, -.9, .3));
    return { k, fokus: V(0, 1.2, -.3), jarak: 7 };
  },
  hijrah_perjalanan(p) {
    const k = dasar(p, 79, PASIR), g = k.g;
    g.add(matahari(p.terakota, 0, 1.4, -12, 1.6, p.persik));
    for (const [x, z, r] of [[-4, -6, 3], [3.5, -7, 3.5], [-1, -10, 4], [2, -4, 2]] as const) g.add(bukit(p.persik, x, z, r, 1.3, x * 3 + 5));
    const jalan = new THREE.PlaneGeometry(1, 14, 1, 10); jalan.rotateX(-Math.PI / 2); goyang(jalan, .3, 3, [1, 0, 0]);
    g.add(mesh(jalan, bahan(p.latar2), 0, .03, -4, false));
    const jejak: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) { const o = mesh(new THREE.CylinderGeometry(.07, .07, .01, 5), bahan(p.redup), i % 2 ? .12 : -.12, .05, 1.5 - i * .6, false); o.scale.z = 1.6; g.add(o); jejak.push(o); }
    k.gerak.push((t, u) => jejak.forEach((o, i) => { o.visible = i < 2 + u * 12; }));
    return { k, fokus: V(0, 1.4, -2), jarak: 8, tempatTokoh: { x: -.2, z: 1.5, putar: Math.PI, ke: [0, -1.5] } };
  },
  taman_berkah(p) {
    const k = dasar(p, 83), g = k.g;
    g.add(matahari(p.persik, 2.4, 6, -12, 1, p.terakota));
    for (const [x, z, s] of [[-2.6, -1.5, 1.2], [-1, -3, .9], [1.6, -2.5, 1.3], [3, -.8, .9], [0, -5, 1.1]] as const) k.pasang(pohon(p, x, z, s, Math.round(x * 7 + 11)));
    const sungai = new THREE.PlaneGeometry(14, 1.1, 14, 1); sungai.rotateX(-Math.PI / 2); goyang(sungai, .5, 9, [0, 0, 1]);
    g.add(mesh(sungai, bahan(p.sage), 0, .05, .8, false));
    const riak: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) { const o = mesh(new THREE.BoxGeometry(.4, .01, .04), nyala(p.sageMuda), 0, .08, .6 + (i % 3) * .2, false); g.add(o); riak.push(o); }
    k.gerak.push((t) => riak.forEach((o, i) => { o.position.x = ((t * .8 + i * 1.7) % 9) - 4.5; }));
    k.pasang(burung(p.tinta, [0, 4.4, -4], 2.5, 1)); k.pasang(awan(p, -2, 6, -9, 1, 5));
    return { k, fokus: V(0, 1.7, -1), jarak: 8.5 };
  },
  latar(p) {
    const k = dasar(p, 17), g = k.g;
    const tt: [number, number, number][] = []; for (let i = 0; i < 14; i++) { const a = i * 2.39996, r = 2 + (i % 5) * .9; tt.push([Math.cos(a) * r, 3.5 + Math.sin(a) * r * .9, -6 - (i % 3)]); }
    k.pasang(langitBintang(p, tt, .07));
    g.add(bukit(p.sageMuda, -2.5, -3, 1.6, 1, 2)); g.add(bukit(p.latar2, 2.8, -3.5, 1.8, 1.2, 4));
    k.pasang(pohon(p, -1.6, -1.5, .8, 5)); k.pasang(pohon(p, 2, -2, 1, 6));
    return { k, fokus: V(0, 2.6, -2), jarak: 9 };
  },
};
export const NAMA_ADEGAN = Object.keys(ADEGAN).filter((n) => n !== 'latar');

/** Tema warna per ilustrasi: adegan malam pakai palet malam guideline, sisanya palet siang. */
const MALAM = new Set(['kota_malam', 'lentera', 'doa_malam', 'gua', 'keluarga_hangat', 'badai']);

export function buatAdegan(ilustrasi: string | undefined, tokohPose: string | undefined, temaPaksa?: Tema): Adegan {
  const nama = ilustrasi && ADEGAN[ilustrasi] ? ilustrasi : 'latar';
  const tema: Tema = temaPaksa ?? (MALAM.has(nama) ? 'malam' : 'siang');
  const p = PALET[tema], a = ADEGAN[nama](p), k = a.k;
  if (tokohPose && nama !== 'majelis' && nama !== 'kabah') {
    const klip: Klip = klipDari(tokohPose), tp = a.tempatTokoh ?? { x: -1.4, z: .8, putar: .55 };
    const jalan: Tempat = klip === 'berjalan' && !tp.ke ? { x: -2.4, z: .6, putar: Math.PI / 2, ke: [-.4, .6] } : tp;
    k.pasang(tokohHidup(p, klip, jalan.x, jalan.z, { putar: jalan.putar, ke: jalan.ke }));
  }
  return { grup: k.g, fokus: a.fokus, jarak: a.jarak, tema: a.tema ?? tema, gerak: k.gerak };
}

/** Pasang dua lampu (hangat + ambient) ke sebuah scene. */
export function lampu(scene: THREE.Scene, tema: Tema) {
  const arah = new THREE.DirectionalLight(tema === 'malam' ? '#FFD9B8' : '#FFE6CC', tema === 'malam' ? 1.6 : 2.4);
  arah.position.set(-5, 9, 7); arah.castShadow = true;
  arah.shadow.mapSize.set(1024, 1024); const c = arah.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 1; c.far = 40;
  arah.shadow.bias = -.002;
  scene.add(arah);
  scene.add(new THREE.AmbientLight(tema === 'malam' ? '#C9D6CC' : '#FFF6EA', tema === 'malam' ? .9 : 1.25));
}
