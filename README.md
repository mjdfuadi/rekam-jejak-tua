# Tutur — cerita yang diwariskan

Tutur adalah prototipe arsip suara lintas generasi. Eyang merekam kisah hidupnya dengan suara; anak dan cucu mendengarkan, mengirim pertanyaan, melengkapi tahun kejadian, dan menuliskan pelajaran hidup yang kemudian diperiksa Eyang.

Prototipe ini dirancang untuk **demo di depan audiens**: layar presentasi menampilkan dua kode QR, penonton memindainya dengan ponsel, dan langsung masuk ke ruang keluarga acak.

## Alur demo

1. Buka **`/?view=layar`** di laptop/proyektor → **layar presentasi** dengan dua QR (layar ini tidak ditautkan dari ponsel peserta):
   - **Eyang** → `/?role=eyang`
   - **Keluarga** → `/?role=keluarga` (lalu memilih *Saya anak* / *Saya cucu*)
2. Setiap ponsel yang memindai melihat **splash tulisan tangan** "Tutur", lalu layar selamat datang (nama sudah terisi, cukup ketuk **Masuk**).
3. Alamat utama `/` tanpa QR juga membuka layar selamat datang, dengan pilihan Eyang / anak / cucu. Pengguna dipasangkan otomatis ke ruang keluarga (maks. 1 Eyang, 2 anak, 2 cucu per keluarga).
4. Layar presentasi menampilkan statistik dan **cerita yang baru masuk** secara langsung (diperbarui tiap 5 detik).

| Eyang | Keluarga (anak & cucu) |
| --- | --- |
| **Beranda** – mulai bercerita, pertanyaan yang menunggu | **Beranda** – tanya Eyang, status pertanyaanmu, cerita terbaru |
| **Linimasa** – cerita per dekade, isi masa yang kosong | **Linimasa** – lengkapi/ubah tahun, minta Eyang bercerita |
| **Pelajaran** – periksa ringkasan keluarga, *Sudah benar* / *Perbaiki* | **Pelajaran** – tulis pelajaran satu kalimat, dengar koreksi Eyang |
| **Tanya** – jawab pertanyaan anak & cucu dengan suara | **Keluarga** – pohon keluarga & undangan QR |

## Menjalankan secara lokal

```bash
npm install
npm run dev
```

Buat `.env.local`:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

### Database (wajib, sekali saja)

Jalankan [`supabase/migrations/001_tutur_story_metadata.sql`](supabase/migrations/001_tutur_story_metadata.sql) di **Supabase Dashboard → SQL Editor**. Migrasi ini menambah kolom `event_year`, `tag`, `summary`, dan `summary_confirmed` pada tabel `voice_stories` untuk Linimasa dan Pelajaran hidup.

Tabel yang dipakai: `families`, `participants`, `voice_stories`, dan bucket storage publik `voice-notes`.

## Hari demo: wajib HTTPS

Browser ponsel hanya mengizinkan mikrofon di **HTTPS**, jadi `npm run dev -- --host` lewat Wi-Fi lokal tidak bisa merekam. Deploy ke Vercel atau Netlify (gratis), isi dua variabel Supabase di atas sebagai environment variable, lalu buka layar presentasi (`/?view=layar`) dari URL tersebut. QR otomatis memakai alamat situs yang sedang dibuka.

Jika mikrofon tetap tidak tersedia, setiap layar rekam punya tombol **Gunakan simulasi suara (demo)**.

## Pohon Tutur (layar proyektor)

Tombol **Lihat Pohon Tutur** di layar presentasi (atau `/?view=pohon`) membuka pohon 3D semua keluarga. Klik nama keluarga di daftar kanan, atau nama siapa pun di pohon, untuk membuka **isi keluarga**: silsilah (Eyang → anak → cucu) dan semua rekamannya, yang bisa langsung diputar. Rekaman yang masuk selama layar terbuka ditandai **Baru** dan muncul sebagai notifikasi.

## Reset data demo (khusus admin)

Menghapus keluarga beserta anggota, cerita, dan file suaranya. Jalankan dari laptop admin:

1. Ambil kunci rahasia di **Supabase → Project Settings → API Keys** (*secret* / *service_role*), lalu tambahkan ke `.env.local`:
   ```
   SUPABASE_SERVICE_ROLE_KEY=...
   ```
   Tanpa awalan `VITE_`, jadi kunci ini tidak pernah ikut ke aplikasi. Jangan masukkan ke Vercel/Netlify.
2. Jalankan:
   ```bash
   npm run admin:reset -- --dry-run   # lihat dulu apa yang akan dihapus
   npm run admin:reset                # hapus semua (ketik HAPUS untuk konfirmasi)
   npm run admin:reset -- --keep 3    # simpan 3 keluarga terbaru, hapus sisanya
   ```

Ponsel yang keluarganya terhapus otomatis kembali ke layar masuk.

## Struktur

- `src/App.tsx` – splash, layar presentasi, selamat datang, dan pemilihan aplikasi per peran
- `src/pages/EyangHome.tsx`, `src/pages/eyang/` – aplikasi Eyang
- `src/pages/FamilyFeed.tsx`, `src/pages/keluarga/` – aplikasi anak & cucu
- `src/components/tutur/` – komponen bersama (rekam, linimasa, pelajaran, pohon keluarga, splash, UI jurnal)
- `src/lib/matchmaker.ts` – akses Supabase (bergabung, unggah suara, ubah tahun/pelajaran)
- `src/lib/tuturContent.ts` – topik, nilai hidup, dekade, dan pembantu format

Splash memakai [Vara.js](https://github.com/akzhy/Vara) dengan font *Satisfy* (Apache 2.0) yang disimpan lokal di `public/fonts/`.
