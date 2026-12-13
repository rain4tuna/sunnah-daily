// Lafaz Allah & Muhammad ﷺ: segmen yang narasinya menyebut Allah memakai adegan lafaz "الله جل جلاله",
// segmen yang menyebut Nabi/Rasulullah/Muhammad ﷺ memakai lafaz "محمد ﷺ" (pengganti gambar hati/lentera).
// Bila keduanya disebut, yang disebut lebih dulu yang dipakai. Dipakai template Pixel, Sketsa, Glossy.
import type { SegLemo } from './umum';

export type JenisLafaz = 'allah' | 'muhammad';
const RE_ALLAH = /\ballah\b|\brabb\b|ﷻ/i;
const RE_NABI = /ﷺ|\brasulullah\b|\bnabi\b|\bmuhammad\b/i;

export function jenisLafaz(s: SegLemo): JenisLafaz | null {
  const teks = [s.narasi, (s as any).ucap, s.judul, s.label].filter(Boolean).join(' ');
  const a = teks.search(RE_ALLAH), n = teks.search(RE_NABI);
  if (a < 0 && n < 0) return null;
  if (a < 0) return 'muhammad';
  if (n < 0) return 'allah';
  return a <= n ? 'allah' : 'muhammad';
}
/** Ilustrasi yang dipakai template: lafaz menggantikan ilustrasi storyboard; segmen tanpa ilustrasi (dalil) tetap. */
export function ilustrasiSegmen(s: SegLemo): string | undefined {
  if (!s.ilustrasi) return undefined;
  const j = jenisLafaz(s);
  return j ? 'lafaz_' + j : s.ilustrasi;
}

export const LAFAZ: Record<JenisLafaz, { utama: string; bawah: string }> = {
  allah: { utama: 'الله', bawah: 'جَلَّ جَلَالُهُ' },
  muhammad: { utama: 'محمد', bawah: 'ﷺ' },
};

/** Kanvas lafaz (teks Amiri, warna padat di atas transparan). tinggi = tinggi kanvas dalam piksel. */
export function kanvasLafaz(j: JenisLafaz, tinggi: number, warna = '#FFFFFF', lebarRasio = 1.5) {
  const L = LAFAZ[j], c = document.createElement('canvas'); c.height = tinggi; c.width = Math.round(tinggi * lebarRasio);
  const g = c.getContext('2d')!; g.fillStyle = warna; g.textAlign = 'center'; g.direction = 'rtl'; g.textBaseline = 'alphabetic';
  g.font = `400 ${Math.round(tinggi * (j === 'allah' ? .62 : .44))}px Amiri`;
  g.fillText(L.utama, c.width / 2, tinggi * (j === 'allah' ? .6 : .55));
  g.font = `400 ${Math.round(tinggi * (j === 'allah' ? .17 : .26))}px Amiri`;
  g.fillText(L.bawah, c.width / 2, tinggi * (j === 'allah' ? .88 : .9));
  return c;
}
