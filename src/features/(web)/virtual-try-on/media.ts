import { toast } from "sonner";
import { fixMediaUrl, upgradeHttpToHttps } from "@/src/lib/utils";

const EXTENSIONS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };

async function fetchImage(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Image request failed with ${response.status}`);
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("The response is not an image");
  return blob;
}

/**
 * Some media hosts (the R2 bucket with user photos) send no CORS headers, so a
 * direct fetch fails in the browser. `/api/media-download` fetches the bytes
 * server-side instead. If both fail, the image opens in a new tab, where the
 * user can still save it.
 */
export async function downloadTryOnImage(url: string, filename: string) {
  const source = upgradeHttpToHttps(fixMediaUrl(url));
  let blob: Blob | null = null;
  for (const candidate of [source, `/api/media-download?url=${encodeURIComponent(source)}`]) {
    try {
      blob = await fetchImage(candidate);
      break;
    } catch {
      // Try the next source.
    }
  }

  if (!blob) {
    const opened = window.open(source, "_blank", "noopener,noreferrer");
    if (!opened) toast.error("تعذر تنزيل الصورة. يرجى المحاولة مجددًا.");
    return;
  }

  const base = filename.replace(/\.[a-z0-9]+$/i, "");
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${base}.${EXTENSIONS[blob.type] ?? "png"}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

export async function shareTryOnImage(url: string) {
  try {
    const absoluteUrl = new URL(upgradeHttpToHttps(fixMediaUrl(url)), window.location.origin).href;
    if (navigator.share) {
      await navigator.share({ title: "تجربتي على أعطيني", url: absoluteUrl });
    } else {
      await navigator.clipboard.writeText(absoluteUrl);
      toast.success("تم نسخ رابط الصورة.");
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("تعذرت مشاركة الصورة.");
  }
}
