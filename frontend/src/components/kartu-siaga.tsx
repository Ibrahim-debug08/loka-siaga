"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import type { HazardMeta } from "@loka/shared";
import { HazardResponseSchema } from "@loka/shared";
import { Printer, Save } from "lucide-react";
import { useHomeLocation } from "@/lib/use-home";
import { formatCoord, formatDateTimeWib } from "@/lib/format";
import { BAG_ITEMS, EMERGENCY_NUMBERS } from "@/data/sop";
import { readJson, STORAGE_KEYS, writeJson } from "@/lib/storage";
import { Field, TextInput, buttonClass, AlertNote } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

interface FamilyCard {
  family: string;
  meetingPoint: string;
  contacts: string;
  notes: string;
}

const EMPTY: FamilyCard = { family: "", meetingPoint: "", contacts: "", notes: "" };

export function KartuSiaga() {
  const { home, loaded } = useHomeLocation();
  const [card, setCard] = useState<FamilyCard>(EMPTY);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [meta, setMeta] = useState<HazardMeta | null>(null);

  useEffect(() => {
    const saved = readJson<FamilyCard>(STORAGE_KEYS.contacts);
    if (saved && typeof saved === "object") setCard({ ...EMPTY, ...saved });
    const raw = readJson<unknown>(STORAGE_KEYS.hazardSnapshot);
    if (raw) {
      const parsed = HazardResponseSchema.safeParse(raw);
      if (parsed.success) setMeta(parsed.data.meta);
    }
    setReady(true);
  }, []);

  const qrPayload = useMemo(() => {
    const lines = [
      "LOKA-SIAGA — Kartu Siaga Keluarga",
      `Keluarga: ${card.family || "—"}`,
      home ? `Rumah: ${home.label} (${formatCoord(home.lat, home.lng)})` : "Rumah: —",
      `Titik kumpul: ${card.meetingPoint || "—"}`,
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3 no-print">
        <div>
          <p className="eyebrow">Cetak A5 · siap tempel di pintu</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold leading-none sm:text-3xl">Kartu Siaga Keluarga</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Isi rencana keluarga, cetak A5, lalu tempel di tempat yang mudah terlihat. QR memuat ringkasan yang dapat
            dibaca tanpa internet.
          </p>
        </div>
        <PrintButton label="Cetak A5" />
      </div>

      <div className="grid gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
        <form className="panel space-y-2.5 p-3 no-print" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <h2 className="font-heading text-sm font-bold">Isi kartu</h2>
          <Field label="Nama keluarga / rumah tangga" htmlFor="kartu-family">
            <TextInput
              id="kartu-family"
              value={card.family}
              onChange={(e) => setCard({ ...card, family: e.target.value })}
              maxLength={80}
              placeholder="Keluarga Sumber"
            />
          </Field>
          <Field label="Titik kumpul" htmlFor="kartu-meeting">
            <TextInput
              id="kartu-meeting"
              value={card.meetingPoint}
              onChange={(e) => setCard({ ...card, meetingPoint: e.target.value })}
              maxLength={120}
              placeholder="Balai desa / lapangan RW 04"
            />
          </Field>
          <Field label="Kontak darurat" htmlFor="kartu-contacts" hint="Nomor keluarga, tetangga, atau posko. Pisahkan dengan koma.">
            <TextInput
              id="kartu-contacts"
              value={card.contacts}
              onChange={(e) => setCard({ ...card, contacts: e.target.value })}
              maxLength={160}
              placeholder="0812…, 112"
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
          <button type="submit" className={buttonClass("primary", "w-full")}>
            <Save size={14} aria-hidden /> Simpan data kartu
          </button>
          {notice ? <AlertNote>{notice}</AlertNote> : null}
          {loaded && !home ? (
            <AlertNote tone="warning">
              Lokasi rumah belum diatur. Buka <span className="font-semibold">Radar Jarak</span> untuk memilih titik rumah
              agar muncul di kartu.
            </AlertNote>
          ) : null}
          <p className="text-[11px] leading-relaxed text-ash">
            Data kartu hanya tersimpan di localStorage perangkat. QR berisi teks biasa tanpa tautan pelacak.
          </p>
        </form>

        <div className="print-sheet relative mx-auto w-full max-w-[560px] border-2 border-ink bg-white p-4 text-ink">
          <header className="flex items-start justify-between gap-3 border-b-2 border-ink pb-2">
            <div>
              <p className="font-heading text-lg font-extrabold tracking-[0.14em]">LOKA-SIAGA</p>
              <p className="font-mono text-[9px] uppercase tracking-wide text-ash">Kartu Siaga Keluarga · A5</p>
            </div>
            <div className="border border-ink px-2 py-1 text-right">
              <p className="font-mono text-[8px] uppercase tracking-wide text-ash">Darurat</p>
              <p className="mono-num font-heading text-xl font-extrabold leading-none">112</p>
            </div>
          </header>

          <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-line py-2">
            <div className="min-w-0">
              <p className="eyebrow">Keluarga</p>
              <p className="truncate font-heading text-base font-bold">{card.family || "____________________"}</p>
              <p className="mt-1.5 eyebrow">Rumah</p>
              <p className="text-[11px] leading-snug">
                {home ? `${home.label} · ${formatCoord(home.lat, home.lng)}` : "Belum diatur — isi melalui Radar Jarak."}
              </p>
              <p className="mt-1.5 eyebrow">Titik kumpul</p>
              <p className="text-[11px] leading-snug">{card.meetingPoint || "____________________"}</p>
            </div>
            <div className="shrink-0 text-center">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR ringkasan rencana siaga keluarga" width={104} height={104} className="border border-ink" />
              ) : (
                <div className="grid h-[104px] w-[104px] place-items-center border border-line font-mono text-[9px] text-ash">
                  QR…
                </div>
              )}
              <p className="mt-1 font-mono text-[8px] uppercase tracking-wide text-ash">Pindai · ringkasan</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 py-2">
            <div>
              <p className="eyebrow">Kontak darurat</p>
              <p className="mt-0.5 text-[11px] leading-snug">{card.contacts || "Isi nomor keluarga dan tetangga."}</p>
            </div>
            <div>
              <p className="eyebrow">Catatan penting</p>
              <p className="mt-0.5 text-[11px] leading-snug">{card.notes || "Obat, alergi, lansia, difabel."}</p>
            </div>
          </div>

          <div className="border-t border-line pt-2">
            <p className="eyebrow">Tas siaga · periksa tiap 3 bulan</p>
            <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5">
              {BAG_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-1 text-[9px] leading-snug">
                  <span aria-hidden className="mt-[3px] h-2 w-2 shrink-0 border border-ink" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-line pt-2">
            {EMERGENCY_NUMBERS.map((entry) => (
              <div key={entry.label}>
                <p className="font-mono text-[7px] uppercase leading-tight tracking-wide text-ash">{entry.label}</p>
                <p className="mono-num text-[11px] font-semibold">{entry.value}</p>
              </div>
            ))}
          </div>

          <footer className="mt-2 flex items-end justify-between gap-2 border-t-2 border-ink pt-1.5">
            <p className="max-w-[75%] text-[8px] leading-snug text-ash">
              Sumber data kebencanaan: MAGMA Indonesia, PVMBG. Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.
              Ikuti arahan pemerintah dan BPBD. {meta ? `Cache terakhir ${formatDateTimeWib(meta.cached_at)}.` : ""}
            </p>
            <p className="shrink-0 font-mono text-[8px] uppercase tracking-wide text-ash">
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
