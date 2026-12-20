import type { Earthquake, HazardData, HazardLevel, Tsunami, Volcano } from "@loka/shared";
import { MagmaUpstreamError, type MagmaProvider, type ProviderHazardSnapshot } from "./types.js";

const BMKG_FELT_URL = "https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json";
const BMKG_M5_URL = "https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json";
const MAGMA_VOLCANO_URL = "https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas";

const USER_AGENT = "LOKA-SIAGA/1.0 (Open-Source Geological Resilience App)";

interface VolcanoGeo {
  lat: number;
  lng: number;
  elevation_m: number;
}

/**
 * Koordinat dan elevasi standar gunungapi aktif Indonesia (rujukan PVMBG / GVP)
 * untuk memetakan daftar status langsung dari halaman tingkat-aktivitas MAGMA Indonesia.
 */
const VOLCANO_CATALOG: Record<string, VolcanoGeo> = {
  "agung": { lat: -8.343, lng: 115.508, elevation_m: 3031 },
  "ambang": { lat: 0.75, lng: 124.42, elevation_m: 1795 },
  "anak krakatau": { lat: -6.102, lng: 105.423, elevation_m: 157 },
  "anak ranakah": { lat: -8.62, lng: 120.52, elevation_m: 2350 },
  "arjuno welirang": { lat: -7.725, lng: 112.575, elevation_m: 3339 },
  "awu": { lat: 3.689, lng: 125.447, elevation_m: 1320 },
  "banda api": { lat: -4.523, lng: 129.881, elevation_m: 640 },
  "batur": { lat: -8.242, lng: 115.375, elevation_m: 1717 },
  "batutara": { lat: -7.792, lng: 123.579, elevation_m: 748 },
  "bromo": { lat: -7.942, lng: 112.953, elevation_m: 2329 },
  "bur ni telong": { lat: 4.769, lng: 96.821, elevation_m: 2624 },
  "cereme": { lat: -6.892, lng: 108.4, elevation_m: 3078 },
  "ciremai": { lat: -6.892, lng: 108.4, elevation_m: 3078 },
  "colo": { lat: -0.162, lng: 121.608, elevation_m: 507 },
  "dempo": { lat: -4.016, lng: 103.128, elevation_m: 3173 },
  "dieng": { lat: -7.2, lng: 109.92, elevation_m: 2565 },
  "dukono": { lat: 1.693, lng: 127.894, elevation_m: 1229 },
  "ebulobo": { lat: -8.82, lng: 121.18, elevation_m: 2124 },
  "egon": { lat: -8.676, lng: 122.455, elevation_m: 1703 },
  "galunggung": { lat: -7.25, lng: 108.058, elevation_m: 2168 },
  "gamalama": { lat: 0.808, lng: 127.333, elevation_m: 1715 },
  "gamkonora": { lat: 1.375, lng: 127.535, elevation_m: 1635 },
  "gede": { lat: -6.78, lng: 106.98, elevation_m: 2958 },
  "guntur": { lat: -7.143, lng: 107.84, elevation_m: 2249 },
  "ibu": { lat: 1.488, lng: 127.63, elevation_m: 1325 },
  "ijen": { lat: -8.058, lng: 114.242, elevation_m: 2386 },
  "ili boleng": { lat: -8.342, lng: 123.258, elevation_m: 1659 },
  "ili lewotolok": { lat: -8.272, lng: 123.505, elevation_m: 1423 },
  "ili werung": { lat: -8.532, lng: 123.572, elevation_m: 1018 },
  "inielika": { lat: -8.73, lng: 120.98, elevation_m: 1559 },
  "inierie": { lat: -8.875, lng: 120.95, elevation_m: 2245 },
  "iya": { lat: -8.897, lng: 121.645, elevation_m: 637 },
  "kaba": { lat: -3.52, lng: 102.62, elevation_m: 1952 },
  "karangetang": { lat: 2.78, lng: 125.4, elevation_m: 1784 },
  "kelimutu": { lat: -8.77, lng: 121.82, elevation_m: 1639 },
  "kelud": { lat: -7.93, lng: 112.308, elevation_m: 1731 },
  "kerinci": { lat: -1.697, lng: 101.264, elevation_m: 3805 },
  "lamongan": { lat: -7.979, lng: 113.342, elevation_m: 1651 },
  "lereboleng": { lat: -8.358, lng: 122.842, elevation_m: 1095 },
  "lewotobi laki-laki": { lat: -8.542, lng: 122.775, elevation_m: 1584 },
  "lewotobi perempuan": { lat: -8.555, lng: 122.783, elevation_m: 1703 },
  "lokon": { lat: 1.358, lng: 124.792, elevation_m: 1580 },
  "mahawu": { lat: 1.358, lng: 124.858, elevation_m: 1324 },
  "marapi": { lat: -0.381, lng: 100.473, elevation_m: 2891 },
  "merapi": { lat: -7.5407, lng: 110.4461, elevation_m: 2930 },
  "papandayan": { lat: -7.32, lng: 107.73, elevation_m: 2665 },
  "peuet sague": { lat: 4.914, lng: 96.329, elevation_m: 2801 },
  "raung": { lat: -8.125, lng: 114.042, elevation_m: 3332 },
  "rinjani": { lat: -8.42, lng: 116.47, elevation_m: 3726 },
  "rokatenda": { lat: -8.32, lng: 121.708, elevation_m: 875 },
  "ruang": { lat: 2.303, lng: 125.367, elevation_m: 725 },
  "salak": { lat: -6.72, lng: 106.73, elevation_m: 2211 },
  "sangeangapi": { lat: -8.2, lng: 119.07, elevation_m: 1949 },
  "semeru": { lat: -8.108, lng: 112.922, elevation_m: 3676 },
  "seulawah agam": { lat: 5.448, lng: 95.658, elevation_m: 1810 },
  "sinabung": { lat: 3.17, lng: 98.392, elevation_m: 2460 },
  "sindoro": { lat: -7.3, lng: 109.992, elevation_m: 3150 },
  "sirung": { lat: -8.508, lng: 124.13, elevation_m: 862 },
  "slamet": { lat: -7.242, lng: 109.208, elevation_m: 3428 },
  "soputan": { lat: 1.112, lng: 124.737, elevation_m: 1785 },
  "sorikmarapi": { lat: 0.686, lng: 99.539, elevation_m: 2145 },
  "sumbing": { lat: -7.384, lng: 110.07, elevation_m: 3371 },
  "talang": { lat: -0.978, lng: 100.679, elevation_m: 2597 },
  "tambora": { lat: -8.25, lng: 118.0, elevation_m: 2850 },
  "tandikat": { lat: -0.433, lng: 100.317, elevation_m: 2438 },
  "tangkuban parahu": { lat: -6.77, lng: 107.6, elevation_m: 2084 },
  "tangkuban perahu": { lat: -6.77, lng: 107.6, elevation_m: 2084 },
  "tongkoko": { lat: 1.52, lng: 125.2, elevation_m: 1149 },
  "wurlali": { lat: -7.125, lng: 128.675, elevation_m: 868 },
};

