# Rancangan: rotasi style Lemo di bot (gelombang 1)

## Tujuan

Setiap video bot memakai satu style Lemo, bergiliran: 1 video 1 style. Setelah style terakhir, bot kembali ke style pertama. Daftar style bertambah tiap gelombang (lihat `lemo-contoh/saringan-style.md`). Gelombang 1 berisi 3 style yang contohnya sudah ada: Emas (Gilded Illumination), Piktogram (Pictogram Motion), dan Lentera (Paper-cut Lightbox).

## Aturan yang tetap berlaku

- Tanpa musik; efek suara halus boleh.
- Tanpa wajah.
- Tanpa penggambaran Nabi ﷺ, para nabi, sahabat, maupun malaikat.
- Isi tetap dari storyboard yang sudah lolos cek dalil.
- Suara tetap Gemini TTS yang sama.

## Pendekatan yang dipertimbangkan

1. **Halaman canvas Lemo, dirender dengan alat render Lemo (Puppeteer + ffmpeg) di GitHub Actions.**
   - Kelebihan: persis seperti contoh.
   - Kekurangan: menambah jalur render kedua di samping Remotion, plus alat dan dependensi baru di workflow.
2. **(Dipilih) Style Lemo sebagai komposisi Remotion yang menggambar ke `<canvas>`.**
   - Kelebihan:
     - Bot sudah punya jalur Remotion yang matang: render per potongan dengan percobaan ulang, susun audio + SFX, cuplikan, dan encode aman untuk IG/YT/FB.
     - Style baru cukup berupa satu modul gambar `gambar(ctx, t, data)` ditambah daftarnya.
   - Kekurangan: kode contoh harus dipindah ke TypeScript dan dibuat generik.
3. **Style ditulis ulang sebagai komponen React/SVG.**
   - Kekurangan: tekstur canvas (daun emas, serat kertas, cahaya tembus) jauh lebih sulit.

## Rancangan

### Isi video (generik, bukan per kisah)

Data yang dipakai adalah props yang sudah dibuat `remotion_video.susun_props`:
- `segmen[]`: `jenis`, `mulai`, `akhir`, `judul`, `label`, `narasi`, `ilustrasi`, `tokoh`, `arab`, `terjemah`, `sumber`, `derajat`, `ajakan`
- waktu ucap per segmen

Tiap style menggambar 21 kunci `ilustrasi` dari `storyboard_ikon.ILUSTRASI`: masjid, kabah, lentera, air, pintu, dan seterusnya.

Untuk menggambarnya dibuat **satu pustaka motif bersama**, `remotion/src/lemo/motif.ts`:
- berisi bentuk Path2D yang netral gaya: kubah, menara, Ka'bah, kendi, lentera, pintu, kurma, koin, hati, gua, bukit, bulan, unta, mushaf, awan, matahari, sungai, mihrab, dan figur tanpa wajah per pose `tokoh`
- tiap style "mengolah" motif itu dengan bahannya sendiri:
  - emas: tinta, pigmen, dan daun emas
  - piktogram: bentuk datar di kartu warna
  - lentera: lapisan kertas berlampu

Dengan begitu, style gelombang berikutnya cukup menulis "bahan"-nya, tidak menggambar ulang 21 adegan.

### Komposisi Remotion

`LemoEmas`, `LemoPiktogram`, `LemoLentera` didaftarkan di `Root.tsx`:
- Satu komponen `LemoKanvas` membaca frame lalu memanggil `style.gambar(ctx, t, data)`.
- Font ditanam lewat `fontdata.ts`, sama seperti font yang ada sekarang.

### Rotasi

- **Mode baru:** `GAYA=rotasi` (di `buat-video.yml`, `GAYA_TEMPLATE`).
- **State rotasi:** disimpan di `data/kisah/rotasi_gaya.json` (`urutan`, `berikut`).
  - File ini ikut ter-commit oleh langkah "Simpan hasil ekstraksi kisah" yang sudah ada.
  - Gelombang baru cukup menambah nama ke `urutan`.
- **Pencatatan:** gaya yang dipakai dicatat di data kisah (`gaya_video`) supaya render ulang konsisten.

### Pengaman

- **Fallback:** kalau render style Lemo gagal atau melewati batas waktu, video otomatis dibuat ulang dengan `motion_kaya` sehingga slot posting tidak hilang. Kejadian ini dicatat di log.
- **Urutan rotasi:** penunjuk rotasi tetap maju supaya style yang gagal tidak menahan antrean.
- **Tokoh:** figur hanya digambar bila `tokoh` terisi. `storyboard_ikon` sudah mengosongkan tokoh pada babak yang menyebut Nabi ﷺ, sahabat, atau malaikat.

### Uji sebelum aktif

1. Render ketiga style untuk 2–3 kisah berbeda di laptop, Harian maupun Sirah.
2. Uji di GitHub Actions dengan `uji=true` (tanpa posting) per style. Waktu render dan ukuran file dicek.
3. Setelah user menyetujui hasilnya, `GAYA_TEMPLATE` diganti menjadi `rotasi` di `main` (push dengan persetujuan user).

## Yang ditetapkan builder (bisa dikoreksi user)

- Rotasi berlaku untuk semua video bot, Sirah maupun Harian, karena permintaannya "1 video 1 style".
- Fallback ke `motion_kaya` bila gagal.
- Font contoh diganti font yang ditanam. Bila font asli (Uncial Antiqua, IM Fell English, Cormorant Garamond, Inter Tight, DM Mono; semuanya lisensi OFL) belum diunduh, sementara dipakai font yang sudah ada di repo.
