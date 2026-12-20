import { haversineKm, type LatLng } from "@/lib/geo";
import { readJson, writeJson } from "@/lib/storage";

export interface EmergencyContact {
  id: string;
  label: string;
  value: string;
  note?: string;
  isRegional?: boolean;
}

interface RegionalBpbd {
  region: string;
  lat: number;
  lng: number;
  bpbdLabel: string;
  bpbdPhone: string;
  healthLabel: string;
  healthPhone: string;
}

/**
 * Direktori nomor panggilan darurat resmi nasional & BPBD provinsi utama Indonesia.
 * Dipilih otomatis berdasarkan koordinat rumah terdekat pengguna.
 */
const REGIONAL_BPBD: RegionalBpbd[] = [
  {
    region: "DI Yogyakarta",
    lat: -7.7956,
    lng: 110.3695,
    bpbdLabel: "BPBD DI Yogyakarta",
    bpbdPhone: "(0274) 555585",
    healthLabel: "PSC 119 DIY (Ambulans / Kesehatan)",
    healthPhone: "119",
  },
  {
    region: "Jawa Barat",
    lat: -6.9175,
    lng: 107.6191,
    bpbdLabel: "BPBD Provinsi Jawa Barat",
    bpbdPhone: "(022) 7310636",
    healthLabel: "PSC 119 Jawa Barat (Kesehatan)",
    healthPhone: "119",
  },
  {
    region: "DKI Jakarta",
    lat: -6.2088,
    lng: 106.8456,
    bpbdLabel: "BPBD DKI Jakarta (Jakarta Siaga)",
    bpbdPhone: "112",
    healthLabel: "Ambulans Gawat Darurat DKI",
    healthPhone: "119",
  },
  {
    region: "Jawa Tengah",
    lat: -7.0051,
    lng: 110.4381,
    bpbdLabel: "BPBD Provinsi Jawa Tengah",
    bpbdPhone: "(024) 3519904",
    healthLabel: "PSC 119 Jawa Tengah",
    healthPhone: "119",
  },
  {
    region: "Jawa Timur",
    lat: -7.2575,
    lng: 112.7521,
    bpbdLabel: "BPBD Provinsi Jawa Timur",
    bpbdPhone: "(031) 8550222",
    healthLabel: "PSC 119 Jawa Timur",
    healthPhone: "119",
  },
  {
    region: "Bali",
    lat: -8.6705,
    lng: 115.2126,
    bpbdLabel: "BPBD Provinsi Bali",
    bpbdPhone: "(0361) 251177",
    healthLabel: "PSC 119 Bali",
    healthPhone: "119",
  },
  {
    region: "Sumatera Barat",
    lat: -0.9471,
    lng: 100.4172,
    bpbdLabel: "BPBD Provinsi Sumatera Barat",
    bpbdPhone: "(0751) 890720",
    healthLabel: "PSC 119 Sumatera Barat",
    healthPhone: "119",
  },
  {
    region: "Sumatera Utara",
    lat: 3.5952,
    lng: 98.6722,
    bpbdLabel: "BPBD Provinsi Sumatera Utara",
    bpbdPhone: "(061) 8468015",
    healthLabel: "PSC 119 Sumatera Utara",
    healthPhone: "119",
  },
  {
    region: "Sulawesi Tengah",
    lat: -0.8917,
    lng: 119.8707,
    bpbdLabel: "BPBD Provinsi Sulawesi Tengah",
    bpbdPhone: "(0451) 421113",
    healthLabel: "PSC 119 Sulawesi Tengah",
    healthPhone: "119",
  },
  {
    region: "Sulawesi Utara",
    lat: 1.4748,
    lng: 124.8421,
    bpbdLabel: "BPBD Provinsi Sulawesi Utara",
    bpbdPhone: "(0431) 863201",
    healthLabel: "PSC 119 Sulawesi Utara",
    healthPhone: "119",
  },
  {
    region: "Maluku Utara",
    lat: 0.7893,
    lng: 127.387,
    bpbdLabel: "BPBD Provinsi Maluku Utara",
    bpbdPhone: "(0921) 3121112",
    healthLabel: "PSC 119 Maluku Utara",
    healthPhone: "119",
  },
  {
    region: "Nusa Tenggara Timur",
    lat: -10.1772,
    lng: 123.607,
    bpbdLabel: "BPBD Provinsi NTT",
    bpbdPhone: "(0380) 832070",
    healthLabel: "PSC 119 NTT",
    healthPhone: "119",
  },
  {
    region: "Nusa Tenggara Barat",
    lat: -8.5833,
    lng: 116.1167,
    bpbdLabel: "BPBD Provinsi NTB",
    bpbdPhone: "(0370) 646972",
    healthLabel: "PSC 119 NTB",
    healthPhone: "119",
  },
  {
    region: "Sulawesi Selatan",
    lat: -5.1477,
    lng: 119.4327,
    bpbdLabel: "BPBD Provinsi Sulawesi Selatan",
    bpbdPhone: "(0411) 855117",
    healthLabel: "PSC 119 Makassar / Sulsel",
    healthPhone: "119",
  },
];