const KNOWN_SAFE_RADIUS_KM: Record<string, number> = {
  "merapi": 5,
  "semeru": 5,
  "awu": 5,
  "lewotobi-laki-laki": 5,
  "ibu": 4,
  "dukono": 3,
  "marapi": 3,
  "karangetang": 2.5,
  "ili-lewotolok": 2,
  "anak-krakatau": 2,
  "bromo": 1,
};

function referenceRadiusKm(slug: string, level: HazardLevel): number {
  if (slug in KNOWN_SAFE_RADIUS_KM) return KNOWN_SAFE_RADIUS_KM[slug]!;
  if (level === 4) return 5;
  if (level === 3) return 4;
  if (level === 2) return 2;
  return 1;
}

const LEVEL_LABEL: Record<HazardLevel, string> = {
  1: "Normal",
  2: "Waspada",
  3: "Siaga",
  4: "Awas",
};

const LEVEL_RECOMMENDATION: Record<HazardLevel, string> = {
  4: "Status Level IV (Awas) dari PVMBG. Patuhi radius bahaya dan arahan evakuasi resmi dari BPBD serta PVMBG setempat.",
  3: "Status Level III (Siaga) dari PVMBG. Jauhi radius rekomendasi kawah, siapkan tas siaga, dan pantau laporan terbaru MAGMA Indonesia.",
  2: "Status Level II (Waspada) dari PVMBG. Masyarakat dan wisatawan agar tidak mendekati area kawah aktif dan mengikuti imbauan PVMBG.",
  1: "Status Level I (Normal) dari PVMBG. Tetap berhati-hati terhadap gas vulkanik di sekitar bibir kawah.",
};

