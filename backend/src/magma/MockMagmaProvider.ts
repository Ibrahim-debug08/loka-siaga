import type { HazardData } from "@loka/shared";
import { MagmaUpstreamError, type MagmaProvider, type ProviderHazardSnapshot } from "./types.js";

/**
 * Data demonstrasi. Nama tempat dan koordinat nyata, tetapi status, magnitudo,
 * dan waktu TIDAK boleh dibaca sebagai kondisi terkini. UI menandainya "DEMO".
 * Angka status level dipakai hanya untuk melatih tampilan badge.
 */
function buildData(now: Date): HazardData {
  const t = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();

  return {
    volcanoes: [
      {
        id: "vol-merapi",
        kind: "volcano",
        name: "Gunung Merapi",
        lat: -7.5407,
        lng: 110.4461,
        province: "DI Yogyakarta / Jawa Tengah",
        elevation_m: 2930,
        status_label: "Siaga",
        level: 3,
        safe_radius_km: 5,
        published_at: t(95),
        description:
          "Data demonstrasi. Aktivitas vulkanik berupa guguran lava pijar dan awan panas sektoral di sisi barat daya.",
        recommendation:
          "Data demonstrasi. Masyarakat diimbau menjauhi radius 5 km dari puncak dan mengikuti arahan petugas lapangan.",
      },
      {
        id: "vol-anak-krakatau",
        kind: "volcano",
        name: "Gunung Anak Krakatau",
        lat: -6.102,
        lng: 105.423,
        province: "Lampung",
        elevation_m: 157,
        status_label: "Waspada",
        level: 2,
        safe_radius_km: 2,
        published_at: t(140),
        description: "Data demonstrasi. Erupsi strombolian menerus dengan kolom abu setinggi 500 meter.",
        recommendation: "Data demonstrasi. Masyarakat dilarang mendekati kawah dalam radius 2 km.",
      },
      {
        id: "vol-semeru",
        kind: "volcano",
        name: "Gunung Semeru",
        lat: -8.108,
        lng: 112.922,
        province: "Jawa Timur",
        elevation_m: 3676,
        status_label: "Waspada",
        level: 2,
        safe_radius_km: 5,
        published_at: t(60),
        description: "Data demonstrasi. Letusan eksplosif disertai guguran awan panas ke arah tenggara.",
        recommendation: "Data demonstrasi. Jauhi aliran sungai Besuk Kobokan hingga 13 km dari puncak.",
      },
      {
        id: "vol-ibu",
        kind: "volcano",
        name: "Gunung Ibu",
        lat: 1.488,
        lng: 127.63,
        province: "Maluku Utara",
        elevation_m: 1325,
        status_label: "Awas",
        level: 4,
        safe_radius_km: 4,
        published_at: t(30),
        description: "Data demonstrasi. Erupsi menerus dengan lontaran material pijar di sekitar kawah.",
        recommendation: "Data demonstrasi. Evakuasi warga dalam radius 4 km sesuai arahan BPBD setempat.",
      },
      {
        id: "vol-bromo",
        kind: "volcano",
        name: "Gunung Bromo",
        lat: -7.942,
        lng: 112.953,
        province: "Jawa Timur",
        elevation_m: 2329,
        status_label: "Normal",
        level: 1,
        safe_radius_km: 1,
        published_at: t(300),
        description: "Data demonstrasi. Kegiatan vulkanik didominasi hembusan asap kawah putih.",
        recommendation: "Data demonstrasi. Wisatawan tetap menjaga jarak dari bibir kawah.",
      },
    ],
    earthquakes: [
      {
        id: "eq-2026-1208-01",
        kind: "earthquake",
        name: "Gempabumi Cianjur",
        lat: -6.84,
        lng: 107.13,
        province: "Jawa Barat",
        magnitude: 4.9,
        depth_km: 10,
        region: "6 km barat laut Cianjur",
        felt: "III–IV MMI di Cianjur, II–III MMI di Bandung",
        tsunami_potential: "Tidak berpotensi tsunami",
        status_label: "Tidak berpotensi tsunami",
        level: null,
        published_at: t(12),
        description: "Data demonstrasi. Gempabumi tektonik dangkal di zona Sesar Cimandiri.",
        recommendation: "Data demonstrasi. Periksa struktur bangunan dan waspada gempa susulan.",
      },
      {
        id: "eq-2026-1208-02",
        kind: "earthquake",
        name: "Gempabumi Banda",
        lat: -6.12,
        lng: 130.44,
        province: "Maluku",
        magnitude: 6.2,
        depth_km: 121,
        region: "142 km timur laut Tanimbar",
        felt: "II–III MMI di Saumlaki",
        tsunami_potential: "Tidak berpotensi tsunami",
        status_label: "Tidak berpotensi tsunami",
        level: null,
        published_at: t(48),
        description: "Data demonstrasi. Gempabumi tektonik menengah di Laut Banda.",
        recommendation: "Data demonstrasi. Tidak ada peringatan tsunami; tetap tenang dan pantau info resmi.",
      },
      {
        id: "eq-2026-1208-03",
        kind: "earthquake",
        name: "Gempabumi Bengkulu",
        lat: -3.79,
        lng: 102.26,
        province: "Bengkulu",
        magnitude: 5.4,
        depth_km: 34,
        region: "62 km barat daya Bengkulu",
        felt: "III MMI di Bengkulu",
        tsunami_potential: "Tidak berpotensi tsunami",
        status_label: "Tidak berpotensi tsunami",
        level: null,
        published_at: t(180),
        description: "Data demonstrasi. Gempabumi tektonik di zona subduksi barat Sumatera.",
        recommendation: "Data demonstrasi. Cek jalur evakuasi keluarga dan perlengkapan darurat.",
      },
    ],
    tsunamis: [
      {
        id: "ts-2026-1208-01",
        kind: "tsunami",
        name: "Pemantauan Tsunami Selat Sunda",
        lat: -6.45,
        lng: 105.55,
        province: "Banten / Lampung",
        region: "Pesisir Selat Sunda",
        wave_height_m: null,
        potential: "Tidak ada peringatan tsunami aktif",
        status_label: "Normal",
        level: null,
        published_at: t(75),
        description: "Data demonstrasi. Tidak terdapat aktivitas tsunami yang terdeteksi pada pemantauan.",
        recommendation: "Data demonstrasi. Kenali jalur evakuasi dan titik tinggi terdekat.",
      },
      {
        id: "ts-2026-1208-02",
        kind: "tsunami",
        name: "Pemantauan Tsunami Mentawai",
        lat: -2.1,
        lng: 99.6,
        province: "Sumatera Barat",
        region: "Pesisir Kepulauan Mentawai",
        wave_height_m: 0.4,
        potential: "Waspada pasang laut tinggi",
        status_label: "Waspada",
        level: 2,
        published_at: t(210),
        description: "Data demonstrasi. Kenaikan muka laut terdeteksi pada stasiun pasang surut.",
        recommendation: "Data demonstrasi. Jauhi pantai dan sungai bermuara hingga informasi resmi dicabut.",
      },
    ],
    ground_movements: [
      {
        id: "gm-2026-1208-01",
        kind: "ground_movement",
        name: "Gerakan Tanah Sukabumi",
        lat: -6.92,
        lng: 106.93,
        province: "Jawa Barat",
        movement_type: "Longsor rotasi",
        location: "Kecamatan Cisolok, Desa Karangpapak",
        status_label: "Waspada",
        level: 2,
        published_at: t(25),
        description: "Data demonstrasi. Retakan tanah sepanjang 40 meter dengan pergerakan lambat.",
        recommendation: "Data demonstrasi. Hindari lereng dan laporkan retakan baru ke pemerintah desa.",
      },
      {
        id: "gm-2026-1208-02",
        kind: "ground_movement",
        name: "Gerakan Tanah Banjarnegara",
        lat: -7.38,
        lng: 109.68,
        province: "Jawa Tengah",
        movement_type: "Longsor translasi",
        location: "Kecamatan Karangkobar, Desa Sampang",
        status_label: "Siaga",
        level: 3,
        published_at: t(55),
        description: "Data demonstrasi. Pergerakan tanah 12 cm/hari pada lereng tebing jalan desa.",
        recommendation: "Data demonstrasi. Siapkan evakuasi mandiri dan tutup akses jalan terdampak.",
      },
      {
        id: "gm-2026-1208-03",
        kind: "ground_movement",
        name: "Gerakan Tanah Toraja",
        lat: -2.97,
        lng: 119.9,
        province: "Sulawesi Selatan",
        movement_type: "Longsor bahan rombakan",
        location: "Kecamatan Rantepao, Lembang Sesean",
        status_label: "Waspada",
        level: 2,
        published_at: t(320),
        description: "Data demonstrasi. Rekahan pada badan jalan dan pergerakan pondasi rumah warga.",
        recommendation: "Data demonstrasi. Kosongkan rumah retak berat dan gunakan jalur alternatif.",
      },
    ],
    tornadoes: [
      {
        id: "tr-2026-1212-01",
        kind: "tornado",
        name: "Puting Beliung Rancaekek",
        lat: -6.97,
        lng: 107.78,
        province: "Jawa Barat",
        location: "Kecamatan Rancaekek, Kabupaten Bandung",
        status_label: "Awas",
        level: 4,
        max_wind_kmh: 120,
        damage_radius_km: 2,
        movement: "Timur laut, 20 km/jam",
        published_at: t(8),
        description:
          "Data demonstrasi. Pusaran angin merusak atap rumah dan pohon pada jalur sempit. Puting beliung bersifat lokal dan berumur singkat. Pemantauan cuaca resmi berada di BMKG.",
        recommendation:
          "Data demonstrasi. Berlindung di ruang tengah bangunan permanen dan jauh dari jendela. Jauhi pohon, papan reklame, dan atap lemah.",
      },
      {
        id: "tr-2026-1212-02",
        kind: "tornado",
        name: "Puting Beliung Deli Serdang",
        lat: 3.55,
        lng: 98.68,
        province: "Sumatera Utara",
        location: "Kecamatan Sunggal, Kabupaten Deli Serdang",
        status_label: "Siaga",
        level: 3,
        max_wind_kmh: 90,
        damage_radius_km: 1.5,
        movement: "Timur, 15 km/jam",
        published_at: t(42),
        description:
          "Data demonstrasi. Awan gelap menjulang dan angin kencang merobohkan bangunan ringan. Pemantauan cuaca resmi berada di BMKG.",
        recommendation:
          "Data demonstrasi. Amankan benda ringan di luar rumah dan siap berlindung di bangunan permanen bila angin menguat.",
      },
      {
        id: "tr-2026-1212-03",
        kind: "tornado",
        name: "Puting Beliung Gowa",
        lat: -5.21,
        lng: 119.47,
        province: "Sulawesi Selatan",
        location: "Kecamatan Somba Opu, Kabupaten Gowa",
        status_label: "Waspada",
        level: 2,
        max_wind_kmh: 75,
        damage_radius_km: null,
        movement: "Tenggara, 10 km/jam",
        published_at: t(150),
        description:
          "Data demonstrasi. Angin kencang disertai hujan lebat terpantau di wilayah permukiman. Pemantauan cuaca resmi berada di BMKG.",
        recommendation:
          "Data demonstrasi. Pangkas dahan yang mengganggu atap dan periksa saluran air sebelum hujan berikutnya.",
      },
    ],
  };
}

export class MockMagmaProvider implements MagmaProvider {
  readonly name = "mock" as const;

  /** Meniru latensi jaringan singkat agar cache/loading teruji realistis. */
  constructor(private readonly latencyMs = 0, private readonly now: () => Date = () => new Date()) {}

  async fetchHazards(): Promise<ProviderHazardSnapshot> {
    if (this.latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.latencyMs));
    }
    const now = this.now();
    const data = buildData(now);
    const all = [
      ...data.volcanoes,
      ...data.earthquakes,
      ...data.tsunamis,
      ...data.ground_movements,
      ...data.tornadoes,
    ];
    if (all.length === 0) throw new MagmaUpstreamError("Provider mock tidak menghasilkan data");
    const latest = all
      .map((item) => new Date(item.published_at).getTime())
      .reduce((a, b) => Math.max(a, b), 0);
    return { data, publishedAt: new Date(latest) };
  }
}
