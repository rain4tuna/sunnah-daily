// Tokoh low-poly bersendi, selalu tanpa wajah (kepala polos). Gerak dihitung dari waktu (deterministik per frame):
// pose kunci + perpaduan halus, ditambah napas, goyang kecil, dan siklus jalan prosedural.
import * as THREE from 'three';
import { Pal } from './bahan';

/** Sudut sendi (radian). Tungkai: negatif = ke depan; lutut/siku positif = menekuk. bahu: [depan(-)/belakang(+), buka ke samping]. */
export type Pose = {
  y: number; z: number; tulang: number; kepala: number;
  pL: number; pR: number; lL: number; lR: number;
  bL: [number, number]; bR: [number, number]; sL: number; sR: number;
};
const P = (o: Partial<Pose>): Pose => ({ y: 0, z: 0, tulang: 0, kepala: 0, pL: 0, pR: 0, lL: 0, lR: 0, bL: [0, .08], bR: [0, .08], sL: .08, sR: .08, ...o });

export const POSE = {
  berdiri: P({}),
  takbir: P({ bL: [-.25, .55], bR: [-.25, .55], sL: 2.3, sR: 2.3 }),
  qiyam: P({ bL: [-.15, -.12], bR: [-.15, -.12], sL: 1.45, sR: 1.6, kepala: .25 }),
  rukuk: P({ tulang: 1.45, bL: [-1.25, .05], bR: [-1.25, .05], kepala: -.2, z: -.12 }),
  sujud: P({ y: -.44, z: -.05, tulang: 2.05, pL: -.2, pR: -.2, lL: 1.75, lR: 1.75, bL: [-2.55, .2], bR: [-2.55, .2], sL: .55, sR: .55, kepala: .1 }),
  duduk: P({ y: -.62, pL: -1.5, pR: -1.5, lL: 2.85, lR: 2.85, bL: [-.45, .1], bR: [-.45, .1], sL: .55, sR: .55, kepala: .1 }),
  membaca: P({ y: -.62, pL: -1.5, pR: -1.5, lL: 2.85, lR: 2.85, bL: [-.55, .15], bR: [-.55, .15], sL: 1.25, sR: 1.25, kepala: .38, tulang: .12 }),
  berdoa: P({ bL: [-.55, .3], bR: [-.55, .3], sL: 1.5, sR: 1.5, kepala: .22 }),
  berbagi: P({ tulang: .18, bR: [-1.25, .05], sR: .15, pR: -.25, lR: .15 }),
  menunjuk: P({ bR: [-1.1, .75], sR: .05, kepala: -.05 }),
  panik: P({ bL: [-.4, 2.3], bR: [-.4, 2.3], sL: .5, sR: .5, kepala: -.15, tulang: -.08 }),
  takut: P({ y: -.42, pL: -1.3, pR: -1.1, lL: 2.1, lR: 2.2, tulang: .75, bL: [-1.9, .4], bR: [-1.9, .4], sL: 2.1, sR: 2.1, kepala: .5 }),
};
export type NamaPose = keyof typeof POSE;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const halus = (t: number) => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
function campur(a: Pose, b: Pose, t: number): Pose {
  const o: any = {};
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const va = a[k] as any, vb = b[k] as any;
    o[k] = Array.isArray(va) ? [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)] : lerp(va, vb, t);
  }
  return o;
}
/** Urutan pose kunci [detik, pose]; ditahan lalu berpindah halus selama `pindah` detik. */
function urutan(kunci: [number, Pose][], t: number, putar: number, pindah = .55): Pose {
  const T = putar ? ((t % putar) + putar) % putar : t;
  let i = 0; while (i < kunci.length - 1 && T >= kunci[i + 1][0]) i++;
  const [t0, p0] = kunci[i];
  if (i === 0 && T < t0) return p0;
  const nx = kunci[(i + 1) % kunci.length], akhir = i === kunci.length - 1 ? (putar || Infinity) : nx[0];
  const mulaiPindah = akhir - pindah;
  return T > mulaiPindah && Number.isFinite(akhir) ? campur(p0, nx[1], halus((T - mulaiPindah) / pindah)) : p0;
}