interface BmkgGempaRow {
  Tanggal?: string;
  Jam?: string;
  DateTime?: string;
  Coordinates?: string;
  Magnitude?: string;
  Kedalaman?: string;
  Wilayah?: string;
  Potensi?: string;
  Dirasakan?: string;
}

interface BmkgResponse {
  Infogempa?: {
    gempa?: BmkgGempaRow | BmkgGempaRow[];
  };
}

function parseCoords(raw?: string): { lat: number; lng: number } | null {
  if (!raw) return null;
  const [latStr, lngStr] = raw.split(",").map((s) => s.trim());
  const lat = Number(latStr);
  const lng = Number(lngStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

function parseDepthKm(raw?: string): number {
  if (!raw) return 10;
  const match = raw.match(/[\d.]+/);
  const val = match ? Number(match[0]) : 10;
  return Number.isFinite(val) && val >= 0 ? val : 10;
}

function normalizeIso(raw?: string): string {
  if (!raw) return new Date().toISOString();
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function shortEqTitle(region: string): string {
  const cleaned = region
    .replace(/^Pusat gempa berada di (laut|darat)\s+/i, "")
    .replace(/^\d+\s*km\s+[a-zA-Z]+\s+/i, "")
    .trim();
  if (!cleaned) return "Gempabumi Indonesia";
  const titled = cleaned
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bDiy\b/g, "DIY")
    .replace(/\bNtt\b/g, "NTT")
    .replace(/\bNtb\b/g, "NTB")
    .replace(/\bDki\b/g, "DKI");
  return `Gempabumi ${titled}`;
}

function provinceFromRegion(region: string): string {
  const dash = region.split("-");
  if (dash.length >= 2) {
    const tail = dash[dash.length - 1]!.trim();
    if (tail.length >= 2 && tail.length <= 40) return tail;
  }
  return region.slice(0, 48);
}

async function fetchBmkg(): Promise<{ earthquakes: Earthquake[]; tsunamis: Tsunami[] }> {
  const [feltRes, m5Res] = await Promise.all([
    fetch(BMKG_FELT_URL, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(10_000) }),
    fetch(BMKG_M5_URL, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(10_000) }),
  ]);

  const rowsByKey = new Map<string, BmkgGempaRow>();

  const absorb = async (res: Response) => {
    if (!res.ok) return;
    const json = (await res.json()) as BmkgResponse;
    const list = json.Infogempa?.gempa;
    const arr = Array.isArray(list) ? list : list ? [list] : [];
    for (const row of arr) {
      if (!row.DateTime || !row.Coordinates) continue;
      const key = `${row.DateTime}|${row.Coordinates}`;
      const prev = rowsByKey.get(key);
      rowsByKey.set(key, {
        ...prev,
        ...row,
        Dirasakan: row.Dirasakan || prev?.Dirasakan,
        Potensi: row.Potensi || prev?.Potensi,
      });
    }
  };

  await Promise.all([absorb(feltRes), absorb(m5Res)]);
  if (rowsByKey.size === 0) {
    throw new MagmaUpstreamError("BMKG TEWS tidak mengembalikan data gempabumi");
  }

  const earthquakes: Earthquake[] = [];
  const tsunamis: Tsunami[] = [];

  const sorted = [...rowsByKey.values()]
    .sort((a, b) => new Date(b.DateTime ?? 0).getTime() - new Date(a.DateTime ?? 0).getTime())
    .slice(0, 18);

  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i]!;
    const coords = parseCoords(row.Coordinates);
    if (!coords) continue;
    const mag = Number(row.Magnitude);
    if (!Number.isFinite(mag) || mag < 0 || mag > 10) continue;
    const depth = parseDepthKm(row.Kedalaman);
    const region = (row.Wilayah ?? "Wilayah Indonesia").trim();
    const publishedAt = normalizeIso(row.DateTime);
    const felt = row.Dirasakan?.trim() || "Belum ada laporan dirasakan";
    const potential = row.Potensi?.trim() || "Tidak berpotensi tsunami";
    const isTsunamiRisk =
      /berpotensi tsunami/i.test(potential) && !/tidak berpotensi tsunami/i.test(potential);

    const idBase = publishedAt.replace(/[^0-9]/g, "").slice(0, 14);
    const eq: Earthquake = {
      id: `bmkg-eq-${idBase}-${i}`,
      kind: "earthquake",
      name: shortEqTitle(region),
      lat: coords.lat,
      lng: coords.lng,
      province: provinceFromRegion(region),
      magnitude: mag,
      depth_km: depth,
      region,
      felt,
      tsunami_potential: potential,
      status_label: isTsunamiRisk ? "Berpotensi tsunami" : potential,
      level: null,
      published_at: publishedAt,
      description: `Data langsung BMKG (${row.Tanggal ?? ""} ${row.Jam ?? ""}). Magnitudo ${mag.toFixed(1)}, kedalaman ${depth} km, wilayah ${region}.`,
      recommendation: isTsunamiRisk
        ? "Segera menjauh dari pantai dan menuju tempat tinggi sesuai arahan BMKG dan BPBD setempat."
        : "Periksa kondisi bangunan sekitar dan tetap waspada terhadap gempa susulan. Ikuti pembaruan resmi BMKG.",
    };
    earthquakes.push(eq);

    if (isTsunamiRisk) {
      tsunamis.push({
        id: `bmkg-ts-${idBase}-${i}`,
        kind: "tsunami",
        name: `Peringatan Tsunami ${provinceFromRegion(region)}`,
        lat: coords.lat,
        lng: coords.lng,
        province: provinceFromRegion(region),
        region,
        wave_height_m: null,
        potential,
        status_label: "Waspada Tsunami",
        level: 3,
        published_at: publishedAt,
        description: `Peringatan dari BMKG terkait gempabumi M ${mag.toFixed(1)} di ${region}.`,
        recommendation: "Segera evakuasi menjauhi garis pantai dan muara sungai menuju dataran lebih tinggi.",
      });
    }
  }

  return { earthquakes, tsunamis };
}

