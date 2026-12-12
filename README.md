# LOKA-SIAGA

**Platform Aksi & Ketangguhan Komunitas Multi-Bahaya Geologi.** Demo aplikasi web untuk gunungapi, gempabumi, tsunami, gerakan tanah, dan angin puting beliung: peta multi-bahaya, radar jarak dari rumah, ceklis mitigasi, direktori posko relawan, kartu siaga keluarga siap cetak, dan simulator literasi.

> **Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.** Data pada mode default adalah **data demonstrasi**, bukan status terkini. Selalu ikuti kanal resmi PVMBG, BMKG, BPBD, dan pemerintah daerah.

Ekosistem 100% open source dengan lisensi permisif; tanpa layanan berbayar, tanpa token Mapbox/Google, tanpa API proprietary.

## Fitur

| Halaman | Isi |
| --- | --- |
| `/` | Peta MapLibre + OpenTopoMap/OSM, lima lapisan bahaya, filter pantauan dan radius rumah, panel detail, daftar kejadian, atribusi sumber dan disclaimer |
| `/jarak` | Pilih titik rumah (peta/geolokasi, disimpan lokal), jarak Haversine ke bahaya terdekat, cincin 5/10/25 km, ceklis SOP per jenis bahaya |
| `/panduan` | Langkah sebelum/saat/sesudah untuk lima bahaya, isi tas siaga, nomor darurat; tersedia offline |
| `/posko` | Direktori posko relawan: kapasitas, status jalur, logistik, kontak, foto |
| `/posko/kelola` | Dashboard terlindungi: CRUD posko milik sendiri/admin + unggah/hapus foto (JPEG/PNG/WebP, maks 2 MB) |
| `/kartu-siaga` | Kartu darurat keluarga ukuran A5 siap cetak + QR berisi ringkasan rencana |
| `/simulator` | Lima skenario keputusan (gunungapi, gempabumi, tsunami, gerakan tanah, puting beliung) dengan umpan balik |
| `/masuk`, `/daftar` | Login/registrasi relawan; registrasi publik selalu berperan `relawan` |
| `/tentang` | Atribusi, privasi, lisensi, cara kerja data |

Tambahan: PWA (manifest + service worker + cache tile peta untuk area yang pernah dibuka), radius rekomendasi sumber gunungapi dan radius dampak puting beliung di peta, **pantauan lokal** (bintang per kejadian, filter "Pantauan"), **filter radius rumah** (≤25/50/100 km), jarak kejadian dari lokasi rumah, tombol geolokasi di peta, banner offline/kedaluwarsa yang jujur, snapshot data bahaya di `localStorage`, CSP dan header keamanan, desain "Swiss Emergency Cartography" dengan font self-host.

## Tumpukan

- **Backend:** Node.js, Fastify 5, TypeScript, Zod 4, SQLite (`better-sqlite3`), JWT httpOnly, bcrypt.
- **Frontend:** Next.js 16 App Router, React 19, Tailwind CSS 4, MapLibre GL JS 6, Lucide, `qrcode`.
- **Shared:** paket `@loka/shared` berisi skema Zod, tipe, konstanta metadata, dan label bahaya.
- **Peta:** ubin OpenTopoMap (CC-BY-SA) dan OpenStreetMap (ODbL). Tanpa Mapbox/Google.
- **Font:** Plus Jakarta Sans, IBM Plex Sans, IBM Plex Mono (OFL-1.1), di-self-host via Fontsource.

## Prasyarat

- Node.js ≥ 22 (diuji pada Node 26.13 dan npm 11.20).
- Tidak perlu Docker, database server, atau akun layanan eksternal.

## Menjalankan

```bash
# 1. Dari root repositori
cp .env.example .env
# Ganti JWT_SECRET: openssl rand -hex 32

# 2. Pasang dependensi
npm install
# Jika npm memblokir install script:
# npm install-scripts approve better-sqlite3 esbuild

# 3. Bangun paket shared
npm run build:shared

# 4. Terminal A — backend (http://127.0.0.1:4000)
npm run dev:backend

# 5. Terminal B — frontend (http://localhost:3000)
npm run dev:frontend
```

Buka `http://localhost:3000`. Frontend melakukan rewrite `/api/*` dan `/uploads/*` ke backend, sehingga cookie same-origin bekerja tanpa CORS di browser.

### Akun demo

Dibuat otomatis saat boot jika belum ada (`SEED_DEMO=true`):

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@loka-siaga.local` | `AdminLoka#2026` |
| Relawan | `relawan@loka-siaga.local` | `RelawanLoka#2026` |