export type Klip = 'diam' | 'berjalan' | 'berdoa' | 'shalat' | 'membaca' | 'berbagi' | 'menunjuk' | 'panik' | 'takut' | 'duduk';
/** Nama tokoh dari storyboard → klip gerak. */
export function klipDari(tokoh?: string): Klip {
  return ({ berdiri: 'diam', berjalan: 'berjalan', berdoa: 'berdoa', berbagi: 'berbagi', menunjuk: 'menunjuk', panik: 'panik', takut: 'takut', duduk_membaca: 'membaca', shalat: 'shalat', duduk: 'duduk' } as Record<string, Klip>)[tokoh || ''] || 'diam';
}

/** Pose pada waktu t (detik sejak tokoh muncul). benih menggeser fase supaya tokoh kembar tidak serempak. */
export function poseKlip(k: Klip, t: number, benih = 0): Pose {
  const nafas = Math.sin((t + benih) * 1.9) * .025, ayun = Math.sin((t + benih) * .7) * .03;
  const tambah = (p: Pose, o: Partial<Pose>) => ({ ...p, ...o });
  switch (k) {
    case 'berjalan': {
      const f = (t + benih) * Math.PI * 2 / 1.15, s = Math.sin(f), c = Math.cos(f);
      return P({
        y: -Math.abs(c) * .03 + .01, tulang: .05, kepala: .02 * s,
        pL: -s * .42, pR: s * .42, lL: Math.max(0, c) * .5 + .08, lR: Math.max(0, -c) * .5 + .08,
        bL: [s * .38, .07], bR: [-s * .38, .07], sL: .25 + Math.max(0, s) * .25, sR: .25 + Math.max(0, -s) * .25,
      });
    }
    case 'shalat': {
      const q = POSE;
      return urutan([[0, q.takbir], [1.3, q.qiyam], [4.2, q.rukuk], [6.0, q.berdiri], [7.0, q.sujud], [8.8, q.duduk], [10.0, q.sujud], [11.6, q.duduk]], t, 13);
    }
    case 'berdoa': {
      const p = campur(POSE.berdiri, POSE.berdoa, halus(t / 1.2));
      return tambah(p, { tulang: p.tulang + nafas * .5, kepala: p.kepala + Math.sin(t * .9 + benih) * .04, bL: [p.bL[0] + nafas, p.bL[1]], bR: [p.bR[0] + nafas, p.bR[1]] });
    }
    case 'membaca': return tambah(POSE.membaca, { tulang: .12 + Math.sin((t + benih) * 2.2) * .09, kepala: .38 + Math.sin((t + benih) * 2.2 + .6) * .05 });
    case 'duduk': return tambah(POSE.duduk, { tulang: nafas, kepala: .1 + ayun });
    case 'berbagi': {
      const u = halus((Math.sin((t + benih) * 1.4 - 1.2) + 1) / 2);
      return campur(tambah(POSE.berdiri, { bR: [-.4, .08], sR: .9 }), POSE.berbagi, u);
    }
    case 'menunjuk': return tambah(campur(POSE.berdiri, POSE.menunjuk, halus(t / .9)), { tulang: nafas, kepala: ayun });
    case 'panik': { const g = Math.sin(t * 17 + benih) * .06; return tambah(POSE.panik, { bL: [-.4 + g, 2.3], bR: [-.4 - g, 2.3], kepala: -.15 + g, z: Math.sin(t * 3) * .05 }); }
    case 'takut': { const g = Math.sin(t * 21 + benih) * .025; return tambah(POSE.takut, { tulang: .75 + g, kepala: .5 + g }); }
    default: return tambah(POSE.berdiri, { tulang: nafas * .6, kepala: ayun, bL: [ayun, .08], bR: [-ayun, .08] });
  }
}

