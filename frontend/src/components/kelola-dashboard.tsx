"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Posko, PoskoInput } from "@loka/shared";
import { ImageUploadSchema, MAX_UPLOAD_BYTES, ROUTE_STATUS_LABEL, ROUTE_STATUSES } from "@loka/shared";
import { Camera, LogIn, LogOut, MapPin, Plus, Tent, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { usePoskos } from "@/lib/poskos";
import { formatCoord, formatDateTimeWib } from "@/lib/format";
import type { LatLng } from "@/lib/geo";
import { Field, TextInput, Textarea, Select, buttonClass, AlertNote, EmptyState, Field as UiField } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";

const HazardMap = dynamic(() => import("@/components/hazard-map").then((m) => m.HazardMap), {
  ssr: false,
  loading: () => (
    <div className="grid h-[300px] place-items-center border border-line bg-[#e6e2d8]">
      <span className="font-mono text-xs text-ash">Memuat peta…</span>
    </div>
  ),
});

const EMPTY: Draft = {
  name: "",
  village: "",
  lat: "-7.6",
  lng: "110.4",
  capacity: 50,
  route_status: "terbuka",
  logistics_needs: "",
  contact: "",
};

type Draft = Omit<PoskoInput, "lat" | "lng"> & { id?: string; lat: string; lng: string };

export function KelolaDashboard() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { poskos, meta, loading: poskoLoading, error, reload } = usePoskos();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadFor, setUploadFor] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/masuk");
  }, [loading, user, router]);

  const mine = useMemo(() => (user ? poskos.filter((p) => p.owner_id === user.id || user.role === "admin") : []), [poskos, user]);
  const mapHome = useMemo<LatLng | null>(() => {
    const lat = Number(draft?.lat);
    const lng = Number(draft?.lng);
    if (!draft || draft.lat === "" || draft.lng === "" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  }, [draft?.lat, draft?.lng]);

  const startCreate = useCallback(() => {
    setDraft({ ...EMPTY });
    setNotice(null);
    setFormError(null);
  }, []);

  const startEdit = useCallback((posko: Posko) => {
    setDraft({
      id: posko.id,
      name: posko.name,
      village: posko.village,
      lat: String(posko.lat),
      lng: String(posko.lng),
      capacity: posko.capacity,
      route_status: posko.route_status,
      logistics_needs: posko.logistics_needs,
      contact: posko.contact,
    });
    setNotice(null);
    setFormError(null);
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    setBusy(true);
    setFormError(null);
    try {
      const payload: PoskoInput = {
        name: draft.name.trim(),
        village: draft.village.trim(),
        lat: Number(draft.lat),
        lng: Number(draft.lng),
        capacity: Number(draft.capacity),
        route_status: draft.route_status,
        logistics_needs: draft.logistics_needs.trim(),
        contact: draft.contact.trim(),
      };
      if (draft.id) {
        await api.patch(`/api/poskos/${draft.id}`, payload);
        setNotice("Perubahan posko tersimpan.");
      } else {
        await api.post("/api/poskos", payload);
        setNotice("Posko baru ditambahkan.");
      }
      setDraft(null);
      setPickMode(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Gagal menyimpan posko");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (posko: Posko) => {
    setBusy(true);
    try {
      await api.delete(`/api/poskos/${posko.id}`);
      setNotice(`Posko "${posko.name}" dihapus.`);
      await reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Gagal menghapus posko");
    } finally {
      setBusy(false);
    }
  };

  const uploadPhoto = async (posko: Posko, file: File) => {
    const metaCheck = ImageUploadSchema.safeParse({ mime: file.type, size: file.size });
    if (!metaCheck.success) {
      setFormError(
        file.size > MAX_UPLOAD_BYTES
          ? "Ukuran foto maksimal 2 MB."
          : "Format foto harus JPEG, PNG, atau WebP.",
      );
      return;
    }
    setUploadFor(posko.id);
    setFormError(null);
    const form = new FormData();
    form.append("photo", file);
    try {
      await api.form(`/api/poskos/${posko.id}/photos`, form);
      setNotice("Foto diunggah.");
      await reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Gagal mengunggah foto");
    } finally {
      setUploadFor(null);
    }
  };

  const removePhoto = async (posko: Posko, photoId: string) => {
    setBusy(true);
    try {
      await api.delete(`/api/poskos/${posko.id}/photos/${photoId}`);
      setNotice("Foto dihapus.");
      await reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Gagal menghapus foto");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AlertNote>Memeriksa sesi…</AlertNote>;

  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-6">
        <EmptyState title="Masuk diperlukan">Halaman kelola posko hanya untuk relawan terdaftar.</EmptyState>
        <Link href="/masuk" className={buttonClass("primary", "w-full")}>
          <LogIn size={14} aria-hidden /> Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
        <div>
          <p className="eyebrow">Panel relawan · {user.role}</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold leading-none sm:text-3xl">Kelola Posko</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Halo, {user.name}. Perubahan posko dan foto dapat dilihat publik. Jangan unggah data pribadi sensitif.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={buttonClass("secondary", "lg:hidden")}
            onClick={() => void logout()}
          >
            <LogOut size={14} aria-hidden /> Keluar
          </button>
          <button type="button" className={buttonClass("primary")} onClick={startCreate} disabled={busy}>
            <Plus size={14} aria-hidden /> Posko baru
          </button>
        </div>
      </div>

      {notice ? <AlertNote>{notice}</AlertNote> : null}
      {formError ? <AlertNote tone="warning">{formError}</AlertNote> : null}
      {error ? <AlertNote tone="warning">{error}</AlertNote> : null}

      {draft ? (
        <form onSubmit={submit} className="panel space-y-3 p-3" aria-label={draft.id ? "Ubah posko" : "Tambah posko"}>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold">{draft.id ? "Ubah posko" : "Posko baru"}</h2>
            <button type="button" className={buttonClass("ghost", "px-2 py-1 text-xs")} onClick={() => setDraft(null)}>
              Batal
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama posko" htmlFor="posko-name">
              <TextInput
                id="posko-name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                required
                minLength={3}
                maxLength={80}
              />
            </Field>
            <Field label="Desa / kelurahan" htmlFor="posko-village">
              <TextInput
                id="posko-village"
                value={draft.village}
                onChange={(e) => setDraft({ ...draft, village: e.target.value })}
                required
                minLength={2}
                maxLength={80}
              />
            </Field>
            <Field label="Kapasitas (orang)" htmlFor="posko-capacity">
              <TextInput
                id="posko-capacity"
                type="number"
                min={1}
                max={5000}
                value={draft.capacity}
                onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })}
                required
              />
            </Field>
            <Field label="Status jalur" htmlFor="posko-route">
              <Select
                id="posko-route"
                value={draft.route_status}
                onChange={(e) => setDraft({ ...draft, route_status: e.target.value as PoskoInput["route_status"] })}
              >
                {ROUTE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {ROUTE_STATUS_LABEL[status]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Kebutuhan logistik" htmlFor="posko-logistics" hint="Pisahkan dengan koma. Maks 500 karakter.">
              <Textarea
                id="posko-logistics"
                value={draft.logistics_needs}
                onChange={(e) => setDraft({ ...draft, logistics_needs: e.target.value })}
                maxLength={500}
              />
            </Field>
            <Field label="Kontak relawan" htmlFor="posko-contact" hint="Nomor telepon atau kanal komunikasi. Maks 60 karakter.">
              <TextInput
                id="posko-contact"
                value={draft.contact}
                onChange={(e) => setDraft({ ...draft, contact: e.target.value })}
                maxLength={60}
              />
            </Field>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow">Koordinat posko</p>
              <button
                type="button"
                className={buttonClass(pickMode ? "primary" : "secondary", "px-2 py-1 text-xs")}
                onClick={() => setPickMode((v) => !v)}
              >
                <MapPin size={12} aria-hidden /> {pickMode ? "Klik peta untuk memindahkan…" : "Pilih di peta"}
              </button>
            </div>
            <HazardMap
              items={[]}
              activeKinds={["volcano", "earthquake", "tsunami", "ground_movement"]}
              selectedId={null}
              onSelect={() => undefined}
              home={mapHome}
              pickMode={pickMode}
              onPick={(loc: LatLng) => setDraft({ ...draft, lat: String(loc.lat), lng: String(loc.lng) })}
              showLegend={false}
              className="h-[300px]"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Latitude" htmlFor="posko-lat">
                <TextInput
                  id="posko-lat"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="-7.60000"
                  value={draft.lat}
                  onChange={(e) => setDraft({ ...draft, lat: e.target.value })}
                  required
                />
              </Field>
              <Field label="Longitude" htmlFor="posko-lng">
                <TextInput
                  id="posko-lng"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="110.40000"
                  value={draft.lng}
                  onChange={(e) => setDraft({ ...draft, lng: e.target.value })}
                  required
                />
              </Field>
            </div>
            <p className="mono-num text-[11px] text-ash">{formatCoord(Number(draft.lat), Number(draft.lng))}</p>
          </div>

          <div className="flex justify-end">
            <button type="submit" className={buttonClass("primary")} disabled={busy}>
              {busy ? "Menyimpan…" : draft.id ? "Simpan perubahan" : "Tambah posko"}
            </button>
          </div>
        </form>
      ) : null}

      <section aria-labelledby="posko-saya">
        <div className="mb-1.5 flex items-baseline justify-between">
          <h2 id="posko-saya" className="font-heading text-sm font-bold">
            Posko yang dapat Anda kelola <span className="mono-num text-xs font-normal text-ash">({mine.length})</span>
          </h2>
          {meta ? <span className="mono-num text-[10px] text-ash">Cache {formatDateTimeWib(meta.cached_at)}</span> : null}
        </div>

        {poskoLoading && poskos.length === 0 ? (
          <div className="h-24 animate-pulse border border-line bg-surface" />
        ) : mine.length === 0 ? (
          <EmptyState title="Belum ada posko milik Anda">
            Buat posko baru atau minta admin menambahkan Anda sebagai pemilik.
          </EmptyState>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {mine.map((posko) => (
              <li key={posko.id} className="panel overflow-hidden">
                <div className="border-b border-line px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wide text-ash">
                        <Tent size={11} aria-hidden /> {ROUTE_STATUS_LABEL[posko.route_status]}
                      </p>
                      <h3 className="truncate font-heading text-[15px] font-bold">{posko.name}</h3>
                      <p className="text-[11px] leading-snug text-ash">
                        {posko.village} · {formatCoord(posko.lat, posko.lng)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        className={buttonClass("secondary", "px-2 py-1 text-xs")}
                        onClick={() => startEdit(posko)}
                        disabled={busy}
                      >
                        Ubah
                      </button>
                      <ConfirmButton
                        label="Hapus"
                        confirmText="Hapus posko ini beserta fotonya?"
                        onConfirm={() => void remove(posko)}
                        disabled={busy}
                      />
                    </div>
                  </div>
                </div>

                <div className="px-3 py-2">
                  <p className="text-[12px] leading-snug text-ash">
                    <span className="font-semibold text-ink">Kapasitas:</span> {posko.capacity} orang ·{" "}
                    <span className="font-semibold text-ink">Kontak:</span> {posko.contact || "—"}
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-ash">
                    <span className="font-semibold text-ink">Logistik:</span> {posko.logistics_needs || "—"}
                  </p>

                  {posko.photos.length > 0 ? (
                    <ul className="mt-2 grid grid-cols-3 gap-1.5">
                      {posko.photos.map((photo) => (
                        <li key={photo.id} className="group relative border border-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photo.url} alt={`Foto ${posko.name}`} className="h-20 w-full object-cover" loading="lazy" />
                          <button
                            type="button"
                            onClick={() => void removePhoto(posko, photo.id)}
                            className="absolute right-1 top-1 grid h-11 w-11 place-items-center border border-ink bg-surface/95 text-ink"
                            aria-label="Hapus foto"
                            disabled={busy}
                          >
                            <Trash2 size={11} aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas px-3 py-2">
                  <label className={buttonClass("secondary", "cursor-pointer px-2 py-1 text-xs")}>
                    <Upload size={12} aria-hidden /> {uploadFor === posko.id ? "Mengunggah…" : "Unggah foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploadFor !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void uploadPhoto(posko, file);
                      }}
                    />
                  </label>
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wide text-ash">
                    <Camera size={10} aria-hidden /> JPEG / PNG / WebP · maks 2 MB
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <UiField label="Catatan">
        <p className="border border-dashed border-line bg-surface px-3 py-2 text-[11px] leading-relaxed text-ash">
          Data posko diisi relawan dan bukan data resmi PVMBG. Foto yang diunggah dapat dilihat publik. Hapus segera jika
          memuat data pribadi. Unggahan dan perubahan memerlukan sesi login dan dibatasi laju permintaan.
        </p>
      </UiField>
    </div>
  );
}
