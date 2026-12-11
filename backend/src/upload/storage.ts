import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import type { AllowedImageMime } from "@loka/shared";

/** Deteksi MIME dari magic bytes — tidak memercayai header klien. */
export function sniffImageMime(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP" &&
    buffer.length > 16
  ) {
    return "image/webp";
  }
  return null;
}

const EXT_BY_MIME: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface StoredUpload {
  filename: string;
  mime: AllowedImageMime;
  size: number;
}

export class UploadStorage {
  constructor(private readonly dir: string) {}

  async init(): Promise<void> {
    await mkdir(this.dir, { recursive: true });
  }

  async save(buffer: Buffer): Promise<StoredUpload> {
    const mime = sniffImageMime(buffer);
    if (!mime) {
      const err = new Error("Isi berkas bukan gambar JPEG, PNG, atau WebP yang valid");
      Object.assign(err, { code: "UNSUPPORTED_MEDIA_TYPE" });
      throw err;
    }
    const filename = `${randomUUID()}.${EXT_BY_MIME[mime]}`;
    await writeFile(path.join(this.dir, filename), buffer, { flag: "wx" });
    return { filename, mime, size: buffer.length };
  }

  async remove(filename: string): Promise<void> {
    // Hanya nama UUID.ext yang boleh dihapus; cegah path traversal.
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)) return;
    await unlink(path.join(this.dir, filename)).catch(() => undefined);
  }
}