// ---------- tubuh & busana ----------
// ATURAN BUSANA (sunnah, wajib diikuti setiap tokoh):
// - Pria dewasa: jubah sampai mata kaki, badan tegap (bahu lebar, dada terbuka), kepala bersorban (bukan peci).
// - Wanita: gamis longgar sampai mata kaki, hijab panjang menjulur sampai sejajar telapak tangan (tidak berhenti
//   di dada) menutup lengan, dan bercadar; wajah selalu polos tanpa mata/hidung/mulut.
// - Anak: busana yang sama dengan versi kecil (anak perempuan berhijab panjang, tanpa cadar).
// Tubuh dibuat dari bentuk bulat (lathe/kapsul) dengan bayangan halus. Warna dari palet guideline; kulit = campuran persik & terakota.
export type Busana = 'jubah' | 'jubah2' | 'jubah3' | 'ihram' | 'anak' | 'gamis' | 'gamis2' | 'anakPutri';
type Setel = { atas: string; bawah: string; kaki: string; sorban?: string; ekor?: boolean; rambut?: string; hijab?: string; cadar?: boolean; ujung: number; celana: boolean };
const KULIT = '#E3B89C', RAMBUT = '#2E2A24';
const SETELAN: Record<Busana, Setel> = {
  jubah: { atas: '#F6F1E7', bawah: '#EFE8DA', kaki: '#6B6358', sorban: '#EFE8DA', ekor: true, ujung: .82, celana: true },
  jubah2: { atas: '#7FA087', bawah: '#5E7F68', kaki: '#2E2A24', sorban: '#F6F1E7', ujung: .82, celana: true },
  jubah3: { atas: '#F3DFD3', bawah: '#6B6358', kaki: '#2E2A24', sorban: '#5E7F68', ekor: true, ujung: .82, celana: true },
  ihram: { atas: '#F6F1E7', bawah: '#F6F1E7', kaki: '#6B6358', rambut: RAMBUT, ujung: .62, celana: false },
  anak: { atas: '#D98E73', bawah: '#5E7F68', kaki: '#F6F1E7', sorban: '#F6F1E7', ujung: .8, celana: true },
  gamis: { atas: '#7FA087', bawah: '#7FA087', kaki: '#6B6358', hijab: '#F3DFD3', cadar: true, ujung: .84, celana: false },
  gamis2: { atas: '#EFE8DA', bawah: '#EFE8DA', kaki: '#2E2A24', hijab: '#5E7F68', cadar: true, ujung: .84, celana: false },
  anakPutri: { atas: '#F3DFD3', bawah: '#F3DFD3', kaki: '#D98E73', hijab: '#F6F1E7', ujung: .8, celana: false },
};
export const BUSANA = Object.keys(SETELAN) as Busana[];
export const BUSANA_PRIA: Busana[] = ['jubah', 'jubah2', 'jubah3'];

const cacheHalus = new Map<string, THREE.Material>();
function halusB(warna: string, duaSisi = false) {
  const k = warna + (duaSisi ? '2' : '');
  if (!cacheHalus.has(k)) cacheHalus.set(k, new THREE.MeshStandardMaterial({ color: warna, roughness: .88, metalness: 0, side: duaSisi ? THREE.DoubleSide : THREE.FrontSide }));
  return cacheHalus.get(k)!;
}
function kapsul(r: number, pj: number, m: THREE.Material, y: number, rad = 12) {
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, pj, 4, rad), m); o.position.y = y; o.castShadow = true; o.receiveShadow = true; return o;
}
function bubut(titik: [number, number][], m: THREE.Material, sx = 1, sz = 1, seg = 16) {
  const g = new THREE.LatheGeometry(titik.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.scale(sx, 1, sz); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o;
}
function bola(r: number, m: THREE.Material, w = 16, h = 12, ...potong: number[]) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, w, h, ...potong), m); o.castShadow = true; return o;
}

export type Rig = { akar: THREE.Group; pasang: (p: Pose) => void };
const PINGGUL = .92, PAHA = .44, BETIS = .42, BADAN = .54, LENGAN = .27, BAWAH = .25;

