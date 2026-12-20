"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import type { HazardMeta } from "@loka/shared";
import { HazardResponseSchema } from "@loka/shared";
import { Check, Copy, Download, Printer, Save } from "lucide-react";
import { useHomeLocation } from "@/lib/use-home";
import { formatCoord, formatDateTimeWib } from "@/lib/format";
import { BAG_ITEMS } from "@/data/sop";
import { readCustomLocalNumbers, resolveEmergencyContacts, type CustomLocalNumbers } from "@/data/local-emergency";
import { readJson, STORAGE_KEYS, writeJson } from "@/lib/storage";
import { AlertNote, Field, TextInput, buttonClass } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

interface FamilyCard {
  family: string;
  meetingPoint: string;
  contacts: string;
  notes: string;
}

interface BagSnapshot {
  checked?: Record<string, boolean>;
  custom?: string[];
}

const EMPTY: FamilyCard = { family: "", meetingPoint: "", contacts: "", notes: "" };

export function KartuSiaga() {
  const { home, loaded } = useHomeLocation();
  const [card, setCard] = useState<FamilyCard>(EMPTY);
  const [bagState, setBagState] = useState<BagSnapshot>({});
  const [customNumbers, setCustomNumbers] = useState<CustomLocalNumbers>({ desaOrBpbd: "", puskesmas: "" });
  const [inkSaver, setInkSaver] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [meta, setMeta] = useState<HazardMeta | null>(null);

  useEffect(() => {
    const loadLocal = () => {
      const saved = readJson<FamilyCard>(STORAGE_KEYS.contacts);
      if (saved && typeof saved === "object") setCard({ ...EMPTY, ...saved });
      const savedBag = readJson<BagSnapshot>(STORAGE_KEYS.bag);
      if (savedBag && typeof savedBag === "object") setBagState(savedBag);
      setCustomNumbers(readCustomLocalNumbers());
    };
    loadLocal();
    const raw = readJson<unknown>(STORAGE_KEYS.hazardSnapshot);
    if (raw) {
      const parsed = HazardResponseSchema.safeParse(raw);
      if (parsed.success) setMeta(parsed.data.meta);
    }
    setReady(true);
    const onStorage = () => {
      const savedBag = readJson<BagSnapshot>(STORAGE_KEYS.bag);
      if (savedBag && typeof savedBag === "object") setBagState(savedBag);
      setCustomNumbers(readCustomLocalNumbers());
    };
    window.addEventListener("loka:storage", onStorage);
    return () => window.removeEventListener("loka:storage", onStorage);
  }, []);

  const allBagItems = useMemo(() => {
    const custom = Array.isArray(bagState.custom) ? bagState.custom : [];
    return [...BAG_ITEMS, ...custom];
  }, [bagState.custom]);

  const packedCount = useMemo(
    () => allBagItems.filter((item) => Boolean(bagState.checked?.[item])).length,
    [allBagItems, bagState.checked],
  );

  const { contacts: resolvedEmergency } = useMemo(
    () => resolveEmergencyContacts(home, customNumbers),
    [home, customNumbers],
  );
  const printNumbers = useMemo(
    () => [
      resolvedEmergency[0]!,
      resolvedEmergency[4]!,
      resolvedEmergency[5]!,
    ],
    [resolvedEmergency],
  );

  const filledCoreCount = [
    card.family.trim().length > 0,
    card.meetingPoint.trim().length > 0,
    card.contacts.trim().length > 0,
    Boolean(home),
  ].filter(Boolean).length;
  const isPrintReady = filledCoreCount === 4;

  const qrPayload = useMemo(() => {
    const lines = [
      "LOKA-SIAGA | Kartu Siaga Keluarga",
      `Keluarga: ${card.family || "-"}`,
      home ? `Rumah: ${home.label} (${formatCoord(home.lat, home.lng)})` : "Rumah: belum diatur",
      `Titik kumpul: ${card.meetingPoint || "-"}`,
      `Kontak darurat: ${card.contacts || "112"}`,
      card.notes ? `Catatan: ${card.notes}` : "",
      "Aplikasi ini bukan kanal peringatan resmi PVMBG.",
    ].filter(Boolean);
    return lines.join("\n");
  }, [card, home]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void QRCode.toDataURL(qrPayload, { margin: 1, width: 240, color: { dark: "#171715", light: "#FFFFFF" } })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrPayload, ready]);

  const save = () => {
    writeJson(STORAGE_KEYS.contacts, card);
    setNotice("Data kartu tersimpan di perangkat ini.");
  };

  const copyCardText = async () => {
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice("Clipboard tidak tersedia di browser ini.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold leading-none sm:text-3xl">Kartu Siaga Keluarga</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Isi rencana keluarga, cetak A5 untuk ditempel di dekat pintu, unduh QR, atau salin ringkasannya ke grup
            keluarga. QR memuat teks biasa yang dapat dibaca tanpa internet.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => void copyCardText()} className={buttonClass("secondary")}>
            {copied ? <Check size={14} className="text-hazard-1" aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied ? "Ringkasan tersalin" : "Salin teks"}
          </button>
          {qr ? (
            <a href={qr} download="qr-kartu-siaga-loka.png" className={buttonClass("secondary")}>
              <Download size={14} aria-hidden /> Unduh QR
            </a>
          ) : null}
          <PrintButton label="Cetak A5" />
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
        <form
          className="panel no-print space-y-2.5 p-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
            <h2 className="font-heading text-sm font-bold">Isi rencana keluarga</h2>
            <span
              className={`mono-num rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                isPrintReady
                  ? "border-hazard-1/40 bg-tone-success text-hazard-1"
                  : "border-line bg-canvas text-ash"
              }`}
            >
              {isPrintReady ? "Siap cetak" : `${filledCoreCount}/4 lengkap`}
            </span>
          </div>

          <Field label="Nama keluarga / rumah tangga" htmlFor="kartu-family">
            <TextInput
              id="kartu-family"
              value={card.family}
              onChange={(e) => setCard({ ...card, family: e.target.value })}
              maxLength={80}
              placeholder="Nama keluarga Anda"
            />
          </Field>
          <Field label="Titik kumpul" htmlFor="kartu-meeting">
            <TextInput
              id="kartu-meeting"
              value={card.meetingPoint}
              onChange={(e) => setCard({ ...card, meetingPoint: e.target.value })}
              maxLength={120}
              placeholder="Balai desa / lapangan terdekat"
            />
          </Field>
          <Field label="Kontak darurat" htmlFor="kartu-contacts" hint="Nomor keluarga, tetangga, atau posko. Pisahkan dengan koma.">
            <TextInput
              id="kartu-contacts"
              value={card.contacts}
              onChange={(e) => setCard({ ...card, contacts: e.target.value })}
              maxLength={160}
              placeholder="08xx, 112"
            />
          </Field>
          <Field label="Catatan penting" htmlFor="kartu-notes" hint="Alergi, obat, lansia, atau kebutuhan khusus.">
            <TextInput
              id="kartu-notes"
              value={card.notes}
              onChange={(e) => setCard({ ...card, notes: e.target.value })}
              maxLength={160}
            />
          </Field>

          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-canvas px-3 py-2">
            <span className="text-[12.5px] font-semibold text-ink">Gaya lembar cetak A5</span>
            <div className="flex rounded-[8px] border border-line bg-surface p-0.5" role="group" aria-label="Pilih gaya cetak kartu">
              <button
                type="button"
                aria-pressed={!inkSaver}
                onClick={() => setInkSaver(false)}
                className={`min-h-8 rounded-[6px] px-2.5 text-[11.5px] font-semibold ${
                  !inkSaver ? "bg-brand text-brand-fg" : "text-ash hover:text-ink"
                }`}
              >
                Standar
              </button>
              <button
                type="button"
                aria-pressed={inkSaver}
                onClick={() => setInkSaver(true)}
                className={`min-h-8 rounded-[6px] px-2.5 text-[11.5px] font-semibold ${
                  inkSaver ? "bg-brand text-brand-fg" : "text-ash hover:text-ink"
                }`}
              >
                Hemat tinta
              </button>
            </div>
          </div>

          <button type="submit" className={buttonClass("primary", "w-full")}>
            <Save size={14} aria-hidden /> Simpan data kartu
          </button>
          {notice ? <AlertNote>{notice}</AlertNote> : null}
          {loaded && !home ? (
            <AlertNote tone="warning">
              Lokasi rumah belum diatur.{" "}
              <Link href="/jarak" className="font-semibold underline">
                Atur di Radar Jarak
              </Link>{" "}
              agar koordinat rumah muncul di kartu.
            </AlertNote>
          ) : null}
          <p className="text-[11px] leading-relaxed text-ash">
            Data kartu tersimpan lokal di perangkat. Daftar Tas Siaga di lembar A5 otomatis tersinkron dengan{" "}
            <Link href="/panduan#tas-siaga" className="font-medium text-ink underline">
              Pelacak Tas Siaga
            </Link>{" "}
            ({packedCount}/{allBagItems.length} tercentang).
          </p>
        </form>

        {/* Pratinjau kertas cetak selalu putih-hitam kontras tinggi dengan bayangan kertas lembut */}
        <div className="print-sheet relative mx-auto w-full max-w-[560px] rounded-[6px] border-2 border-[#142226] bg-white p-5 text-[#142226] shadow-md">
          <header className="flex items-start justify-between gap-3 border-b-2 border-[#171715] pb-2">
            <div>
              <p className="font-heading text-lg font-extrabold tracking-[0.14em] text-[#171715]">LOKA-SIAGA</p>
              <p className="font-mono text-[9px] uppercase tracking-wide text-[#57534e]">Kartu Siaga Keluarga · A5</p>
            </div>
            <div
              className={`border border-[#171715] px-2.5 py-1 text-right ${
                inkSaver ? "bg-white text-[#171715]" : "bg-[#171715] text-white"
              }`}
            >
              <p className={`font-mono text-[8px] uppercase tracking-wide ${inkSaver ? "text-[#57534e]" : "text-white/80"}`}>
                Darurat
              </p>
              <p className="mono-num font-heading text-xl font-extrabold leading-none">112</p>
            </div>
          </header>

          <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-[#d4cfc3] py-2">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534e]">Keluarga</p>
              <p className="truncate font-heading text-base font-bold">{card.family || "____________________"}</p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534e]">Rumah</p>
              <p className="text-[11px] leading-snug">
                {home ? `${home.label} · ${formatCoord(home.lat, home.lng)}` : "Belum diatur (isi melalui Radar Jarak)."}
              </p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534e]">Titik kumpul</p>
              <p className="text-[11px] leading-snug">{card.meetingPoint || "____________________"}</p>
            </div>
            <div className="shrink-0 text-center">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR ringkasan rencana siaga keluarga" width={104} height={104} className="border border-[#171715]" />
              ) : (
                <div className="grid h-[104px] w-[104px] place-items-center border border-[#d4cfc3] font-mono text-[9px] text-[#57534e]">
                  QR…
                </div>
              )}
              <p className="mt-1 font-mono text-[8px] uppercase tracking-wide text-[#57534e]">Pindai · ringkasan</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 py-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534e]">Kontak darurat</p>
              <p className="mt-0.5 text-[11px] leading-snug">{card.contacts || "Isi nomor keluarga dan tetangga."}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534e]">Catatan penting</p>
              <p className="mt-0.5 text-[11px] leading-snug">{card.notes || "Obat, alergi, lansia, difabel."}</p>
            </div>
          </div>

          <div className="border-t border-[#d4cfc3] pt-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534e]">
                Tas siaga · periksa tiap 3 bulan
              </p>
              <span className="mono-num font-mono text-[9px] text-[#57534e]">
                {packedCount}/{allBagItems.length} siap
              </span>
            </div>
            <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5">
              {allBagItems.map((item) => {
                const packed = Boolean(bagState.checked?.[item]);
                return (
                  <li key={item} className="flex items-start gap-1 text-[9px] leading-snug">
                    <span
                      aria-hidden
                      className={`mt-[2px] grid h-2.5 w-2.5 shrink-0 place-items-center border border-[#171715] text-[7px] font-bold leading-none ${
                        packed && !inkSaver ? "bg-[#171715] text-white" : "bg-white text-[#171715]"
                      }`}
                    >
                      {packed ? "✓" : ""}
                    </span>
                    <span>{item}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#d4cfc3] pt-2">
            {printNumbers.map((entry) => (
              <div key={entry.id}>
                <p className="font-mono text-[7px] uppercase leading-tight tracking-wide text-[#57534e]">{entry.label}</p>
                <p className="mono-num text-[11px] font-semibold">{entry.value}</p>
              </div>
            ))}
          </div>

          <footer className="mt-2 flex items-end justify-between gap-2 border-t-2 border-[#171715] pt-1.5">
            <p className="max-w-[75%] text-[8px] leading-snug text-[#57534e]">
              Sumber data kebencanaan: MAGMA Indonesia, PVMBG. Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.
              Ikuti arahan pemerintah dan BPBD. {meta ? `Cache terakhir ${formatDateTimeWib(meta.cached_at)}.` : ""}
            </p>
            <p className="shrink-0 font-mono text-[8px] uppercase tracking-wide text-[#57534e]">
              {new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
            </p>
          </footer>
        </div>
      </div>

      <p className="no-print flex items-center gap-1.5 border-t border-line pt-2 text-[11px] text-ash">
        <Printer size={12} aria-hidden /> Di dialog cetak pilih ukuran A5, margin default, dan matikan header/footer browser.
      </p>
    </div>
  );
}
