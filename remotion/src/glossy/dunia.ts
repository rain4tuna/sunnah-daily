// Template 4 — Glossy Space: planet-planet mini mengilap (clearcoat seperti permen/keramik basah) melayang di
// angkasa malam palet guideline. Pantulan dari lingkungan studio buatan kode (RoomEnvironment, bukan file HDRI),
// cahaya berpendar diolah bloom di LemoGlossy. Tokoh memakai rig bersama (aturan busana tetap berlaku).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PALET } from '../lowpoly/bahan';
import { Busana, Klip, tokohHidup } from '../lowpoly/tokoh';
import { lafazTimbul } from '../lemo/lafaz3d';
import type { JenisLafaz } from '../lemo/lafaz';

export type Gerak = (t: number, u: number) => void;
export type Dunia = { scene: THREE.Scene; tema: 'malam'; fokus: THREE.Vector3; jarak: number; gerak: Gerak[] };
const P = PALET.malam;
const C = { sage: '#7FA087', sageTua: '#5E7F68', terakota: '#D98E73', terakotaTua: '#A9563F', persik: '#F3DFD3', gading: '#F6F1E7', gading2: '#EFE8DA', cahaya: '#FFE9CF' };

// ---------- bahan ----------
const cache = new Map<string, THREE.Material>();
export function kilap(warna: string, kasar = .22) {
  const k = 'k' + warna + kasar;
  if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ color: warna, roughness: kasar, metalness: 0, clearcoat: 1, clearcoatRoughness: .04 }));
  return cache.get(k)!;
}
function logam(warna: string) { return new THREE.MeshPhysicalMaterial({ color: warna, roughness: .25, metalness: .85, clearcoat: .6 }); }
// Kaca tanpa transmission (transmission menggambar ulang seluruh adegan: terlalu berat untuk render tanpa GPU).
function kaca(warna = '#FFFFFF') { return new THREE.MeshPhysicalMaterial({ color: warna, roughness: .05, metalness: 0, clearcoat: 1, transparent: true, opacity: .32, depthWrite: false }); }
function nyala(warna: string, kuat = 1) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(kuat) }); }
function m(g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); return o; }

// ---------- latar angkasa ----------
let langitCache: THREE.Texture | null = null;
function langit() {
  if (langitCache) return langitCache;
  const cv = document.createElement('canvas'); cv.width = 540; cv.height = 960; const g = cv.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 960); gr.addColorStop(0, '#141A16'); gr.addColorStop(.55, '#1F2621'); gr.addColorStop(1, '#2F3B33');
  g.fillStyle = gr; g.fillRect(0, 0, 540, 960);
  // Nebula lembut sage + terakota.
  for (const [x, y, r, c, a] of [[120, 300, 260, '127,160,135', .22], [430, 620, 300, '217,142,115', .16], [300, 850, 280, '94,127,104', .25], [470, 180, 180, '243,223,211', .08]] as const) {
    const n = g.createRadialGradient(x, y, 0, x, y, r); n.addColorStop(0, `rgba(${c},${a})`); n.addColorStop(1, `rgba(${c},0)`); g.fillStyle = n; g.fillRect(0, 0, 540, 960);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; langitCache = t; return t;
}
function bintang(n: number, seed: number): { obj: THREE.Object3D; gerak: Gerak } {
  const pos = new Float32Array(n * 3);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() - .5) * 60; pos[i * 3 + 1] = (r() - .3) * 50; pos[i * 3 + 2] = -14 - r() * 20; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: '#FFF4E0', size: .09, sizeAttenuation: true, transparent: true, opacity: .9 });
  const p = new THREE.Points(g, mat);
  return { obj: p, gerak: (t) => { mat.opacity = .75 + .2 * Math.sin(t * 1.7); p.rotation.z = t * .004; } };
}

