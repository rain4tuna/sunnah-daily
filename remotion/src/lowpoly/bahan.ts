// Bahan dasar low-poly: palet Pastel Minimalis (gaya.py), material flatShading, geometri berfaset.
import * as THREE from 'three';

export const PALET = {
  siang: {
    latar: '#F6F1E7', latar2: '#EFE8DA', sageMuda: '#E3ECE4', sage: '#7FA087', sageTua: '#5E7F68', tinta: '#3F5A45',
    redup: '#6B6358', terakota: '#D98E73', terakotaTua: '#A9563F', persik: '#F3DFD3', bangunan: '#EFE8DA', tokoh: '#3F5A45',
    cahaya: '#F3DFD3', tanah: '#E3ECE4',
  },
  malam: {
    latar: '#1F2621', latar2: '#2A322C', sageMuda: '#2F3B33', sage: '#7FA087', sageTua: '#A8C4AE', tinta: '#EDE6DA',
    redup: '#B8AE9F', terakota: '#E8A68C', terakotaTua: '#E8A68C', persik: '#3A2C26', bangunan: '#4A4540', tokoh: '#A8C4AE',
    cahaya: '#F3DFD3', tanah: '#2F3B33',
  },
} as const;
export type Tema = keyof typeof PALET;
export type Pal = (typeof PALET)[Tema];

// ---------- bahan ----------
const cacheBahan = new Map<string, THREE.Material>();
/** Bahan berbayang flat (bereaksi pada 2 lampu). */
export function bahan(warna: string) {
  const k = 's' + warna;
  if (!cacheBahan.has(k)) cacheBahan.set(k, new THREE.MeshStandardMaterial({ color: warna, flatShading: true, roughness: 1, metalness: 0 }));
  return cacheBahan.get(k)!;
}
/** Bahan bercahaya sendiri (jendela, lentera, bulan): tidak menambah lampu. */
export function nyala(warna: string) {
  const k = 'b' + warna;
  if (!cacheBahan.has(k)) cacheBahan.set(k, new THREE.MeshBasicMaterial({ color: warna }));
  return cacheBahan.get(k)!;
}

function hashV(x: number, y: number, z: number, s: number) {
  const v = Math.sin(Math.round(x * 97) * 12.9898 + Math.round(y * 97) * 78.233 + Math.round(z * 97) * 37.719 + s * 3.1) * 43758.5453;
  return v - Math.floor(v);
}
/** Geser titik sedikit (deterministik per posisi, jadi titik kembar tetap rapat) supaya permukaan berfaset. */
export function goyang<T extends THREE.BufferGeometry>(g: T, amt: number, seed = 1, sumbu: [number, number, number] = [1, 1, 1]): T {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x + (hashV(x, y, z, seed) - .5) * amt * sumbu[0], y + (hashV(y, z, x, seed + 1) - .5) * amt * sumbu[1], z + (hashV(z, x, y, seed + 2) - .5) * amt * sumbu[2]);
  }
  p.needsUpdate = true; g.computeVertexNormals();
  return g;
}
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, bayang = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = bayang; o.receiveShadow = true; return o;
}

