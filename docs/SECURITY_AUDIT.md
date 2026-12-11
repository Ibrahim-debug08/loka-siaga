# Audit Keamanan — LOKA-SIAGA

Tanggal audit: 8 Desember 2026. Cakupan: backend Fastify, autentikasi, unggahan foto, integrasi provider, frontend Next.js, PWA, dan dependensi. Audit dilakukan pada kode sumber lokal, bukan hasil pentest independen.

## Ringkasan

| Area | Status |
| --- | --- |
| `npm audit` (semua workspace) | 0 kerentanan (info/low/moderate/high/critical) |
| Rahasia di frontend | Tidak ada; semua akses MAGMA hanya server-side |
| Validasi input | Zod di shared package, dipakai ulang backend + klien |
| SQL | Prepared statement `better-sqlite3`, parameter terikat |
| Unggahan | Magic-byte sniffing, batas 2 MB, nama UUID, path traversal ditolak |
| Autentikasi | JWT httpOnly, bcrypt cost 12, RBAC relawan/admin |
| CSRF | Cookie `SameSite=Lax` + cek `Origin` pada mutasi |
| Rate limit | Global 120/menit; login 8/menit; mutasi posko 30/menit; unggah 10/menit |
| Header | Helmet di API; CSP, nosniff, frame DENY, referrer no-referrer di frontend |
| XSS | React escaping; tidak ada `dangerouslySetInnerHTML`; gambar pengguna tidak dieksekusi sebagai HTML/SVG |
| Data stale/offline | Ditandai jujur, tidak pernah disamarkan sebagai data terkini |

## Kontrol yang diterapkan

### Rahasia dan konfigurasi
- `MAGMA_APP_ID` / `MAGMA_SECRET_KEY` hanya dibaca backend dari environment. `.env` di-ignore git; `.env.example` berisi placeholder.
- Tidak ada token, kunci, atau kredensial di bundle frontend. Frontend memanggil `/api/*` melalui rewrite same-origin.
- `JWT_SECRET` minimal 32 karakter; boot produksi menolak nilai contoh (`ganti-dengan`, `changeme`, `secret-demo`, `loka-dev`).
- Provider `magma` menolak boot jika kredensial kosong. Provider fetch MAGMA yang sebenarnya belum diimplementasikan dan mengembalikan error eksplisit, bukan data palsu.

### Autentikasi dan sesi
- Password di-hash dengan bcrypt (cost 12); password asli tidak pernah disimpan atau dilog.
- JWT berumur default 12 jam, dikirim sebagai cookie `loka_token` dengan `HttpOnly`, `SameSite=Lax`, `Path=/`, dan `Secure` saat produksi.
- Login dengan email tidak dikenal tetap menjalankan bcrypt terhadap hash dummy untuk mengurangi bocoran waktu.
- Setiap request terautentikasi memuat ulang pengguna dari database; akun yang dihapus langsung kehilangan sesi.
- Registrasi publik selalu menghasilkan peran `relawan`; peran `admin` diabaikan dari input klien.
- Otorisasi mutasi posko: hanya pemilik atau admin (`canMutatePosko`). Objek lain ditolak 403.

### CSRF
- Mutasi berbasis cookie mewajibkan header `Origin` yang cocok dengan `FRONTEND_ORIGIN`. Request tanpa `Origin` hanya diizinkan bila memakai Bearer token (uji/otomasi), bukan cookie.
- CORS hanya mengizinkan origin frontend dan tidak memakai wildcard.

### Validasi dan penanganan berkas
- Semua input divalidasi Zod: email, panjang password, koordinat, enum status jalur, batas kapasitas, panjang teks.
- Unggahan: hanya field `photo`, satu berkas, maksimum 2 MB. MIME ditentukan dari magic bytes (JPEG/PNG/WebP), bukan `Content-Type` klien.
- SVG dan berkas teks yang menyamar ditolak 415. Nama berkas server berupa UUID + ekstensi tetap; `remove()` hanya menerima pola UUID sehingga path traversal tidak mungkin.
- Berkas statis disajikan dengan `X-Content-Type-Options: nosniff`.
- Batas body JSON 32 KB; multipart dibatasi 1 berkas/4 field.

