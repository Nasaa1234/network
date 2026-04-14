import type { CloudinaryUploadWidgetResults } from "next-cloudinary";
import type { PdfFileMeta } from "@/lib/types";

/** Props for `CldUploadWidget` / `config` (cloud name + API key from Product Environment Credentials). */
export function cldClientConfig(): {
  cloud: { cloudName: string; apiKey: string };
} {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY ?? "";
  return { cloud: { cloudName, apiKey } };
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET &&
      process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY
  );
}

/**
 * Maps a successful Upload Widget result to the shape stored on Firestore submissions.
 * Uses `resourceType: "raw"` + PDF-only preset so `secure_url` is a direct download link.
 */
export function pdfMetaFromUploadWidgetResult(
  result: CloudinaryUploadWidgetResults
): PdfFileMeta | null {
  const info = result?.info as
    | {
        secure_url?: string;
        public_id?: string;
        original_filename?: string;
        format?: string;
      }
    | undefined;
  if (!info?.secure_url || !info.public_id) return null;

  let name =
    typeof info.original_filename === "string" && info.original_filename.length > 0
      ? info.original_filename
      : (info.public_id.split("/").pop() ?? "document");
  if (!name.toLowerCase().endsWith(".pdf")) {
    const fmt = typeof info.format === "string" ? info.format : "";
    name = fmt === "pdf" || fmt === "" ? `${name}.pdf` : `${name}.${fmt}`;
  }

  return {
    name,
    url: info.secure_url,
    fullPath: info.public_id,
  };
}
