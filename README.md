# LearnHub: E-Learning (Track Web)

Aplikasi e-learning sederhana dengan dua peran:

- **Admin** mengelola course, lesson (materi atau soal), urutan lesson, dan video.
- **Student** menelusuri course yang sudah dipublikasikan, lalu menonton video materi dan mengerjakan soal.

Stack: **Laravel 12 · Inertia.js 2 · React 19 + TypeScript · Tailwind CSS v4 · shadcn/ui**.

Dokumen desain ada di Google Drive: **[Folder dokumen LearnHub](https://drive.google.com/drive/folders/1OpxUmIcSPQp8pjoP4eVk3DjKzLutq4CZ?usp=sharing)**

| Dokumen | Isi |
|---|---|
| LearnHub - Dokumen Desain.pdf | System design, ERD/model data, flowchart & sequence, catatan asumsi, keterbatasan |
| LearnHub - Wireframe.pdf | Wireframe 12 layar (desktop & mobile) dari halaman yang diimplementasikan |
| Folder diagram & screenshot | Diagram (PNG/SVG) dan screenshot aplikasi |

---

## Fitur

| Fitur | Ringkasan |
|---|---|
| Authentication | Login admin/student dan redirect sesuai role. `/admin/*` mengembalikan 403 untuk student. Tidak ada registrasi publik. |
| Course management | Daftar dengan pencarian, filter status, dan paginasi. Tambah, edit, hapus (soft delete), dan toggle publish. |
| Lesson management | Saat menambah lesson, admin memilih jenisnya: **Materi** (teks dan video) atau **Soal** (pilihan ganda). Keduanya tidak dicampur dalam satu lesson. Tambah (dialog), edit, hapus, dan urutkan lesson lewat drag mouse, drag keyboard, atau tombol ↑/↓. |
| Soal pilihan ganda | Di halaman edit lesson berjenis Soal, admin bisa menambah, mengedit, dan menghapus soal. Tiap soal punya 2–5 opsi dengan satu jawaban benar. Student mengerjakannya di halaman tersendiri dan langsung tahu benar atau salah. Jawaban dicek di server, jadi kunci jawaban tidak dikirim ke browser. |
| Video upload | Upload XHR dengan progress bar dan tombol batal. Status `uploading` / `ready` / `failed`, ganti video, hapus video. |
| Student view | Katalog course published, detail course, dan pemutar lesson dengan navigasi sebelumnya/berikutnya. |
| Akses video | File disimpan privat dan diputar lewat route yang dicek policy-nya. Mendukung HTTP Range, jadi video bisa di-seek. |

## Requirement

- **PHP 8.2+**, dengan ekstensi `fileinfo`, `mbstring`, `openssl`, `pdo_sqlite` (atau `pdo_mysql`), dan `zip`
- **Composer 2**
- **Node.js 20+** dan npm
- Database: **SQLite** (default, tanpa setup) atau MySQL 8

## Instalasi

```bash
git clone <url-repo> learnhub
cd learnhub

composer install
npm install

cp .env.example .env            # Windows PowerShell: Copy-Item .env.example .env
php artisan key:generate

php artisan migrate --seed      # membuat database/database.sqlite jika belum ada
npm run build
```

## Konfigurasi

### `.env`

| Variabel | Default | Keterangan |
|---|---|---|
| `APP_LOCALE` | `id` | Bahasa pesan validasi dan error |
| `DB_CONNECTION` | `sqlite` | Ganti ke `mysql`, lalu isi `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` |
| `VIDEO_DISK` | `local` | Disk penyimpanan video (`storage/app/private`) |
| `VIDEO_MAX_MB` | `500` | Batas ukuran video, dicek di browser dan di server |

### `php.ini` (penting untuk upload video)

File dikirim dalam **satu request**, jadi batas PHP harus ≥ `VIDEO_MAX_MB`:

```ini
upload_max_filesize = 512M
post_max_size = 512M
max_execution_time = 300
memory_limit = 256M
```

Cek nilainya dengan `php -i | grep -E "upload_max|post_max"`. Jika upload gagal dengan pesan "File gagal diterima server", berarti batas ini masih terlalu kecil.

> **Jangan** menjalankan `php artisan storage:link` untuk video. Video sengaja tidak punya URL publik.

## Menjalankan

```bash
composer run dev
```

Perintah ini menjalankan tiga proses sekaligus:

- `php artisan serve` di http://127.0.0.1:8000
- `php artisan schedule:work`, yang menandai upload macet sebagai `failed`
- Vite dev server

Jika aset sudah di-build dan tidak perlu hot reload, cukup jalankan `php artisan serve`.

### Akun demo

| Role | Email | Password |
|---|---|---|
| Admin | `admin@demo.test` | `password` |
| Student | `student@demo.test` | `password` |

Seeder membuat 2 course: **Dasar Laravel** (published, 4 lesson) dan **React dengan Inertia** (draft, 2 lesson). Lesson awalnya belum punya video. Unggah video MP4/WebM pendek dari halaman **Admin → Course → (pilih course) → Edit lesson**.

Untuk reset data demo:

```bash
php artisan migrate:fresh --seed
```

## Testing

```bash
php artisan test
```

Test mencakup:

- auth dan role
- CRUD course dan lesson
- reorder
- upload video (sukses, file tidak valid, batal, ganti video, upload macet)
- otorisasi streaming (published/draft/belum ready/guest, termasuk respons `206` untuk Range)
- tampilan student
- soal pilihan ganda (kelola oleh admin, cek jawaban oleh student)

## Struktur singkat

```
app/
├── Enums/                  Role, CourseStatus, LessonType, VideoStatus
├── Http/Controllers/
│   ├── Admin/              CourseController, LessonController, LessonVideoController
│   ├── Student/            CourseController
│   └── VideoStreamController.php
├── Http/Middleware/        EnsureUserHasRole (alias "role")
├── Models/                 User, Course, Lesson, LessonVideo
└── Policies/               LessonPolicy (view, streamVideo)
resources/js/
├── layouts/                app-layout (admin, sidebar) · student-layout (top nav)
├── pages/admin/…           courses/{index,form,show} · lessons/edit
├── pages/student/…         courses/{index,show} · lessons/show
└── components/             status-badge, sortable-lesson-list, video-uploader, video-player, …
```

## Alur upload video (ringkas)

1. **Browser:** mengecek tipe (MP4/WebM) dan ukuran, lalu membaca durasi dari metadata file.
2. **`POST /admin/lessons/{id}/video`:** server mencatat video dengan status **`uploading`**.
3. **`POST /admin/videos/{id}/file`:** file dikirim (multipart, XHR) sambil menampilkan progress.
   - Valid → disimpan sebagai `storage/app/private/videos/{uuid}.mp4|webm` dengan status **`ready`**.
   - Tidak valid atau gagal simpan → **`failed`** beserta pesannya.
4. **Batal atau koneksi putus:** browser memanggil `POST /admin/videos/{id}/fail`, sehingga status menjadi **`failed`**.
5. **Upload macet lebih dari 30 menit:** ditandai `failed` oleh scheduler (`videos:expire-stale`) dan saat admin membuka halaman.

Pemutaran: `GET /lessons/{id}/video` → `LessonPolicy@streamVideo`.

- Admin boleh memutar semua video yang `ready`.
- Student hanya jika course-nya published **dan** videonya `ready`.
- Selain itu hasilnya **404**.

## Asumsi

- Satu lesson berisi materi **atau** soal. Jenisnya dipilih saat dibuat dan tidak bisa diubah setelahnya.
- Satu lesson materi maksimal satu video. Deskripsi course berupa teks biasa.
- Semua student boleh melihat semua course published (tidak ada enrollment).
- Upload dikirim dalam satu request multipart (tidak dipecah per bagian) dan diproses sinkron tanpa queue.
- Format video harus sudah bisa diputar browser (H.264 MP4 atau WebM), karena tidak ada transcoding.
- Durasi video dibaca di browser dari metadata file (tanpa FFmpeg).
- Saat video diganti, file lama baru dihapus setelah file baru `ready`. Selama upload pengganti berlangsung, video lama tidak diputar untuk student.
- Hapus course memakai soft delete. Lesson dan file videonya baru dibersihkan saat force delete. Hapus lesson langsung menghapus file videonya.
- Lesson materi tanpa video tetap bisa dibuka student untuk membaca ringkasannya, dengan placeholder "Video belum tersedia".

## Keterbatasan / belum dikerjakan

- **Tanpa transcoding/HLS/adaptive bitrate.** Video besar diputar apa adanya.
- **Tanpa resumable upload.** Upload besar di koneksi lambat yang terputus harus diulang dari awal.
- **Streaming lewat PHP dari disk lokal** cocok untuk demo, tetapi tidak untuk trafik tinggi. Di production idealnya memakai object storage + signed URL/CDN.
- **Tanpa DRM.** Student yang berhak secara teknis tetap bisa mengunduh video.
- **Tanpa progres belajar, enrollment, atau registrasi mandiri.** Akun dibuat lewat seeder.
- **Soal hanya untuk latihan.** Jawaban dan nilai student tidak disimpan.
- **Tidak ada UI untuk memulihkan course yang terhapus** (soft delete) maupun untuk force delete.
- Halaman bawaan starter kit selain login (pengaturan profil/password, lupa/reset password, verifikasi email) masih berbahasa Inggris dan belum diselaraskan penuh dengan gaya desain. Pengiriman email reset password memakai `MAIL_MAILER=log`, jadi email tidak benar-benar terkirim.