export interface CustomLocalNumbers {
  desaOrBpbd: string;
  puskesmas: string;
}

const CUSTOM_KEY = "loka.local-numbers.v1";

export function readCustomLocalNumbers(): CustomLocalNumbers {
  const saved = readJson<Partial<CustomLocalNumbers>>(CUSTOM_KEY);
  return {
    desaOrBpbd: typeof saved?.desaOrBpbd === "string" ? saved.desaOrBpbd : "",
    puskesmas: typeof saved?.puskesmas === "string" ? saved.puskesmas : "",
  };
}

export function saveCustomLocalNumbers(next: CustomLocalNumbers): void {
  writeJson(CUSTOM_KEY, next);
}

export function findNearestRegionalBpbd(home: LatLng | null): { entry: RegionalBpbd; km: number } | null {
  if (!home) return null;
  let best: { entry: RegionalBpbd; km: number } | null = null;
  for (const entry of REGIONAL_BPBD) {
    const km = haversineKm(home, { lat: entry.lat, lng: entry.lng });
    if (!best || km < best.km) best = { entry, km };
  }
  return best;
}

/**
 * Mengembalikan daftar nomor darurat yang lengkap, selalu bisa dihubungi,
 * dan otomatis menyesuaikan dengan wilayah terdekat dari lokasi rumah pengguna.
 */
export function resolveEmergencyContacts(
  home: LatLng | null,
  custom?: CustomLocalNumbers,
): { regionName: string | null; contacts: EmergencyContact[] } {
  const nearest = findNearestRegionalBpbd(home);
  const customBpbd = custom?.desaOrBpbd.trim();
  const customHealth = custom?.puskesmas.trim();

  const contacts: EmergencyContact[] = [
    {
      id: "nasional-112",
      label: "Panggilan Darurat Nasional",
      value: "112",
      note: "Bebas pulsa, 24 jam",
    },
    {
      id: "bnpb-117",
      label: "Call Center BNPB (Kebencanaan)",
      value: "117",
      note: "Pusdalops Nasional",
    },
    {
      id: "basarnas-115",
      label: "BASARNAS (SAR & Evakuasi)",
      value: "115",
      note: "Pencarian & pertolongan",
    },
    {
      id: "damkar-113",
      label: "Pemadam Kebakaran",
      value: "113",
      note: "Darurat kebakaran & penyelamatan",
    },
    {
      id: "bpbd-lokal",
      label: customBpbd
        ? "BPBD / Desa (Tersimpan)"
        : nearest
          ? nearest.entry.bpbdLabel
          : "BPBD / Call Center BNPB",
      value: customBpbd || nearest?.entry.bpbdPhone || "117",
      note: customBpbd
        ? "Nomor lokal yang Anda simpan"
        : nearest
          ? `Wilayah terdekat (${nearest.entry.region})`
          : "Atur lokasi rumah untuk nomor BPBD wilayah",
      isRegional: true,
    },
    {
      id: "kesehatan-lokal",
      label: customHealth
        ? "Puskesmas / Klinik (Tersimpan)"
        : nearest
          ? nearest.entry.healthLabel
          : "Ambulans & Medis Darurat (PSC)",
      value: customHealth || nearest?.entry.healthPhone || "119",
      note: customHealth
        ? "Nomor lokal yang Anda simpan"
        : nearest
          ? `Layanan medis darurat ${nearest.entry.region}`
          : "Layanan medis darurat Kemenkes",
      isRegional: true,
    },
  ];

  return {
    regionName: nearest ? nearest.entry.region : null,
    contacts,
  };
}