function lookupVolcanoGeo(name: string): VolcanoGeo | null {
  const key = name.trim().toLowerCase().replace(/^gunung\s+/i, "").replace(/\s+/g, " ");
  return VOLCANO_CATALOG[key] ?? null;
}

async function fetchMagmaVolcanoes(): Promise<Volcano[]> {
  const res = await fetch(MAGMA_VOLCANO_URL, {
    headers: { "user-agent": USER_AGENT, accept: "text/html" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    throw new MagmaUpstreamError(`MAGMA Indonesia merespons HTTP ${res.status}`, res.status);
  }
  const html = await res.text();

  const markers: { level: HazardLevel; token: string }[] = [
    { level: 4, token: ">Level IV (Awas)</a>" },
    { level: 3, token: ">Level III (Siaga)</a>" },
    { level: 2, token: ">Level II (Waspada)</a>" },
    { level: 1, token: ">Level I (Normal)</a>" },
  ];

  const positions = markers.map((m) => ({ ...m, pos: html.indexOf(m.token) }));
  const nowIso = new Date().toISOString();
  const volcanoes: Volcano[] = [];
  const seen = new Set<string>();
  const rowRegex =
    /([^\n<>]{2,70})\s*-\s*([^\n<>]{2,80})\s*<a href="(https:\/\/magma\.esdm\.go\.id\/v1\/gunung-api\/laporan\/\d+[^"]*)"/g;

  for (let i = 0; i < positions.length; i++) {
    const current = positions[i]!;
    if (current.pos === -1) continue;
    const nextPos = positions.slice(i + 1).find((p) => p.pos > current.pos)?.pos ?? html.length;
    const section = html.slice(current.pos, nextPos);

    let normalAdded = 0;
    let match: RegExpExecArray | null;
    rowRegex.lastIndex = 0;

    while ((match = rowRegex.exec(section)) !== null) {
      const rawName = match[1]!.replace(/\s+/g, " ").trim();
      const rawProvince = match[2]!.replace(/\s+/g, " ").trim();
      const reportUrl = match[3]!.trim();

      if (!rawName || rawName.length < 2) continue;
      const slug = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      if (seen.has(slug)) continue;

      const geo = lookupVolcanoGeo(rawName);
      if (!geo) continue;

      // Tampilkan seluruh gunung Level IV/III/II dan maksimal 6 gunung Level I agar peta tetap rapi.
      if (current.level === 1 && normalAdded >= 6) continue;
      if (current.level === 1) normalAdded++;

      seen.add(slug);
      volcanoes.push({
        id: `magma-vol-${slug}`,
        kind: "volcano",
        name: rawName.toLowerCase().startsWith("gunung ") ? rawName : `Gunung ${rawName}`,
        lat: geo.lat,
        lng: geo.lng,
        province: rawProvince || "Indonesia",
        elevation_m: geo.elevation_m,
        status_label: LEVEL_LABEL[current.level],
        level: current.level,
        safe_radius_km: referenceRadiusKm(slug, current.level),
        published_at: nowIso,
        description: `Status langsung dari MAGMA Indonesia (PVMBG): Level ${current.level} (${LEVEL_LABEL[current.level]}) di ${rawProvince}. Laporan resmi: ${reportUrl}`,
        recommendation: LEVEL_RECOMMENDATION[current.level],
      });
    }
  }

  if (volcanoes.length === 0) {
    throw new MagmaUpstreamError("Tidak dapat memetakan daftar gunungapi dari halaman MAGMA Indonesia");
  }

  return volcanoes;
}

