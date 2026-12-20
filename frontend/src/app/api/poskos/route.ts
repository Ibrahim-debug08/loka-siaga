import { NextResponse } from "next/server";
import { buildPoskoMeta, type Posko } from "@loka/shared";

const DEFAULT_POSKOS: Posko[] = [
  {
    id: "posko-kaliurang-01",
    name: "Posko Utama Kaliurang",
    village: "Hargobinangun, Pakem, Sleman",
    lat: -7.5994,
    lng: 110.4272,
    capacity: 250,
    route_status: "terbuka",
    logistics_needs: "Masker N95, air bersih, selimut, obat tetes mata",
    contact: "0812-2700-1120",
    owner_id: "demo-relawan",
    owner_name: "Relawan Merapi",
    created_at: "2026-12-08T08:00:00.000Z",
    updated_at: "2026-12-08T08:00:00.000Z",
    photos: [],
  },
  {
    id: "posko-cangkringan-02",
    name: "Posko Cangkringan",
    village: "Glagaharjo, Cangkringan, Sleman",
    lat: -7.6512,
    lng: 110.459,
    capacity: 180,
    route_status: "terbuka",
    logistics_needs: "Logistik makanan siap saji, popok bayi, senter",
    contact: "0813-2811-4409",
    owner_id: "demo-relawan",
    owner_name: "Relawan Sleman",
    created_at: "2026-12-08T07:30:00.000Z",
    updated_at: "2026-12-08T07:30:00.000Z",
    photos: [],
  },
  {
    id: "posko-cisolok-03",
    name: "Posko Desa Cisolok",
    village: "Cisolok, Sukabumi, Jawa Barat",
    lat: -6.952,
    lng: 106.453,
    capacity: 120,
    route_status: "terbatas",
    logistics_needs: "Terpal, matras, paket P3K, air minum kemasan",
    contact: "0857-2109-8831",
    owner_id: "demo-relawan",
    owner_name: "Relawan Sukabumi",
    created_at: "2026-12-08T06:45:00.000Z",
    updated_at: "2026-12-08T06:45:00.000Z",
    photos: [],
  },
];

export async function GET() {
  return NextResponse.json(
    {
      data: DEFAULT_POSKOS,
      meta: buildPoskoMeta(new Date().toISOString()),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