type Kerja = { scene: THREE.Scene; gerak: Gerak[]; add: (...o: THREE.Object3D[]) => void; pasang: (b: { obj: THREE.Object3D; gerak: Gerak }) => void };
let envCache: THREE.Texture | null = null;
function mulai(r: THREE.WebGLRenderer, seed: number): Kerja {
  const scene = new THREE.Scene(), gerak: Gerak[] = [];
  if (!envCache) { const pm = new THREE.PMREMGenerator(r); envCache = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }
  scene.background = langit(); scene.environment = envCache; scene.environmentIntensity = .35;
  scene.add(new THREE.AmbientLight('#8FA6B8', .25));
  const kunci = new THREE.DirectionalLight('#FFE2C0', 1.3); kunci.position.set(-5, 6, 5); scene.add(kunci);
  const pinggir = new THREE.DirectionalLight('#C9D6E8', .8); pinggir.position.set(6, 2, -6); scene.add(pinggir);
  const k: Kerja = { scene, gerak, add: (...o) => o.forEach((x) => scene.add(x)), pasang: (b) => { scene.add(b.obj); gerak.push(b.gerak); } };
  k.pasang(bintang(420, seed));
  return k;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------- benda ----------
function planet(r: number, warna: string, x: number, y: number, z: number, cincin?: string) {
  const gr = new THREE.Group(); gr.position.set(x, y, z);
  gr.add(m(new THREE.SphereGeometry(r, 96, 64), kilap(warna, .28)));
  if (cincin) { const c = m(new THREE.TorusGeometry(r * 1.55, r * .05, 16, 128), kilap(cincin, .15)); c.rotation.x = Math.PI / 2.3; c.scale.z = .4; gr.add(c); }
  return gr;
}
function masjidMini(s = 1) {
  const g = new THREE.Group(), badan = kilap(C.gading), kubah = kilap(C.sage, .15);
  g.add(m(new RoundedBox(1.3 * s, .8 * s, 1 * s), badan, 0, .4 * s, 0));
  g.add(m(new THREE.SphereGeometry(.45 * s, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), kubah, 0, .8 * s, 0));
  g.add(m(new THREE.CylinderGeometry(.11 * s, .13 * s, 1.7 * s, 24), badan, .85 * s, .85 * s, .2 * s));
  g.add(m(new THREE.ConeGeometry(.14 * s, .32 * s, 24), kubah, .85 * s, 1.86 * s, .2 * s));
  g.add(m(new THREE.SphereGeometry(.04 * s, 12, 8), logam('#E8C891'), 0, 1.3 * s, 0));
  const pintu = m(new THREE.CircleGeometry(.17 * s, 24, 0, Math.PI), nyala(C.cahaya, 1.6), 0, .3 * s, .501 * s); g.add(pintu);
  g.add(m(new THREE.PlaneGeometry(.34 * s, .3 * s), nyala(C.cahaya, 1.6), 0, .15 * s, .501 * s));
  return g;
}
/** Kotak bersudut bulat (kesan glossy lebih lembut daripada kotak tajam). */
class RoundedBox extends THREE.BufferGeometry {
  constructor(w: number, h: number, d: number, r = Math.min(w, h, d) * .12) {
    super();
    const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    s.moveTo(x, -h / 2); s.lineTo(x + ww, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, y); s.lineTo(w / 2, y + hh); s.quadraticCurveTo(w / 2, h / 2, x + ww, h / 2);
    s.lineTo(x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y + hh); s.lineTo(-w / 2, y); s.quadraticCurveTo(-w / 2, -h / 2, x, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 6, curveSegments: 8 });
    g.translate(0, 0, -(d - 2 * r) / 2); this.copy(g as any);
  }
}
function rumahMini(warna: string, s = 1) {
  const g = new THREE.Group(); g.add(m(new RoundedBox(.6 * s, .55 * s, .6 * s), kilap(warna), 0, .275 * s, 0));
  const atap = m(new THREE.ConeGeometry(.5 * s, .35 * s, 4), kilap(C.terakotaTua, .2), 0, .72 * s, 0); atap.rotation.y = Math.PI / 4; g.add(atap);
  g.add(m(new THREE.PlaneGeometry(.16 * s, .18 * s), nyala(C.cahaya, 1.5), 0, .3 * s, .301 * s));
  return g;
}
function lenteraKaca(s = 1): { obj: THREE.Group; api: THREE.Mesh } {
  const g = new THREE.Group(), tutup = kilap(C.sageTua, .15), emas = logam('#E8C891');
  g.add(m(new THREE.CylinderGeometry(.42 * s, .42 * s, 1 * s, 48, 1, true), kaca(C.persik), 0, 0, 0));
  g.add(m(new THREE.CylinderGeometry(.5 * s, .44 * s, .14 * s, 48), tutup, 0, -.55 * s, 0));
  const atas = m(new THREE.ConeGeometry(.56 * s, .45 * s, 48), tutup, 0, .73 * s, 0); g.add(atas);
  g.add(m(new THREE.CylinderGeometry(.46 * s, .46 * s, .08 * s, 48), emas, 0, .5 * s, 0));
  const pg = m(new THREE.TorusGeometry(.16 * s, .03 * s, 12, 40), emas, 0, 1.08 * s, 0); g.add(pg);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(m(new THREE.CylinderGeometry(.025 * s, .025 * s, 1 * s, 8), emas, Math.cos(a) * .42 * s, 0, Math.sin(a) * .42 * s)); }
  const api = m(new THREE.SphereGeometry(.15 * s, 24, 16), nyala('#FFC98E', 2.2), 0, -.05 * s, 0); api.scale.y = 1.6; g.add(api);
  g.add(m(new THREE.SphereGeometry(.07 * s, 16, 12), nyala('#FFF4D6', 3), 0, -.08 * s, 0));
  return { obj: g, api };
}
function hatiGeom() {
  const s = new THREE.Shape(), x = -5, y = -9.5;
  s.moveTo(x + 5, y + 5); s.bezierCurveTo(x + 5, y + 5, x + 4, y, x, y); s.bezierCurveTo(x - 6, y, x - 6, y + 7, x - 6, y + 7);
  s.bezierCurveTo(x - 6, y + 11, x - 3, y + 15.4, x + 5, y + 19); s.bezierCurveTo(x + 12, y + 15.4, x + 16, y + 11, x + 16, y + 7);
  s.bezierCurveTo(x + 16, y + 7, x + 16, y, x + 10, y); s.bezierCurveTo(x + 7, y, x + 5, y + 5, x + 5, y + 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 2.2, bevelThickness: 2.4, bevelSegments: 12, curveSegments: 40 });
  g.center(); g.rotateZ(Math.PI); g.scale(.09, .09, .09); g.computeVertexNormals(); return g;
}
function bulanSabit(r: number) {
  const g = new THREE.Group(); g.add(m(new THREE.SphereGeometry(r, 48, 32), nyala(C.persik, 1.25)));
  g.add(m(new THREE.SphereGeometry(r * .92, 48, 32), new THREE.MeshBasicMaterial({ color: '#1C231E' }), r * .45, r * .3, r * .5)); return g;
}
function orbit(n: number, rad: number, warna: string[], y = 0, laju = .3, ukuran = .12): { obj: THREE.Group; gerak: Gerak } {
  const g = new THREE.Group(); g.position.y = y; g.rotation.x = .35;
  const bola = Array.from({ length: n }, (_, i) => { const b = m(new THREE.SphereGeometry(ukuran * (.7 + (i % 3) * .25), 32, 20), kilap(warna[i % warna.length], .12)); g.add(b); return b; });
  return { obj: g, gerak: (t) => bola.forEach((b, i) => { const a = t * laju + i / n * Math.PI * 2; b.position.set(Math.cos(a) * rad, Math.sin(a * 2 + i) * .08, Math.sin(a) * rad); }) };
}
function cahayaTitik(warna: string, kuat: number, x: number, y: number, z: number, jarak = 6) { const l = new THREE.PointLight(warna, kuat, jarak, 1.5); l.position.set(x, y, z); return l; }
function tokoh(klip: Klip, busana: Busana, x: number, z: number, putar: number, s = 1) { return tokohHidup(P, klip, x, z, { busana, putar, s }); }