/**
 * Provider data langsung publik:
 * - Gempabumi & potensi tsunami: BMKG Open Data TEWS (JSON resmi tanpa API key)
 * - Tingkat aktivitas gunungapi: MAGMA Indonesia, PVMBG (halaman tingkat-aktivitas resmi)
 * - Gerakan tanah & puting beliung: dikembalikan kosong (jujur, tidak mengarang kejadian)
 */
export class LivePublicProvider implements MagmaProvider {
  readonly name = "magma" as const;

  async fetchHazards(): Promise<ProviderHazardSnapshot> {
    const [bmkgResult, magmaResult] = await Promise.allSettled([fetchBmkg(), fetchMagmaVolcanoes()]);

    const earthquakes = bmkgResult.status === "fulfilled" ? bmkgResult.value.earthquakes : [];
    const tsunamis = bmkgResult.status === "fulfilled" ? bmkgResult.value.tsunamis : [];
    const volcanoes = magmaResult.status === "fulfilled" ? magmaResult.value : [];

    if (earthquakes.length === 0 && volcanoes.length === 0) {
      throw new MagmaUpstreamError("Gagal mengambil data langsung dari BMKG dan MAGMA Indonesia");
    }

    const data: HazardData = {
      volcanoes,
      earthquakes,
      tsunamis,
      ground_movements: [],
      tornadoes: [],
    };

    const timestamps = [...volcanoes, ...earthquakes, ...tsunamis]
      .map((item) => new Date(item.published_at).getTime())
      .filter((t) => Number.isFinite(t));
    const latest = timestamps.length > 0 ? Math.max(...timestamps) : Date.now();

    return {
      data,
      publishedAt: new Date(latest),
    };
  }
}
