// Deteksi render tanpa kartu grafis (runner GitHub: SwiftShader). Template WebGL lalu memakai mode ringan
// (resolusi 3D lebih kecil, tanpa MSAA) supaya muat dalam batas waktu job; di mesin ber-GPU kualitas penuh.
import * as THREE from 'three';

export function tanpaGPU(r: THREE.WebGLRenderer) {
  const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const nama = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  return /swiftshader|llvmpipe|software/i.test(nama);
}
