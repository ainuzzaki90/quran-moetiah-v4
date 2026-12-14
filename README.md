# Moetiah Quran App v2

Aplikasi manajemen setoran, presensi, statistik, progress, dan rapor tahfidz
Al-Qur'an untuk **SMP Islam Moetiah**. Dibangun ulang dari nol menggantikan
backend Google Sheets + Apps Script, dengan fitur yang sama persis:

- Role: **admin**, **penyimak**, **santri**, **tamu**
- Setoran metode Ummi (per halaman) & hafalan Al-Qur'an (per surah/ayat),
  lengkap dengan rubrik penilaian dan predikat otomatis
- Presensi per kelas/penyimak
- Statistik (harian/pekanan/bulanan) + peringkat santri
- Progress siswa (tren nilai & kehadiran)
- Rekap & rapor bulanan berbasis tahun ajaran (Juli–Juni)
- Mushaf Digital 604 halaman (standar Madinah) via api.alquran.cloud
- Manajemen data siswa, kelas, dan pengguna
- Tema, logo, dan teks copyright sama persis dengan versi lama

**Stack:** Next.js 14 (App Router + API Routes) · Supabase (Postgres) · Vercel

---

## 1. Setup Supabase

1. Buka [supabase.com](https://supabase.com) → project Anda (atau buat baru).
2. Masuk ke **SQL Editor** → **New query**.
3. Copy-paste seluruh isi file `supabase/schema.sql` → **Run**.
   Ini akan membuat semua tabel (`users`, `kelas`, `santri`, `setoran`,
   `presensi`, `penyimak_santri`, `sessions`, `login_attempts`) beserta index
   dan RLS.
4. Buka **Project Settings → API**, catat:
   - `Project URL` → jadi `SUPABASE_URL`
   - `service_role` key (bukan `anon` key!) → jadi `SUPABASE_SERVICE_ROLE_KEY`

> Kenapa `service_role`, bukan `anon`? Karena semua akses data lewat API
> route Next.js (server-side) — persis seperti Apps Script dulu yang jadi
> satu-satunya pintu masuk ke Google Sheets. RLS diaktifkan tanpa policy
> publik supaya key `anon` di browser tidak bisa baca/tulis apa pun langsung.

## 2. Setup lokal & buat akun admin

```bash
npm install
cp .env.example .env.local
# edit .env.local, isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY

node --env-file=.env.local scripts/seed.mjs
```

Ini membuat akun admin default:
- **username:** `admin`
- **password:** `admin123`

Segera login dan ganti password ini lewat menu **Pengguna**.

Jalankan lokal untuk mencoba:

```bash
npm run dev
# buka http://localhost:3000
```

## 3. Push ke GitHub

```bash
git init
git add .
git commit -m "Moetiah Quran App v2 - initial build"
git branch -M main
git remote add origin https://github.com/<username-anda>/moetiah-quran-app-v2.git
git push -u origin main
```

(`.env.local` sudah otomatis diabaikan lewat `.gitignore` — kredensial
Supabase tidak akan ikut ter-commit.)

## 4. Deploy ke Vercel

1. Buka [vercel.com](https://vercel.com) → **Add New → Project**.
2. Import repo GitHub `moetiah-quran-app-v2` yang barusan di-push.
3. Di bagian **Environment Variables**, tambahkan:
   - `SUPABASE_URL` = (Project URL dari langkah 1)
   - `SUPABASE_SERVICE_ROLE_KEY` = (service_role key dari langkah 1)
4. Klik **Deploy**.
5. Setelah selesai, buka domain Vercel yang diberikan (atau hubungkan
   domain kustom seperti `quran-moetiah.my.id` lewat **Settings → Domains**).

Setiap kali Anda `git push` ke `main`, Vercel otomatis build & deploy ulang.

## 5. Struktur proyek

```
src/
  app/
    page.tsx              # entry point (render AppShell)
    layout.tsx             # <html>, font, metadata
    globals.css             # tema (disalin persis dari versi lama)
    api/                    # seluruh backend (pengganti Code.gs)
      auth/login, auth/logout
      santri, santri/[id]
      kelas, kelas/[id]
      users, users/[id]
      setoran, setoran/[id]
      presensi, presensi/rekap
      statistik
      rekap
      progress
      dashboard
      penyimak-santri
  components/
    AppShell.tsx            # state utama (login, sidebar, switch view)
    Login.tsx, Sidebar.tsx, Topbar.tsx
    views/                   # satu file per menu
  lib/
    supabase.ts              # koneksi Supabase (server-only)
    auth.ts                   # login, sesi, bcrypt, proteksi brute-force
    helpers.ts                 # predikat, rubrik Ummi, tahun ajaran, dll
    relations.ts                # relasi penyimak <-> santri
    api-client.ts                 # fetch wrapper sisi frontend
    menu.ts                        # daftar menu per role
supabase/
  schema.sql                       # skema database lengkap
scripts/
  seed.mjs                          # buat akun admin default
```

## 6. Catatan migrasi dari Apps Script

- Semua nama _action_ dari `Router.gs` lama dipetakan 1:1 ke API route di
  atas — logika bisnis (predikat, capaian terakhir, tahun ajaran, rubrik
  Ummi, statistik, rekap) dipindah langsung dari `Helpers.gs` /
  `Actions_*.gs` ke `src/lib/helpers.ts` dan masing-masing route.
- `CacheService` (proteksi brute-force login) diganti tabel `login_attempts`.
- Sheet `Sessions` diganti tabel `sessions` di Postgres (token = UUID,
  masa berlaku 8 jam, sama seperti sebelumnya).
- Password lama (jika ada) tidak ikut dimigrasikan otomatis — ini
  pembangunan dari nol sesuai permintaan, bukan migrasi data. Buat ulang
  akun pengguna lewat menu **Pengguna** setelah login sebagai admin.
- Logo, ikon PWA, tema warna (navy-gold), font Amiri, dan teks footer
  copyright disalin persis dari repo `ainuzzaki90/quran-moetiah`.

---

© {TAHUN} SMP Islam Moetiah — dikembangkan oleh Abdal Ainuz Zaki, B.A.

## Update: Halaqah Pagi & Halaqah Malam
Jalankan `supabase/migration-halaqah.sql` di Supabase SQL Editor **sekali** sebelum memakai versi ini.
Data lama otomatis masuk ke "Halaqah Pagi". Admin mengatur halaqah di menu "Data Halaqah" dan guru
pengampu per halaqah di "Pengguna -> Siswa Binaan".

## Update: Urutan Hafalan di Statistik
Jalankan `supabase/migration-hafalan-awal.sql` di Supabase SQL Editor sekali sebelum memakai versi ini.

## Update: Penilaian 4 Aspek, Pengaturan Bobot, Poin Prestasi
Jalankan `supabase/migration-penilaian-poin.sql` di Supabase SQL Editor sekali sebelum memakai versi ini.

## Update: Kecepatan
File `vercel.json` mengatur server Vercel di region Singapura (sin1). Pastikan region project Supabase
juga Singapore (Supabase -> Project Settings -> General). Jika berbeda, ubah "regions" di vercel.json.

## Pembaruan: Kenaikan Jilid Ummi + Statistik Dashboard
1. Jalankan `supabase/migration-kenaikan-jilid.sql` sekali di Supabase SQL Editor (New query -> Run).
2. Menu baru **Kenaikan Jilid Ummi**; jumlah halaman tiap jilid & syarat siap ujian diatur di **Pengaturan Penilaian**.
3. Dashboard kini memuat statistik (kartu ringkas, grafik, daftar tindakan, papan prestasi, perbandingan guru untuk admin).

## Mushaf Digital (15 baris, gaya Madinah)
- Data mushaf dibundel di `public/mushaf/mushaf-data.json` + font KFGQPC Uthmanic Hafs (tanpa SQL, tanpa API eksternal).
- Fitur: perbesar (🔍), terakhir dibaca, lompat surah/juz, sorotan ayat setoran ("Lihat di Mushaf" di Setoran & Progress), Peta Hafalan 604 halaman.
- Sumber teks: @quran.ws/text (CC-BY-4.0); font KFGQPC. Batas halaman mengikuti dataset; 25 halaman berbeda dari tabel quran-meta yang dipakai poin/peta.
- Batas halaman Mushaf, poin, dan Peta Hafalan kini memakai satu sumber (sudah dicek dengan mushaf cetak hal. 597).
- Regenerasi data: `node scripts/build-mushaf-data.mjs`.

## Setoran + Mushaf berdampingan
- Di halaman Setoran, panel mushaf muncul saat siswa dipilih dan jenis Hafalan Baru / Murojaah / Tilawah dicentang (tidak muncul untuk Penilaian Metode Ummi saja).
- Laptop: form di kiri, mushaf di kanan. HP: tab "Form" / "Mushaf" (isian tidak hilang saat berpindah tab).
- Ketuk ayat awal lalu ayat akhir -> mengisi Surah/Ayat Awal & Akhir di form; isian manual tetap bisa, dan mushaf mengikuti perubahan form.
- Posisi awal mushaf = surah terakhir siswa (atau An-Nas jika belum ada). Tanpa SQL baru.

## Audio murottal
- Audio diputar per ayat (streaming) dari EveryAyah (cadangan: Islamic Network); file audio tidak disimpan di aplikasi, butuh internet.
- Menu Mushaf Digital: putar/jeda/berhenti, qari (Alafasy, Al-Husary Muallim), ulang ayat 1/3/5/10x, ulang rentang sorotan, kecepatan 0.75/1/1.25x; ayat yang dibaca tersorot hijau dan halaman membalik otomatis.
- Halaman Setoran (panel mushaf): hanya tombol putar/jeda/berhenti (memutar rentang yang dipilih).
- Kode: src/lib/ayah-audio.ts (daftar qari & alamat sumber ada di QARIS). Tanpa SQL.

## Tampilan HP/tablet
- Header selalu menampilkan nama akun + peran (nama panjang dibungkus 2 baris).
- Tabel yang tidak muat di lebarnya otomatis tampil sebagai kartu (judul kolom di kiri, isi di kanan) — lihat `src/components/TableLabels.tsx` dan CSS `.tf-cards`. Di atas tiap tabel (4 kolom ke atas) ada pilihan "☰ Kartu | ▦ Tabel" (satu pilihan untuk semua tabel, diingat per perangkat di localStorage `mq_table_view`; belum memilih = otomatis). Mode Kartu punya kotak "Urutkan"; mode Tabel bisa digeser dengan kolom nama menempel di kiri.

## Audit Log (versi ringan, admin saja)
- Menu "Audit Log": mencatat setoran (tambah/ubah/hapus, dengan nilai lama→baru), kenaikan jilid (catat/batal), perubahan Pengaturan Penilaian, dan akun pengguna (tambah/ubah/reset password/hapus). Password tidak pernah dicatat.
- Filter tanggal, pelaku, jenis aksi, dan pencarian siswa; ekspor Excel; catatan > 12 bulan dihapus otomatis saat admin membuka menu.
- WAJIB jalankan sekali `supabase/migration-audit-log.sql` di Supabase SQL Editor. Sebelum SQL dijalankan, aplikasi tetap normal (pencatatan dilewati diam-diam).
- Perbaikan keamanan: mengubah setoran (PUT) kini hanya untuk admin/penyimak.

## Mushaf Digital: navigasi (13 Nov 2026)
- Bilah navigasi bawah yang menempel (‹ Sebelumnya · ▶/⏸ · Hal./Juz · Berikutnya ›); pindah halaman otomatis kembali ke awal halaman.
- Pengaturan audio dilipat (tombol ⚙ Audio), petunjuk di tombol ℹ️.
- Geser jari di HP (kanan = berikutnya, kiri = sebelumnya; nonaktif saat diperbesar).
- Cari ayat (mis. 2:255), tombol "↩ Terakhir dibaca", nama surah di bawah halaman.

### Navigasi halaman Mushaf (pengganti bilah bawah)
Bilah bawah dihapus. Diganti tombol bulat ‹ › melayang (laptop: tengah kiri-kanan layar; HP: pojok bawah, transparan). Tidak tampil di mode Setoran (tertanam). Bisa dimatikan lewat ℹ️ → "Tombol ‹ › melayang" (tersimpan per perangkat, kunci `navbtn`).

### Pencarian terpadu Mushaf (13 Nov 2026)
Kolom "Cari" di Mushaf Digital menerima: `2:255`, nama surah (`baqarah`, `kahfi`, `yaasiin`, `surat yusuf`), nama + ayat (`baqarah 255`), `ayat kursi`, `3 qul`, `juz 29`, `h 582`, dan kata/kalimat Arab (`بنعمة ربك`, dengan/tanpa harakat). Logika di `src/lib/mushaf-search.ts` (indeks dibuat dari data mushaf di peramban, tanpa data tambahan). Pencarian Arab mengabaikan harakat, alif, dan perbedaan ة/ه, ى/ي, serta ejaan Utsmani وٰ (mis. الصلاة cocok dengan الصلوة).

### Sesi login (14 Nov 2026)
- Sesi diperpanjang otomatis selama pengguna aktif (sliding, 8 jam sejak aktivitas terakhir; `perpanjang()` di `src/lib/auth.ts`). Peramban memanggil `GET /api/auth/ping` berkala saat aktif.
- Banner "Sesi akan berakhir dalam N menit" (5 menit sebelum habis) dengan tombol Perpanjang.
- Saat sesi habis, permintaan yang gagal (401) ditahan, muncul jendela "Sesi Anda sudah berakhir" (isi password), lalu permintaan diulang otomatis; isian form tidak hilang (`src/components/SessionGuard.tsx`, `src/lib/api-client.ts`). Tombol Keluar di jendela itu membawa ke halaman login dengan pesan ramah.
- Login punya centang "Ingat saya selama 30 hari" (sesi 30 hari, juga diperpanjang saat aktif). Tanpa SQL baru.
- Dashboard: filter Halaqah dan Periode disejajarkan (`.tf-dash-filters`), lebar sama dengan kolom kartu.

### Rapor: layout & margin (28 Nov 2026)
- Isi rapor berlebar 180mm (680px). Margin: atas 12mm, samping 15mm, bawah 14mm (+ruang footer). Cetak browser memakai `@page`; PDF memakai margin di `src/lib/pdf-export.ts`. Tidak ada lagi padding di `.tf-rapor-a4`.
- Rapor dibagi menjadi bagian (`<section class="rp-block">`) yang tidak pernah terpotong di tengah. Bila lebih dari 1 halaman, halaman dipotong di batas antarbagian; "Catatan + Tanda Tangan" (`.rp-end`) selalu satu kesatuan. Footer per halaman (dengan "Halaman x dari y") digambar oleh jsPDF.
- Tanda tangan: Orang Tua/Wali | Kepala Sekolah | satu kolom per guru pengampu (dari Ringkasan per Halaqah; guru yang sama di 2 halaqah digabung jadi satu kolom).
- Nama kepala sekolah disimpan di tabel `pengaturan` (kunci `kepala_sekolah`), diubah admin di menu Pengaturan Penilaian → "Rapor — Tanda Tangan". Tanpa SQL baru; bawaan: Farid Misbahul Fikri, S.Pd., M.Pd., Gr.
- Tombol Print kini memasang rapor sebagai `.tf-rapor-print` (hanya itu yang dicetak) dan membersihkan setelah `afterprint`.

## Rapor — judul, periode & tanda tangan (revisi)
- Judul hanya "Tahun Ajaran XXXX/XXXX"; kolom identitas "Periode" hanya "Semester Ganjil/Genap" (dihitung dari bulan akhir periode, jadi rentang lintas semester ikut semester terakhir).
- Tanggal "Blora, ..." kini rata tengah tepat di atas kolom tanda tangan guru (1 guru: di atas kolom itu; 2 guru: di tengah kedua kolom). Kalimat catatan guru tetap menyebut rentang bulan sebenarnya.
