import type { HazardKind } from "@loka/shared";

export interface SopSection {
  before: string[];
  during: string[];
  after: string[];
}

export interface HazardSop {
  title: string;
  summary: string;
  sections: SopSection;
}

export const HAZARD_SOP: Record<HazardKind, HazardSop> = {
  volcano: {
    title: "Gunungapi",
    summary:
      "Status gunungapi hanya boleh dibaca dari kanal resmi PVMBG. Aplikasi ini menampilkan data sumber tanpa menafsirkan ulang.",
    sections: {
      before: [
        "Kenali status resmi gunung terdekat dan radius yang direkomendasikan sumber.",
        "Siapkan masker N95, kacamata pelindung, dan kain basah untuk menutup hidung bila abu turun.",
        "Simpan dokumen penting dalam plastik kedap air dan satu tas siaga per anggota keluarga.",
        "Sepakati titik kumpul dan jalur evakuasi bersama keluarga, termasuk untuk lansia dan difabel.",
        "Siapkan kandang ternak atau pindahkan hewan ke lokasi yang lebih aman bila diminta petugas.",
      ],
      during: [
        "Ikuti arahan evakuasi pemerintah daerah, BPBD, dan petugas PVMBG di lapangan.",
        "Hindari lembah, sungai, dan alur yang berpotensi dilewati awan panas atau lahar.",
        "Lindungi pernapasan dari abu vulkanik; tetap di dalam ruangan dengan jendela tertutup.",
        "Jangan mendekati kawah atau menonton erupsi. Material pijar dapat mencapai lokasi tak terduga.",
        "Bawa tas siaga, obat pribadi, dan alat komunikasi; matikan listrik dan gas sebelum meninggalkan rumah bila sempat.",
      ],
      after: [
        "Jangan kembali ke zona terdampak sampai pemerintah menyatakan aman.",
        "Bersihkan abu dengan cara membasahi permukaan agar tidak beterbangan; hindari menyapu kering.",
        "Waspadai lahar hujan; hujan di lereng dapat membawa material vulkanik ke sungai.",
        "Periksa air minum dari sumber resmi; abu dapat mencemari sumber air terbuka.",
        "Catat kerusakan dan kebutuhan bantuan untuk diserahkan ke posko terdekat.",
      ],
    },
  },
  earthquake: {
    title: "Gempabumi",
    summary:
      "Gempabumi tidak dapat diprediksi. Keselamatan bergantung pada tindakan cepat saat guncangan dan kesiapan sebelumnya.",
    sections: {
      before: [
        "Kencangkan lemari, rak, dan televisi ke dinding; jauhkan tempat tidur dari kaca dan benda jatuh.",
        "Tentukan titik aman di setiap ruangan: di bawah meja kokoh, jauh dari jendela.",
        "Latih gerakan Drop, Cover, Hold On bersama seluruh anggota keluarga.",
        "Kenali cara mematikan gas, listrik, dan saluran air.",
        "Siapkan tas siaga, senter, dan sepatu tertutup di dekat tempat tidur.",
      ],
      during: [
        "Berlutut, lindungi kepala dan leher di bawah meja kokoh, lalu berpegangan sampai guncangan berhenti.",
        "Jangan berlari keluar saat guncangan; risiko terluka oleh benda jatuh lebih besar.",
        "Jika di luar ruangan, menjauh dari bangunan, tiang listrik, dan pohon besar.",
        "Jika berkendara, berhenti di tempat terbuka dan tetap di dalam kendaraan dengan sabuk terpasang.",
        "Jangan menggunakan lift. Jika terjebak, ketuk benda keras untuk memberi tanda dan hemat oksigen.",
      ],
      after: [
        "Periksa luka dan keselamatan orang di sekitar sebelum membantu orang lain.",
        "Waspadai gempabumi susulan; keluar dengan hati-hati dan hindari bangunan retak.",
        "Cium bau gas. Jika tercium, matikan sumber gas dan keluar tanpa menyalakan api atau sakelar.",
        "Jangan menggunakan telepon seluler kecuali untuk keadaan darurat agar jaringan tidak jenuh.",
        "Dengarkan informasi resmi; jangan menyebarkan foto atau klaim yang belum terverifikasi.",
      ],
    },
  },
  tsunami: {
    title: "Tsunami",
    summary:
      "Gempabumi kuat dan panjang di dekat pantai dapat memicu tsunami. Evakuasi ke tempat tinggi tidak menunggu sirene.",
    sections: {
      before: [
        "Kenali lokasi tanah tinggi atau gedung bertingkat aman dalam jarak tempuh kaki terdekat.",
        "Hafalkan jalur evakuasi dan hindari jalur yang memotong pantai.",
        "Siapkan tas siaga di pintu keluar dan sepatu tertutup.",
        "Sepakati titik kumpul yang dapat dicapai dalam beberapa menit.",
        "Ikuti latihan evakuasi desa; pahami arti sirene dan pengeras suara setempat.",
      ],
      during: [
        "Jika merasakan gempabumi kuat lebih dari 20 detik atau air laut surut tiba-tiba, segera menuju tempat tinggi tanpa menunggu peringatan resmi.",
        "Evakuasi dengan berjalan cepat; jangan kembali ke rumah untuk mengambil barang.",
        "Jauhi pantai, mulut sungai, dan saluran air; tsunami dapat masuk jauh ke daratan lewat sungai.",
        "Naiki lantai tiga atau lebih pada gedung bertingkat yang tahan gempa; jangan naik lift.",
        "Tinggal di tempat tinggi sampai pemerintah menyatakan kondisi aman secara resmi.",
      ],
      after: [
        "Jangan kembali ke pantai hanya karena gelombang pertama terlihat kecil; gelombang berikutnya bisa lebih besar.",
        "Hindari air atau lumpur yang tercemar; gunakan sepatu dan sarung tangan.",
        "Jauhi bangunan dan jembatan yang retak; laporkan kerusakan ke petugas.",
        "Periksa keberadaan anggota keluarga dan beri tanda aman ke posko atau jalur informasi resmi.",
        "Dengarkan informasi pencabutan peringatan dari kanal resmi sebelum beraktivitas kembali.",
      ],
    },
  },
  ground_movement: {
    title: "Gerakan Tanah",
    summary:
      "Retakan tanah, lengkungan aspal, atau miringnya tiang dapat menjadi tanda awal gerakan tanah, terutama saat hujan.",
    sections: {
      before: [
        "Amati tanda retakan tanah, pondasi, dan jalan di sekitar rumah; catat perubahan lebar retakan.",
        "Pastikan saluran drainase tidak tersumbat; air yang meresap ke lereng mempercepat gerakan.",
        "Jangan membangun atau membuang limbah di kaki lereng curam.",
        "Simpan dokumen penting dan tas siaga dalam keadaan siap dibawa.",
        "Sepakati lokasi aman untuk mengungsi mandiri di luar arah gerakan lereng.",
      ],
      during: [
        "Segera menjauh ke samping dari arah gerakan tanah, bukan ke bawah lereng.",
        "Jauhi kaki lereng, tebing, dan jalur aliran sungai di bawah lereng.",
        "Beri tahu tetangga, terutama keluarga lanjut usia, tanpa berlama-lama di area retakan.",
        "Jangan memutar kendaraan atau mengambil barang di area yang sudah retak.",
        "Hubungi 112 atau pemerintah desa untuk melaporkan pergerakan baru.",
      ],
      after: [
        "Jangan kembali ke rumah atau area terdampak sampai diberi izin petugas teknis.",
        "Jauhi retakan baru dan hindari menginjak tanah yang masih bergerak.",
        "Laporkan kerusakan rumah, jalan, dan sumber air ke posko atau pemerintahan desa.",
        "Minta kajian geoteknik sebelum membersihkan atau membangun ulang di lereng terdampak.",
        "Waspadai hujan deras; gerakan tanah dapat berulang pada lereng yang sama.",
      ],
    },
  },
  tornado: {
    title: "Angin Puting Beliung",
    summary:
      "Puting beliung bersifat lokal, cepat, dan sulit diprediksi. Pantau peringatan cuaca resmi BMKG; aplikasi ini bukan kanal peringatan resmi.",
    sections: {
      before: [
        "Kenali tanda awan gelap menjulang, angin berputar, dan bunyi gemuruh; segera masuk bangunan permanen.",
        "Tentukan ruang aman di lantai dasar tanpa jendela, seperti kamar mandi atau gudang di tengah rumah.",
        "Pangkas dahan yang mengarah ke atap dan kencangkan benda ringan di halaman.",
        "Simpan tas siaga, senter, dan peluit di ruang aman; jauhkan dari jendela.",
        "Pantau peringatan cuaca resmi BMKG dan kanal pemerintah daerah.",
      ],
      during: [
        "Masuk ke bangunan permanen, ke ruang tengah lantai dasar; jauhi jendela, kaca, dan pintu luar.",
        "Jika di luar, jauhi pohon, tiang listrik, papan reklame, dan bangunan ringan.",
        "Berlindung di parit atau tanah rendah sambil melindungi kepala; jangan berada di bawah jembatan.",
        "Jika di dalam kendaraan, berhenti menjauh dari pohon dan tiang; cari bangunan permanen atau tempat rendah.",
        "Jangan menyalakan api atau menyentuh kabel listrik yang jatuh.",
      ],
      after: [
        "Waspadai kabel listrik jatuh, puing tajam, dan bangunan yang belum stabil.",
        "Periksa luka dan bantu tetangga, terutama lansia dan difabel.",
        "Catat kerusakan rumah dan laporkan ke pemerintah desa atau posko.",
        "Jangan menyebarkan foto atau klaim tanpa sumber resmi.",
        "Ikuti arahan petugas sebelum memperbaiki atap atau struktur yang rusak.",
      ],
    },
  },
};

export const BAG_ITEMS = [
  "Air minum 3 liter per orang per hari",
  "Makanan siap saji untuk 3 hari",
  "Kotak P3K dan obat pribadi",
  "Masker N95 dan kacamata pelindung",
  "Senter dan baterai cadangan",
  "Radio FM bertenaga baterai",
  "Powerbank dan kabel pengisi",
  "Salinan dokumen penting dalam plastik kedap air",
  "Uang tunai pecahan kecil",
  "Pakaian layak pakai dan jaket",
  "Peluit dan tali serbaguna",
  "Daftar kontak darurat tertulis",
] as const;

export const EMERGENCY_NUMBERS = [
  { label: "Nomor darurat nasional", value: "112" },
  { label: "BPBD / pemerintah desa", value: "Isi nomor lokal" },
  { label: "Puskesmas terdekat", value: "Isi nomor lokal" },
] as const;

export const SOP_DISCLAIMER =
  "Ringkasan edukasi umum, bukan prosedur resmi. Ikuti selalu arahan pemerintah daerah, BPBD, BMKG, dan PVMBG.";
