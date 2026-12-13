// Lafaz 3D untuk template three.js. Huruf Arab dibentuk browser (font Amiri) di kanvas, lalu:
// - lafazTimbul: permukaan timbul halus (tinggi dari kanvas yang dikaburkan) + lapisan sisi bertumpuk → glossy.
// - lafazPixel : kanvas resolusi rendah dibuat biner (tepi piksel tajam) lalu ditumpuk berlapis → balok pixel-art.
import * as THREE from 'three';
import { JenisLafaz, kanvasLafaz } from './lafaz';

const RASIO = 1.5;

function alfaTex(c: HTMLCanvasElement, tajam = false) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (tajam) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  return t;
}

/** Lafaz timbul mengilap. lebar dalam satuan dunia; depan & sisi = bahan (dikloning, diberi alphaMap). */
export function lafazTimbul(j: JenisLafaz, lebar: number, depan: THREE.MeshPhysicalMaterial, sisi: THREE.Material, tebal = .16, timbul = .12) {
  const T = 360, tajam = kanvasLafaz(j, T), W = tajam.width;
  const kabur = document.createElement('canvas'); kabur.width = W; kabur.height = T;
  const gk = kabur.getContext('2d')!; gk.filter = 'blur(7px)'; gk.drawImage(tajam, 0, 0);
  const data = gk.getImageData(0, 0, W, T).data, tinggi = lebar / RASIO;
  const geo = new THREE.PlaneGeometry(lebar, tinggi, 300, 200), pos = geo.getAttribute('position') as THREE.BufferAttribute, uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = Math.min(W - 1, Math.round(uv.getX(i) * (W - 1))), py = Math.min(T - 1, Math.round((1 - uv.getY(i)) * (T - 1)));
    const a = data[(py * W + px) * 4 + 3] / 255;
    pos.setZ(i, timbul * Math.pow(Math.min(1, a * 1.5), .55));
  }
  geo.computeVertexNormals();
  const am = alfaTex(tajam), gr = new THREE.Group();
  const mDepan = depan.clone(); mDepan.alphaMap = am; mDepan.alphaTest = .5; mDepan.transparent = false;
  gr.add(new THREE.Mesh(geo, mDepan));
  const datar = new THREE.PlaneGeometry(lebar, tinggi), n = 10;
  for (let k = 1; k <= n; k++) {
    const ms = (sisi as THREE.MeshStandardMaterial).clone(); ms.alphaMap = am; ms.alphaTest = .5; ms.transparent = false;
    const l = new THREE.Mesh(datar, ms); l.position.z = -tebal * k / n; gr.add(l);
  }
  return gr;
}

/** Lafaz balok pixel-art: kanvas kecil biner, ditumpuk berlapis (depan terang menyala, sisi lebih gelap). */
export function lafazPixel(j: JenisLafaz, lebar: number, warnaDepan: string, warnaSisi: string, tebal = .3, tinggiPx = 120) {
  const buat = (warna: string) => {
    const c = kanvasLafaz(j, tinggiPx, warna), g = c.getContext('2d')!, img = g.getImageData(0, 0, c.width, c.height);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 110 ? 255 : 0;
    g.putImageData(img, 0, 0); return alfaTex(c, true);
  };
  const tDepan = buat(warnaDepan), tSisi = buat(warnaSisi), geo = new THREE.PlaneGeometry(lebar, lebar / RASIO), gr = new THREE.Group(), n = 12;
  const mDepan = new THREE.MeshBasicMaterial({ map: tDepan, alphaTest: .5 });
  const mSisi = new THREE.MeshLambertMaterial({ map: tSisi, alphaTest: .5 });
  gr.add(new THREE.Mesh(geo, mDepan));
  for (let k = 1; k <= n; k++) { const l = new THREE.Mesh(geo, mSisi); l.position.z = -tebal * k / n; gr.add(l); }
  return gr;
}