// ---------- adegan ----------
type Bangun = (r: THREE.WebGLRenderer) => Dunia;
const ADEGAN: Record<string, Bangun> = {
  kota_malam(r) {
    const k = mulai(r, 11), dunia = new THREE.Group(); k.add(dunia);
    const pl = planet(3, C.sageTua, 0, -3, 0); dunia.add(pl);
    const msj = masjidMini(1); dunia.add(msj);
    for (const [a, w] of [[-.5, C.persik], [.45, C.gading2], [-.85, C.gading2], [.8, C.persik]] as const) {
      const h = rumahMini(w, .9); h.position.set(Math.sin(a) * 3, -3 + Math.cos(a) * 3, -.6); h.rotation.z = -a; dunia.add(h);
    }
    k.add(cahayaTitik('#FFB878', 3, 0, .6, 1.4, 5));
    const bl = bulanSabit(.55); bl.position.set(2.5, 2.5, -4); k.add(bl);
    const pk = planet(.6, C.terakota, -2.8, 2.3, -4, C.persik); k.add(pk);
    k.pasang(orbit(5, 3.8, [C.persik, C.terakota, C.gading], -1.2, .18, .14));
    k.gerak.push((t) => { dunia.rotation.y = Math.sin(t * .15) * .25; pk.rotation.y = t * .3; });
    return { scene: k.scene, tema: 'malam', fokus: V(0, .9, 0), jarak: 9.5, gerak: k.gerak };
  },
  lentera(r) {
    const k = mulai(r, 12), { obj, api } = lenteraKaca(1.6); obj.position.set(0, 1.2, 0); k.add(obj);
    k.add(m(new THREE.CylinderGeometry(.02, .02, 1, 8), logam('#E8C891'), 0, 3.4, 0));
    const lt = cahayaTitik('#FFB070', 14, 0, 1.2, 0, 7); k.add(lt);
    k.pasang(orbit(7, 2.2, [C.persik, C.sage, C.terakota, C.gading], 1.2, .25, .13));
    k.add(planet(1.2, C.terakota, 2.6, -1.8, -4, C.persik), planet(.45, C.sage, -2.4, 3.6, -3));
    k.gerak.push((t) => { obj.position.y = 1.2 + Math.sin(t * .9) * .08; obj.rotation.y = t * .2; const f = 1 + Math.sin(t * 9) * .05 + Math.sin(t * 13) * .03; api.scale.set(f, 1.6 * f, f); lt.intensity = 14 * f; });
    return { scene: k.scene, tema: 'malam', fokus: V(0, 1.3, 0), jarak: 8, gerak: k.gerak };
  },
  hati(r) {
    const k = mulai(r, 13), h = m(hatiGeom(), kilap(C.terakota, .12), 0, 1.3, 0); k.add(h);
    const cin = m(new THREE.TorusGeometry(2.1, .035, 16, 160), logam('#E8C891'), 0, 1.3, 0); cin.rotation.x = Math.PI / 2.4; k.add(cin);
    k.pasang(orbit(6, 2.1, [C.persik, C.gading, C.sage], 1.3, .35, .12));
    k.add(cahayaTitik('#FFD0B0', 5, 0, 1.3, 2.2, 6));
    k.add(planet(.9, C.sage, -2.4, -1.6, -3.5), planet(.5, C.persik, 2.5, 3.8, -3, C.terakota));
    k.gerak.push((t) => { h.rotation.y = Math.sin(t * .5) * .5; const d = Math.max(0, Math.sin(t * 2.6)) ** 6 * .06; h.scale.setScalar(1 + d); h.position.y = 1.3 + Math.sin(t * 1.1) * .07; });
    return { scene: k.scene, tema: 'malam', fokus: V(0, 1.3, 0), jarak: 8.5, gerak: k.gerak };
  },
  doa_malam(r) {
    const k = mulai(r, 14);
    k.add(planet(3.4, C.sageTua, 0, -3.4, 0));
    const saj = m(new RoundedBox(1, .05, 1.7, .02), kilap(C.terakota, .3), 0, .02, .1); k.add(saj);
    k.pasang(tokoh('berdoa', 'jubah', 0, .1, Math.PI));
    const { obj, api } = lenteraKaca(.45); obj.position.set(-1.1, 1.9, -.9); k.add(obj); k.add(cahayaTitik('#FFB070', 6, -1.1, 1.9, -.6, 5));
    const bl = bulanSabit(.7); bl.position.set(2, 2.5, -4); k.add(bl);
    k.add(planet(.5, C.terakota, -2.4, 2.6, -4, C.persik));
    k.gerak.push((t) => { obj.position.y = 1.9 + Math.sin(t * .8) * .06; api.scale.y = 1.6 * (1 + Math.sin(t * 11) * .05); });
    return { scene: k.scene, tema: 'malam', fokus: V(0, .95, 0), jarak: 6.6, gerak: k.gerak };
  },
  waktu_subuh(r) {
    const k = mulai(r, 15);
    const mh = m(new THREE.SphereGeometry(2.4, 64, 32), nyala('#FFD9BE', 1.1), 0, -1, -9); k.add(mh);
    k.add(cahayaTitik('#FFD0A0', 12, 0, .5, -5, 14));
    k.add(planet(3.2, C.sage, 0, -3.2, 0));
    const msj = masjidMini(.8); msj.position.set(1.2, -.15, -1); msj.rotation.y = -.3; k.add(msj);
    k.pasang(tokoh('diam', 'jubah2', -.6, .5, .2));
    k.pasang(orbit(4, 3.6, [C.persik, C.gading], .2, .15, .12));
    k.gerak.push((t, u) => { mh.position.y = -1.6 + u * 1.4; });
    return { scene: k.scene, tema: 'malam', fokus: V(0, 1.1, 0), jarak: 8, gerak: k.gerak };
  },
  lafaz_allah: (r) => lafazAdegan(r, 'allah'),
  lafaz_muhammad: (r) => lafazAdegan(r, 'muhammad'),
};
/** Lafaz Allah / Muhammad ﷺ timbul berlapis emas mengilap, dilingkari cincin dan bola-bola kecil yang mengorbit. */
function lafazAdegan(r: THREE.WebGLRenderer, j: JenisLafaz): Dunia {
  const k = mulai(r, j === 'allah' ? 21 : 22);
  const emas = new THREE.MeshPhysicalMaterial({ color: '#E8C891', metalness: .75, roughness: .18, clearcoat: 1, clearcoatRoughness: .04 });
  const lf = lafazTimbul(j, 4.1, emas, kilap(C.sageTua, .2), .2, .14); lf.position.set(0, 1.3, 0); k.add(lf);
  const cin = m(new THREE.TorusGeometry(2.05, .04, 16, 180), logam('#E8C891'), 0, 1.3, -.4); k.add(cin);
  const cin2 = m(new THREE.TorusGeometry(2.25, .018, 12, 180), kilap(C.persik, .1), 0, 1.3, -.5); k.add(cin2);
  k.pasang(orbit(8, 2.15, [C.persik, C.sage, C.terakota, C.gading], 1.3, .2, .11));
  k.add(cahayaTitik('#FFE2C0', 6, 0, 1.6, 2.6, 7), cahayaTitik('#C9D6E8', 3, 2.5, 3, 1, 6));
  k.add(planet(.8, C.terakota, -2.6, -1.4, -3.5, C.persik), planet(.45, C.sage, 2.6, 3.2, -3));
  k.gerak.push((t) => { lf.position.y = 1.3 + Math.sin(t * .8) * .06; lf.rotation.y = Math.sin(t * .45) * .16; cin.rotation.z = t * .1; });
  return { scene: k.scene, tema: 'malam', fokus: V(0, 1.3, 0), jarak: 9.6, gerak: k.gerak };
}
function latar(r: THREE.WebGLRenderer): Dunia {
  const k = mulai(r, 16), pl = planet(1.5, C.sage, 0, .9, -1, C.persik); k.add(pl);
  k.add(planet(.6, C.terakota, -2.3, 3, -2), planet(.4, C.persik, 2.2, -.9, -1.5));
  k.pasang(orbit(5, 2.6, [C.gading, C.terakota], .9, .2, .11));
  k.gerak.push((t) => { pl.rotation.y = t * .2; });
  return { scene: k.scene, tema: 'malam', fokus: V(0, 1, 0), jarak: 9, gerak: k.gerak };
}
export function buatDunia(r: THREE.WebGLRenderer, ilustrasi?: string): Dunia { return (ilustrasi && ADEGAN[ilustrasi] ? ADEGAN[ilustrasi] : latar)(r); }
