# Dependensi dan Lisensi — LOKA-SIAGA

Terakhir diverifikasi: 8 Desember 2026. Semua paket dipasang dari npm publik; tidak ada layanan berbayar, lisensi komersial, token Mapbox/Google, atau API proprietary.

## Runtime — backend

| Paket | Versi | Lisensi | Fungsi |
| --- | --- | --- | --- |
| `fastify` | 5.12.x | MIT | HTTP server |
| `@fastify/cookie` | 11.1.x | MIT | Cookie sesi |
| `@fastify/cors` | 11.4.x | MIT | CORS terbatas origin |
| `@fastify/helmet` | 13.2.x | MIT | Header keamanan |
| `@fastify/jwt` | 10.2.x | MIT | JWT |
| `@fastify/multipart` | 10.1.x | MIT | Unggah foto |
| `@fastify/rate-limit` | 11.3.x | MIT | Pembatas laju |
| `@fastify/static` | 11.0.x | MIT | Penyajian folder unggahan |
| `zod` | 4.6.x | MIT | Validasi skema |
| `bcryptjs` | 3.0.x | MIT | Hash password |
| `better-sqlite3` | 13.2.x | MIT | SQLite sinkron |
| `@loka/shared` | workspace | MIT | Skema dan tipe bersama |

`better-sqlite3` memuat `bindings`/`node-gyp-build` (MIT) dan binary SQLite (domain publik). Tidak ada dependensi dengan lisensi non-permisif di jalur backend.

## Runtime — frontend

| Paket | Versi | Lisensi | Fungsi |
| --- | --- | --- | --- |
| `next` | 16.5.1 | MIT | App Router, SSR/static |
| `react`, `react-dom` | 19.3.1 | MIT | UI |
| `maplibre-gl` | 6.21.x | BSD-3-Clause | Peta vektor/raster |
| `lucide-react` | 1.89.x | ISC | Ikon |
| `qrcode` | 1.5.x | MIT | QR kartu siaga |
| `zod` | 4.6.x | MIT | Validasi klien |
| `@loka/shared` | workspace | MIT | Kontrak data |

Font di-self-host lewat `@fontsource-variable/plus-jakarta-sans` dan `@fontsource/ibm-plex-*`; Plus Jakarta Sans dan IBM Plex berlisensi SIL Open Font License 1.1 (OFL-1.1). Ikon PWA dibuat sendiri oleh `scripts/generate-icons.mjs`.

## Build dan pengembangan

| Paket | Versi | Lisensi |
| --- | --- | --- |
| `typescript` | 5.9.x | Apache-2.0 |
| `tsx` | 4.23.x | MIT |
| `vitest` | 5.1.x | MIT |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.x | MIT |
| `@types/*` | sesuai lockfile | MIT |
| `lightningcss` (transitif Tailwind) | 1.33.x | MPL-2.0 |

## Aset peta dan data

| Aset | Lisensi | Catatan |
| --- | --- | --- |
| Ubin OpenStreetMap | ODbL 1.0 | Atribusi "© OpenStreetMap contributors" wajib |
| Ubin OpenTopoMap | CC-BY-SA 3.0 | Atribusi "© OpenTopoMap" wajib; data SRTM |
| Data bahaya MAGMA Indonesia, PVMBG | Data publik instansi | Ditampilkan apa adanya dengan sumber + waktu; aplikasi bukan kanal resmi |
| Data posko | Diisi relawan | Bukan data resmi PVMBG |

Kebijakan pemakaian tile: pemakaian demo wajar, tanpa prefetch massal dan tanpa caching offline massal. Untuk lalu lintas produksi tinggi, gunakan penyedia tile berlisensi atau server tile sendiri.

## Catatan lisensi transitif

- **MPL-2.0** (`lightningcss`): copyleft tingkat berkas, bukan viral untuk kode aplikasi. Dipakai sebagai dependensi build Tailwind CSS 4; tidak dimodifikasi.
- **LGPL-3.0-or-later** (`@img/sharp-libvips-*`): muncul sebagai dependensi opsional Next.js untuk optimasi gambar. Aplikasi tidak memakai `next/image`; operator dapat menghapus dependensi opsional ini di image produksi bila kebijakan internal melarang LGPL. Tidak ada kode LGPL yang dimodifikasi atau didistribusikan ulang sebagai bagian dari source aplikasi.
- **CC-BY-4.0** (`caniuse-lite`): data kompatibilitas browser untuk build; atribusi tersimpan di paket.
- Semua lisensi lain: MIT, ISC, BSD, Apache-2.0, 0BSD, BlueOak-1.0.0, atau OFL-1.1.

## Hasil audit

```text
npm audit
0 vulnerabilities (info: 0, low: 0, moderate: 0, high: 0, critical: 0)
```

Jalankan ulang sebelum rilis:

```bash
npm audit
npm ls --all
```

## Prinsip

1. Tidak menambah dependensi untuk hal yang dapat diselesaikan stdlib atau fitur native (contoh: `process.loadEnvFile`, `node:zlib` untuk ikon PNG).
2. Tidak ada SDK berbayar atau memerlukan kunci API untuk menjalankan demo.
3. Kredensial MAGMA hanya di backend dan tidak pernah masuk bundle frontend.