export function buatRig(_p: Pal, busana: Busana = 'jubah', s = 1): Rig {
  const st = SETELAN[busana], atas = halusB(st.atas), bawah = halusB(st.bawah), kulit = halusB(KULIT), alas = halusB(st.kaki);
  const pria = !st.hijab, tegap = pria && busana !== 'anak' ? 1 : 0;
  const akar = new THREE.Group(), pg = new THREE.Group();
  akar.scale.setScalar(s); akar.add(pg);
  const pang = bola(.15, st.celana ? bawah : atas, 14, 10); pang.scale.set(1.0, .7, .68); pang.position.y = -.06; pg.add(pang);
  const badan = new THREE.Group(); pg.add(badan);
  // Pria tegap: dada dan bahu lebih lebar, pinggang tetap ramping.
  const dada = .19 + tegap * .025, bahuX = .19 + tegap * .03;
  badan.add(bubut([[.001, -.02], [.155, -.02], [.15, .1], [.148, .2], [dada - .015, .32], [dada, .42], [dada - .005, .48], [.15, .53], [.05, .56], [.001, .56]], atas, 1.18 + tegap * .06, .74));
  for (const sx of [-1, 1]) { const b = bola(.058 + tegap * .006, atas, 12, 10); b.position.set(sx * bahuX, .455, 0); badan.add(b); }
  // Jubah lurus jatuh sampai mata kaki; gamis wanita lebih longgar melebar ke bawah.
  const ujung = st.hijab
    ? bubut([[.001, .1], [.15, .1], [.156, 0], [.18, -.12], [.21, -.4], [.25, -st.ujung]], halusB(st.atas, true), 1.18, .86)
    : bubut([[.001, .1], [.15, .1], [.157, 0], [.168, -.2], [.178, -.5], [.19, -st.ujung]], halusB(st.atas, true), 1.2 + tegap * .04, .8);
  pg.add(ujung);
  if (pria) { const k = kapsul(.01, .16, halusB('#B8AE9F'), .42, 6); k.position.z = .14; badan.add(k); }
  const leher = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .09, 10), kulit); leher.position.y = .58; badan.add(leher);
  const kpl = new THREE.Group(); kpl.position.y = BADAN + .06; badan.add(kpl);
  const kepala = bola(.105, kulit); kepala.scale.set(.95, 1.14, 1.04); kepala.position.set(0, .12, .005); kpl.add(kepala);
  if (st.sorban) {
    // Sorban: lilitan kain bertumpuk di kepala + ekor kain menjulur di belakang.
    const sb = halusB(st.sorban);
    const dasar = new THREE.Mesh(new THREE.CylinderGeometry(.112, .118, .1, 18), sb); dasar.position.set(0, .2, -.008); dasar.castShadow = true; kpl.add(dasar);
    for (let i = 0; i < 3; i++) {
      const l = new THREE.Mesh(new THREE.TorusGeometry(.108 - i * .012, .026, 8, 20), sb);
      l.rotation.x = Math.PI / 2 + (i - 1) * .12; l.rotation.z = i * .3; l.position.set(0, .17 + i * .032, -.008); l.castShadow = true; kpl.add(l);
    }
    const atap = bola(.098, sb, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); atap.scale.y = .55; atap.position.set(0, .225, -.008); kpl.add(atap);
    if (st.ekor) { const e = new THREE.Mesh(new THREE.BoxGeometry(.07, .26, .012), sb); e.position.set(.03, .04, -.12); e.rotation.x = .12; e.castShadow = true; kpl.add(e); }
  }
  if (st.rambut) { const r = bola(.109, halusB(st.rambut), 16, 8, 0, Math.PI * 2, 0, Math.PI * .5); r.scale.set(.97, 1.18, 1.08); r.position.set(0, .125, -.01); r.rotation.x = -.35; kpl.add(r); }
  if (st.hijab) {
    const hj = halusB(st.hijab, true);
    // Bercadar: kepala tertutup penuh, hanya celah tipis setinggi mata (tanpa mata digambar).
    const tudung = st.cadar ? bola(.124, hj, 20, 14) : bola(.124, hj, 20, 14, Math.PI / 2 + .72, Math.PI * 2 - 1.44, 0, Math.PI * .8);
    tudung.scale.set(.98, 1.13, 1.06); tudung.position.set(0, .12, 0); kpl.add(tudung);
    if (st.cadar) { const celah = bola(.1245, kulit, 20, 3, Math.PI / 2 - .5, 1, 1.22, .16); celah.scale.set(.98, 1.13, 1.06); celah.position.set(0, .12, 0); kpl.add(celah); }
    else { const dahi = bola(.125, hj, 20, 6, 0, Math.PI * 2, 0, .62); dahi.scale.set(.98, 1.13, 1.06); dahi.position.set(0, .12, 0); kpl.add(dahi); }
    // Hijab panjang: menjulur dari kepala, menutup bahu, lengan dan dada sampai sejajar telapak tangan.
    const kain = bubut([[.075, .66], [.1, .61], [.17, .56], [.25, .48], [.29, .34], [.305, .15], [.31, -.02], [.31, -.07]], hj, 1.12, .94, 22); badan.add(kain);
  }
  const tungkai = (sisi: number) => {
    const paha = new THREE.Group(); paha.position.set(sisi * .085, -.02, 0); pg.add(paha);
    paha.add(kapsul(.078, PAHA - .1, st.celana ? bawah : atas, -PAHA / 2));
    const betis = new THREE.Group(); betis.position.y = -PAHA; paha.add(betis);
    betis.add(kapsul(.062, BETIS - .08, st.celana ? bawah : st.hijab ? atas : kulit, -BETIS / 2 + .01));
    const sp = kapsul(.045, .13, alas, 0, 10); sp.rotation.x = Math.PI / 2; sp.position.set(0, -BETIS + .02, .055); sp.scale.set(1.1, 1, .7); betis.add(sp);
    return { paha, betis };
  };
  const lengan = (sisi: number) => {
    const bahu = new THREE.Group(); bahu.position.set(sisi * (bahuX + .015), BADAN - .08, 0); badan.add(bahu);
    bahu.add(kapsul(.052 + tegap * .006, LENGAN - .06, atas, -LENGAN / 2));
    const siku = new THREE.Group(); siku.position.y = -LENGAN; bahu.add(siku);
    siku.add(kapsul(.045 + tegap * .005, BAWAH - .07, atas, -BAWAH / 2 + .01));
    const tg = bola(.042, kulit, 12, 10); tg.scale.set(.75, 1.35, .5); tg.position.y = -BAWAH - .03; siku.add(tg);
    return { bahu, siku };
  };
  const kL = tungkai(1), kR = tungkai(-1), aL = lengan(1), aR = lengan(-1);
  const pasang = (q: Pose) => {
    pg.position.set(0, PINGGUL + q.y, q.z);
    // Pria tegap: dada sedikit dibusungkan saat berdiri.
    badan.rotation.x = q.tulang - tegap * .03; kpl.rotation.x = q.kepala + tegap * .03;
    kL.paha.rotation.x = q.pL; kR.paha.rotation.x = q.pR; kL.betis.rotation.x = q.lL; kR.betis.rotation.x = q.lR;
    // Kain bawah ikut paha separuh jalan dan memendek saat duduk supaya tidak menembus kaki.
    const rata = (q.pL + q.pR) / 2;
    // Kain panjang tidak boleh menembus lantai: dipendekkan sesuai tinggi pinggul dari tanah.
    const tinggi = PINGGUL + q.y, muat = Math.min(1, Math.max(.22, (tinggi - .06) / (st.ujung + .02)));
    ujung.rotation.x = rata * .55; ujung.scale.y = Math.min(muat, 1 - Math.min(.6, Math.abs(rata) * .38));
    aL.bahu.rotation.set(q.bL[0], 0, q.bL[1]); aR.bahu.rotation.set(q.bR[0], 0, -q.bR[1]);
    aL.siku.rotation.x = -q.sL; aR.siku.rotation.x = -q.sR;
  };
  pasang(POSE.berdiri);
  akar.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { akar, pasang };
}

/** Tokoh siap pakai: rig + fungsi gerak(t). Untuk klip berjalan, tokoh bergerak dari posisi awal ke `ke` sepanjang segmen. */
export function tokohHidup(p: Pal, klip: Klip, x: number, z: number, opsi: { s?: number; putar?: number; benih?: number; ke?: [number, number]; busana?: Busana } = {}) {
  const b = opsi.benih ?? 0, bs = opsi.busana ?? BUSANA_PRIA[Math.abs(Math.round(b * 7)) % 3];
  const r = buatRig(p, bs, (opsi.s ?? 1) * (bs === 'anak' || bs === 'anakPutri' ? .62 : 1));
  r.akar.position.set(x, 0, z); r.akar.rotation.y = opsi.putar ?? 0;
  const gerak = (t: number, u: number) => {
    r.pasang(poseKlip(klip, t, b));
    if (klip === 'berjalan' && opsi.ke) { r.akar.position.x = lerp(x, opsi.ke[0], u); r.akar.position.z = lerp(z, opsi.ke[1], u); }
  };
  gerak(0, 0);
  return { obj: r.akar, gerak };
}
