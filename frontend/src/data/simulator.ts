import type { HazardKind } from "@loka/shared";

export interface SimulatorOption {
  id: string;
  text: string;
  score: number;
  feedback: string;
  correct: boolean;
}

export interface SimulatorStep {
  id: string;
  context: string;
  prompt: string;
  options: SimulatorOption[];
}

export interface SimulatorScenario {
  id: string;
  kind: HazardKind;
  title: string;
  intro: string;
  steps: SimulatorStep[];
}

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: "volcano",
    kind: "volcano",
    title: "Status gunungapi naik ke Siaga",
    intro:
      "Sore ini pengeras suara desa mengumumkan peningkatan status gunungapi terdekat. Abu tipis mulai terlihat di atap rumah.",
    steps: [
      {
        id: "v1",
        context: "Pengumuman peningkatan status gunungapi baru saja disiarkan.",
        prompt: "Apa langkah pertama Anda?",
        options: [
          {
            id: "a",
            text: "Menunggu status bertambah sekitar 10 menit lagi.",
            score: 0,
            correct: false,
            feedback:
              "Info resmi sudah menyebut kenaikan status. Menunggu tanpa menyiapkan apa pun membuang waktu; siapkan masker, dokumen, dan rencana evakuasi.",
          },
          {
            id: "b",
            text: "Menyiapkan masker, dokumen, dan tas siaga; memantau kanal resmi.",
            score: 3,
            correct: true,
            feedback:
              "Tepat. Gunakan kanal resmi untuk status terbaru dan siapkan perlindungan pernapasan serta kebutuhan evakuasi.",
          },
          {
            id: "c",
            text: "Mendaki ke titik pandang untuk melihat kawah dari dekat.",
            score: 0,
            correct: false,
            feedback: "Sangat berbahaya. Jangan mendekati area kawah saat status meningkat.",
          },
        ],
      },
      {
        id: "v2",
        context: "Hujan abu mulai turun, angin bertiup ke arah permukiman.",
        prompt: "Apa tindakan yang paling tepat?",
        options: [
          {
            id: "a",
            text: "Tetap di dalam rumah, tutup jendela, pakai masker N95.",
            score: 3,
            correct: true,
            feedback:
              "Benar. Berlindung di dalam ruangan dan melindungi pernapasan mengurangi paparan abu.",
          },
          {
            id: "b",
            text: "Membuka semua jendela agar abu cepat keluar.",
            score: 0,
            correct: false,
            feedback: "Membuka jendela memasukkan lebih banyak abu ke dalam rumah.",
          },
          {
            id: "c",
            text: "Menyapu atap dengan pakaian seadanya.",
            score: 1,
            correct: false,
            feedback:
              "Menyapu atap saat hujan abu berisiko jatuh dan menghirup abu. Dahulukan perlindungan diri.",
          },
        ],
      },
      {
        id: "v3",
        context: "Petugas mengumumkan evakuasi untuk dusun Anda.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Mengikuti jalur evakuasi resmi menuju titik kumpul, membawa keluarga dan tas siaga.",
            score: 3,
            correct: true,
            feedback:
              "Tepat. Evakuasi mengikuti arahan resmi dan membawa kebutuhan dasar adalah pilihan teraman.",
          },
          {
            id: "b",
            text: "Menunggu sampai melihat awan panas dari halaman.",
            score: 0,
            correct: false,
            feedback: "Terlalu berisiko. Awan panas dapat bergerak cepat; evakuasi saat diminta.",
          },
          {
            id: "c",
            text: "Pulang dulu mengambil perabot berharga.",
            score: 0,
            correct: false,
            feedback: "Jangan kembali ke zona bahaya untuk barang. Keselamatan jiwa lebih utama.",
          },
        ],
      },
    ],
  },
  {
    id: "earthquake",
    kind: "earthquake",
    title: "Gempabumi saat di rumah",
    intro: "Anda sedang di lantai dua rumah ketika guncangan keras mulai terasa dan lampu bergoyang.",
    steps: [
      {
        id: "e1",
        context: "Guncangan masih berlangsung.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Berlari keluar melewati tangga.",
            score: 0,
            correct: false,
            feedback: "Berlari saat guncangan berisiko terjatuh atau tertimpa. Bertahan di titik aman lebih baik.",
          },
          {
            id: "b",
            text: "Berlutut, lindungi kepala di bawah meja kokoh, berpegangan sampai guncangan berhenti.",
            score: 3,
            correct: true,
            feedback: "Tepat: Drop, Cover, Hold On. Ini melindungi dari benda jatuh.",
          },
          {
            id: "c",
            text: "Berdiri di dekat jendela untuk melihat keadaan luar.",
            score: 0,
            correct: false,
            feedback: "Jendela mudah pecah saat gempabumi. Jauhi kaca.",
          },
        ],
      },
      {
        id: "e2",
        context: "Guncangan berhenti. Anda melihat retakan halus di dinding dan mencium bau gas samar.",
        prompt: "Apa prioritas Anda?",
        options: [
          {
            id: "a",
            text: "Menyalakan lampu untuk memeriksa ruangan.",
            score: 0,
            correct: false,
            feedback: "Percikan listrik dapat memicu kebakaran bila ada kebocoran gas.",
          },
          {
            id: "b",
            text: "Mematikan sumber gas bila aman, keluar, dan memanggil bantuan dari luar.",
            score: 3,
            correct: true,
            feedback: "Benar. Hindari api dan sakelar; evakuasi lalu hubungi petugas.",
          },
          {
            id: "c",
            text: "Membuka kompor untuk memastikan gas masih ada.",
            score: 0,
            correct: false,
            feedback: "Jangan menggunakan api atau peralatan listrik bila mencium gas.",
          },
        ],
      },
      {
        id: "e3",
        context: "Gempabumi susulan terjadi saat Anda berada di halaman.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Menjauh dari bangunan, tiang listrik, dan pohon besar; lindungi kepala.",
            score: 3,
            correct: true,
            feedback: "Tepat. Ruang terbuka jauh dari benda tinggi adalah lokasi relatif aman.",
          },
          {
            id: "b",
            text: "Masuk kembali ke rumah untuk mengambil telepon.",
            score: 0,
            correct: false,
            feedback: "Bangunan yang sudah retak berisiko runtuh saat gempa susulan.",
          },
          {
            id: "c",
            text: "Berdiri di bawah papan reklame untuk berteduh.",
            score: 0,
            correct: false,
            feedback: "Struktur tinggi dapat roboh. Cari ruang terbuka.",
          },
        ],
      },
    ],
  },
  {
    id: "tsunami",
    kind: "tsunami",
    title: "Gempabumi kuat di pesisir",
    intro: "Anda berada di warung dekat pantai ketika gempabumi sangat kuat terasa lebih dari 30 detik.",
    steps: [
      {
        id: "t1",
        context: "Guncangan baru berhenti; belum ada sirene tsunami.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Menunggu sirene resmi sebelum bergerak.",
            score: 0,
            correct: false,
            feedback:
              "Jangan menunggu sirene. Gempabumi kuat dan panjang di dekat pantai adalah peringatan alami; segera evakuasi.",
          },
          {
            id: "b",
            text: "Segera berjalan cepat ke tempat tinggi terdekat tanpa menunggu sirene.",
            score: 3,
            correct: true,
            feedback: "Tepat. Evakuasi vertikal atau ke bukit terdekat harus dilakukan segera.",
          },
          {
            id: "c",
            text: "Mengambil sepeda motor lalu berkendara menyusuri jalan pantai.",
            score: 0,
            correct: false,
            feedback: "Jalur pantai berbahaya dan kemacetan dapat menghambat evakuasi. Bergerak kaki ke tempat tinggi.",
          },
        ],
      },
      {
        id: "t2",
        context: "Anda tiba di bukit. Dari atas terlihat gelombang kecil mendekat.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Tetap di tempat tinggi sampai ada pencabutan resmi.",
            score: 3,
            correct: true,
            feedback: "Benar. Gelombang pertama bukan yang terbesar; tunggu informasi resmi.",
          },
          {
            id: "b",
            text: "Turun mengambil foto gelombang dari dekat.",
            score: 0,
            correct: false,
            feedback: "Gelombang susulan dapat datang cepat. Jangan turun.",
          },
          {
            id: "c",
            text: "Pulang karena gelombang pertama hanya setinggi lutut.",
            score: 0,
            correct: false,
            feedback: "Gelombang berikutnya bisa jauh lebih besar dan arusnya sangat kuat.",
          },
        ],
      },
      {
        id: "t3",
        context: "Dua jam berlalu, banyak orang mulai turun dari bukit meski belum ada pengumuman resmi.",
        prompt: "Apa keputusan Anda?",
        options: [
          {
            id: "a",
            text: "Ikut turun karena orang lain sudah turun.",
            score: 0,
            correct: false,
            feedback: "Ikut kerumunan bukan dasar keselamatan. Tunggu kepastian dari kanal resmi.",
          },
          {
            id: "b",
            text: "Tetap di tempat tinggi dan memantau kanal resmi sampai dinyatakan aman.",
            score: 3,
            correct: true,
            feedback: "Tepat. Peringatan tsunami hanya dicabut oleh pihak berwenang.",
          },
          {
            id: "c",
            text: "Turun sebentar ke rumah untuk mengambil dokumen penting.",
            score: 0,
            correct: false,
            feedback: "Jangan kembali ke zona pantai sebelum ada pencabutan resmi.",
          },
        ],
      },
    ],
  },
  {
    id: "ground",
    kind: "ground_movement",
    title: "Retakan tanah setelah hujan deras",
    intro:
      "Setelah hujan tiga hari, Anda melihat retakan baru melintang di jalan desa dan pondasi rumah tetangga mulai miring.",
    steps: [
      {
        id: "g1",
        context: "Retakan bertambah lebar dalam beberapa jam.",
        prompt: "Apa langkah paling tepat?",
        options: [
          {
            id: "a",
            text: "Menimbun retakan dengan tanah agar tidak terlihat.",
            score: 0,
            correct: false,
            feedback: "Menutup retakan menyembunyikan tanda dan tidak menghentikan gerakan.",
          },
          {
            id: "b",
            text: "Menjauh ke area stabil, memberi tahu warga, dan melapor ke pemerintah desa.",
            score: 3,
            correct: true,
            feedback: "Tepat. Keselamatan warga dan pelaporan cepat adalah prioritas.",
          },
          {
            id: "c",
            text: "Menunggu sampai retakan mencapai rumah sendiri.",
            score: 0,
            correct: false,
            feedback: "Menunggu dapat menghilangkan waktu evakuasi yang aman.",
          },
        ],
      },
      {
        id: "g2",
        context: "Hujan deras kembali turun pada malam hari.",
        prompt: "Apa tindakan Anda?",
        options: [
          {
            id: "a",
            text: "Mengungsi sementara ke tempat aman di luar arah lereng.",
            score: 3,
            correct: true,
            feedback: "Benar. Hujan meningkatkan risiko gerakan tanah, terutama di lereng yang sudah retak.",
          },
          {
            id: "b",
            text: "Tidur di kamar belakang yang paling dekat lereng.",
            score: 0,
            correct: false,
            feedback: "Kamar dekat lereng adalah lokasi paling berisiko.",
          },
          {
            id: "c",
            text: "Membuka saluran air ke arah retakan agar air cepat keluar.",
            score: 0,
            correct: false,
            feedback: "Mengarahkan air ke retakan justru memperburuk gerakan tanah.",
          },
        ],
      },
      {
        id: "g3",
        context: "Petugas menyatakan area belum aman, tetapi cuaca sudah cerah.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Kembali dan mulai membangun ulang pondasi.",
            score: 0,
            correct: false,
            feedback: "Tanpa kajian geoteknik, membangun ulang dapat membahayakan penghuni lagi.",
          },
          {
            id: "b",
            text: "Tetap di tempat aman sampai dinyatakan boleh kembali dan ikuti rekomendasi teknis.",
            score: 3,
            correct: true,
            feedback: "Tepat. Cuaca cerah tidak otomatis berarti lereng stabil.",
          },
          {
            id: "c",
            text: "Membuka jalan desa untuk kendaraan berat tanpa pemeriksaan.",
            score: 0,
            correct: false,
            feedback: "Beban kendaraan berat dapat memicu longsor pada lereng yang tidak stabil.",
          },
        ],
      },
    ],
  },
  {
    id: "tornado",
    kind: "tornado",
    title: "Puting beliung saat hujan sore",
    intro:
      "Langit menghitam, angin berputar, dan awan menjulang di atas permukiman. Warga mulai berlarian ke jalan.",
    steps: [
      {
        id: "p1",
        context: "Awan gelap berputar terlihat mendekat dari arah sawah.",
        prompt: "Apa langkah pertama Anda?",
        options: [
          {
            id: "a",
            text: "Merekam video dari atap rumah agar terlihat jelas.",
            score: 0,
            correct: false,
            feedback: "Atap adalah tempat paling berisiko. Cari perlindungan di bangunan permanen.",
          },
          {
            id: "b",
            text: "Masuk ke ruang tengah lantai dasar bangunan permanen, jauh dari jendela.",
            score: 3,
            correct: true,
            feedback: "Tepat. Ruang dalam tanpa jendela melindungi dari kaca dan puing yang beterbangan.",
          },
          {
            id: "c",
            text: "Bersepeda ke ujung desa untuk melihat arah angin.",
            score: 0,
            correct: false,
            feedback: "Berada di luar saat puting beliung mendekat sangat berbahaya.",
          },
        ],
      },
      {
        id: "p2",
        context: "Angin makin kencang dan atap seng beterbangan. Anda masih di luar rumah.",
        prompt: "Apa yang Anda lakukan?",
        options: [
          {
            id: "a",
            text: "Berlindung di bawah pohon besar.",
            score: 0,
            correct: false,
            feedback: "Pohon dapat tumbang atau kehilangan dahan. Jangan berlindung di bawahnya.",
          },
          {
            id: "b",
            text: "Berbaring di parit atau tanah rendah, melindungi kepala, jauh dari pohon dan tiang.",
            score: 3,
            correct: true,
            feedback: "Benar. Tempat rendah mengurangi paparan angin dan puing.",
          },
          {
            id: "c",
            text: "Berlari menyusuri jalan terbuka sambil membawa payung.",
            score: 0,
            correct: false,
            feedback: "Jalan terbuka dan payung justru menambah risiko terkena puing.",
          },
        ],
      },
      {
        id: "p3",
        context: "Pusaran lewat. Kabel listrik putus di jalan dan atap tetangga runtuh.",
        prompt: "Apa prioritas Anda?",
        options: [
          {
            id: "a",
            text: "Menyentuh kabel untuk memindahkannya dari jalan.",
            score: 0,
            correct: false,
            feedback: "Kabel putus dapat masih bertegangan. Jangan menyentuhnya.",
          },
          {
            id: "b",
            text: "Jauhi kabel, laporkan ke petugas, dan bantu warga dari area yang aman.",
            score: 3,
            correct: true,
            feedback: "Tepat. Keselamatan diri dan pelaporan cepat mencegah korban tambahan.",
          },
          {
            id: "c",
            text: "Menaiki atap rumah sendiri untuk memeriksa kerusakan.",
            score: 0,
            correct: false,
            feedback: "Struktur yang rusak belum tentu stabil. Tunggu petugas.",
          },
        ],
      },
    ],
  },
];

export const SIMULATOR_DISCLAIMER =
  "Materi edukasi umum, bukan prosedur resmi dan bukan sertifikasi. Ikuti arahan pemerintah, BPBD, BMKG, dan PVMBG dalam situasi nyata.";