Kredensial ini hanya untuk demo lokal. Set `SEED_DEMO=false` dan hapus akun demo sebelum produksi.

### Produksi

```bash
npm run build          # shared + backend + frontend
npm run start --workspace @loka/backend
npm run start --workspace @loka/frontend
```

Set `NODE_ENV=production`, `JWT_SECRET` acak ≥32 karakter, `FRONTEND_ORIGIN` HTTPS final, `DATABASE_PATH` dan `UPLOAD_DIR` persisten, serta `SEED_DEMO=false`. Backend tidak menerima `JWT_SECRET` contoh saat produksi. Letakkan backend di belakang reverse proxy HTTPS yang meneruskan `Origin`; cookie memakai `Secure` saat produksi.

## Variabel environment

Lihat [`.env.example`](./.env.example) untuk kontrak lengkap.

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, `production` |
| `HOST`, `PORT` | `127.0.0.1`, `4000` | Alamat backend |
| `FRONTEND_ORIGIN` | `http://localhost:3000` | Origin yang diizinkan untuk CORS/CSRF |
| `DATABASE_PATH` | `var/loka-siaga.db` | Relatif terhadap `backend/` |
| `UPLOAD_DIR` | `var/uploads` | Relatif terhadap `backend/` |
| `JWT_SECRET` | — wajib | Minimal 32 karakter |
| `JWT_TTL_SECONDS` | `43200` | Umur sesi (12 jam) |
| `CACHE_TTL_SECONDS` | `60` | Minimal 60 detik |
| `TOKEN_LOGIN_MIN_INTERVAL_SECONDS` | `3600` | Guard login provider (maks 1/jam) |
| `MAGMA_PROVIDER` | `mock` | `mock` atau `magma` |
| `MAGMA_BASE_URL` | `https://magma.esdm.go.id/api` | Hanya backend |
| `MAGMA_APP_ID`, `MAGMA_SECRET_KEY` | kosong | Hanya backend; wajib bila provider `magma` |
| `DEMO_*_EMAIL`, `DEMO_*_PASSWORD` | akun demo | Seeder lokal |
| `SEED_DEMO` | `true` | Matikan di produksi |

`BACKEND_INTERNAL_URL` dapat diatur saat build/start frontend bila backend tidak berada di `http://127.0.0.1:4000` (dipakai `next.config.ts`).

## Arsitektur

```text
Browser
  └─ Next.js (App Router, PWA, MapLibre)
       ├─ /api/*  ──rewrite──> Fastify
       └─ /uploads/* ─rewrite──> Fastify static
                                   ├─ Auth (JWT, bcrypt, RBAC, CSRF)
                                   ├─ Posko (SQLite + unggahan)
                                   ├─ CacheManager (TTL, single-flight, stale fallback)
                                   └─ MagmaApiAdapter
                                        ├─ MockMagmaProvider (default, data demonstrasi)
                                        └─ provider MAGMA (kerangka + TokenManager; fetch belum aktif)
```

- **Rahasia MAGMA tidak pernah dikirim ke frontend.** Frontend hanya memanggil API same-origin.
- **Cache:** in-memory, TTL minimum 60 detik, single-flight; jika refresh gagal, data terakhir disajikan dengan `is_stale: true`.
- **Provider:** mode `mock` menghasilkan lima jenis bahaya dengan nilai realistis; `data_mode: "demonstrasi"`. Mode `magma` memerlukan kredensial dan saat ini mengembalikan error eksplisit untuk fetch, bukan data palsu.
- **Status gunungapi tidak diubah:** label Level I–IV diambil apa adanya dari provider bersama `status_label`.
- **Offline:** service worker menyimpan shell halaman dan aset; data bahaya/posko memakai snapshot `localStorage` dan selalu ditandai kedaluwarsa/offline.

## Kontrak data

Respons `/api/hazards`:

```json
{
  "meta": {
    "source": "MAGMA Indonesia, PVMBG",
    "published_at": "2026-12-08T08:00:00.000Z",
    "cached_at": "2026-12-08T08:01:00.000Z",
    "is_stale": false,
    "data_mode": "demonstrasi",
    "provider": "mock",
    "disclaimer": "Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.",
    "next_refresh_seconds": 60
  },
  "data": {
    "volcanoes": [],
    "earthquakes": [],
    "tsunamis": [],
    "ground_movements": [],
    "tornadoes": []
  }
}
```

Skema lengkap ada di [`packages/shared/src/hazard.ts`](./packages/shared/src/hazard.ts) dan [`posko.ts`](./packages/shared/src/posko.ts).

## Endpoint utama