### Ketahanan API
- Helmet: `X-Content-Type-Options`, `X-Frame-Options`, referrer policy, cross-origin resource policy `same-site`.
- Rate limit global dan per-endpoint sensitif; health check dikecualikan.
- Error handler tidak mengirim stack trace ke klien; detail hanya dilog server.
- Log Fastify meredaksi header `authorization` dan `cookie`.

### Frontend dan PWA
- CSP ketat: `default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`; koneksi keluar hanya ke tile peta OpenStreetMap/OpenTopoMap.
- Tidak ada analitik, iklan, atau skrip pihak ketiga saat runtime. Font dan ikon di-self-host.
- Lokasi rumah, ceklis, dan data kartu siaga disimpan di `localStorage` dan tidak dikirim ke server.
- Geolokasi hanya diminta setelah aksi pengguna; penolakan izin ditangani.
- Service worker tidak menyimpan `/api/auth*` atau halaman `/posko/kelola`; data bahaya tetap memakai cache lokal yang ditandai `is_stale`.
- Data demonstrasi selalu diberi label "Data demonstrasi" dan disclaimer "Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG."

### Dependensi
- `npm audit`: 0 kerentanan.
- Tidak ada layanan berbayar, SDK Mapbox/Google, atau API proprietary.
- Rincian lisensi ada di [`DEPENDENCIES.md`](./DEPENDENCIES.md).

## Temuan dan risiko residual

| Tingkat | Temuan | Dampak | Mitigasi |
| --- | --- | --- | --- |
| Sedang | Provider MAGMA asli belum diimplementasikan | Demo tidak menampilkan status terkini | Label demonstrasi + disclaimer; adapter gagal eksplisit; jangan pakai operasional |
| Sedang | Cache bahaya in-memory dan hilang saat restart | Request pertama setelah restart memanggil provider | TTL minimum 60 detik; siapkan cache persisten sebelum produksi |
| Sedang | Belum ada verifikasi email, reset password, atau MFA | Akun demo/relawan rentan jika dipakai publik | Batasi registrasi, tambahkan verifikasi + reset sebelum produksi |
| Sedang | Belum ada penguncian akun setelah gagal login berulang | Password spraying | Rate limit login 8/menit; tambahkan lockout/backoff per akun di produksi |
| Rendah | `script-src`/`style-src` memakai `'unsafe-inline'` | Melemahkan CSP | Diperlukan Next.js hydration; pertimbangkan nonce/hash saat deploy |
| Rendah | Foto pengguna tidak melalui re-encode / penghapusan EXIF | Metadata lokasi dapat terbawa | Batasi unggahan relawan; re-encode dengan sharp/libvips sebelum produksi |
| Rendah | File upload disajikan publik tanpa moderasi | Konten tidak pantas / data pribadi | Kebijakan relawan, hapus manual, moderasi sebelum produksi |
| Rendah | Kredensial demo tercetak di halaman masuk | Siapa pun dapat masuk di demo | Hanya untuk demo lokal; ganti/hapus `DEMO_*` dan `SEED_DEMO=false` di produksi |
| Rendah | Tidak ada backup/restore SQLite otomatis | Kehilangan data posko | Backup berkala `backend/var/loka-siaga.db` + folder unggahan |
| Info | Logout tidak mewajibkan `Origin` | Tidak berdampak karena hanya menghapus cookie | Bisa ditambahkan bila ingin konsisten |

## Checklist sebelum produksi

1. Generate `JWT_SECRET` acak (≥32 karakter) dan set `NODE_ENV=production`.
2. Set `SEED_DEMO=false`, hapus akun demo, dan siapkan admin melalui jalur terkontrol.
3. Set `FRONTEND_ORIGIN` ke origin HTTPS final; pastikan reverse proxy meneruskan `Origin` dan HTTPS.
4. Ganti provider ke implementasi MAGMA resmi yang tervalidasi, atau biarkan mode demonstrasi dengan label jelas.
5. Tambahkan verifikasi email, reset password, dan lockout login.
6. Pertimbangkan cache persisten (Redis/SQLite) dan re-encode gambar.
7. Batasi akses direktori `var/`, backup rutin, dan monitor log.
8. Tinjau ulang CSP setelah deployment dan jalankan `npm audit` di CI.

## Pelaporan

Temuan keamanan: buka issue privat pada repositori internal atau hubungi maintainer. Jangan menyertakan data pribadi, kredensial, atau berkas pengguna dalam laporan publik.