| Metode | Path | Akses |
| --- | --- | --- |
| GET | `/api/health` | Publik |
| GET | `/api/hazards` | Publik |
| POST | `/api/auth/register` | Publik (selalu `relawan`) |
| POST | `/api/auth/login` | Publik, 8/menit |
| POST | `/api/auth/logout` | Publik (hapus cookie) |
| GET | `/api/auth/me` | Sesi |
| GET | `/api/poskos` | Publik |
| GET | `/api/poskos/:id` | Publik |
| GET | `/api/poskos/mine` | Sesi |
| POST | `/api/poskos` | Sesi + Origin, pemilik/admin |
| PATCH | `/api/poskos/:id` | Sesi + Origin, pemilik/admin |
| DELETE | `/api/poskos/:id` | Sesi + Origin, pemilik/admin |
| POST | `/api/poskos/:id/photos` | Sesi + Origin, multipart `photo`, maks 2 MB |
| DELETE | `/api/poskos/:id/photos/:photoId` | Sesi + Origin, pemilik/admin |

Mutasi cookie mewajibkan header `Origin` yang cocok. Bearer token didukung untuk otomasi/uji.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run build:shared` | Kompilasi `@loka/shared` |
| `npm run dev:backend` | Build shared + backend watch |
| `npm run dev:frontend` | Build shared + Next dev |
| `npm run build` | Build shared, backend, frontend |
| `npm run verify` | Typecheck + test backend + build backend + typecheck/build frontend |
| `npm test --workspace @loka/backend` | 30 tes Vitest (cache, token, bahaya, auth/RBAC, unggahan, validasi) |
| `npm run icons` | Regenerasi ikon PWA 192/512 tanpa dependensi |

## Keamanan dan privasi

- JWT httpOnly `SameSite=Lax`, bcrypt cost 12, RBAC `relawan`/`admin`, cek `Origin` untuk mutasi cookie.
- Zod untuk seluruh input; unggahan divalidasi magic bytes, ukuran, dan nama UUID; path traversal ditolak.
- Helmet + CSP + `nosniff` + frame deny; rate limit global dan per endpoint.
- Lokasi rumah, ceklis, dan kartu siaga hanya di `localStorage`; tidak ada analytics/pelacak.
- `npm audit`: **0 kerentanan**. Detail dan risiko residual: [`docs/SECURITY_AUDIT.md`](./docs/SECURITY_AUDIT.md).

## Batasan demo

- Provider MAGMA asli belum diimplementasikan; data adalah demonstrasi dan tidak boleh dipakai operasional.
- Cache in-memory hilang saat restart.
- Belum ada verifikasi email, reset password, MFA, atau moderasi foto.
- Peta bukan zona resmi PVMBG; jarak Haversine adalah garis lurus, bukan jarak tempuh.
- Ubin peta memerlukan internet; saat offline hanya shell, panduan, snapshot, dan data lokal yang tersedia.

## Struktur repositori

```text
backend/            Fastify API, auth, posko, cache, provider, tes
frontend/           Next.js App Router, komponen, PWA, ikon, service worker
packages/shared/    Skema Zod, tipe, konstanta, label
docs/               SECURITY_AUDIT.md, DEPENDENCIES.md
scripts/            generate-icons.mjs
.env.example        Kontrak environment
```

## Lisensi dan atribusi

Kode aplikasi: [MIT](./LICENSE). Dependensi dan aset: lihat [`docs/DEPENDENCIES.md`](./docs/DEPENDENCIES.md).

- Data bahaya: **MAGMA Indonesia, PVMBG** (ditampilkan apa adanya; aplikasi bukan kanal resmi).
- Peta: © OpenStreetMap contributors (ODbL), © OpenTopoMap (CC-BY-SA), data SRTM.
- Font: Plus Jakarta Sans, IBM Plex Sans, IBM Plex Mono (OFL-1.1).
- Ikon antarmuka: Lucide (ISC). Ikon PWA dibuat sendiri.

## Pernyataan bantuan AI

Aplikasi ini dikembangkan dengan bantuan asisten AI (OpenCode) untuk scaffolding, penulisan kode, tes, dan dokumentasi. Keputusan arsitektur, kontrak data, peninjauan keamanan, validasi build/tes, serta tanggung jawab akhir atas kode berada pada pengembang manusia. Kode hasil AI ditinjau dan diverifikasi melalui typecheck, 30 tes backend, build produksi, dan `npm audit`; tidak ada kredensial atau data pribadi yang diberikan kepada model. Penggunaan AI tidak mengubah kewajiban atribusi dan disclaimer data di atas.
