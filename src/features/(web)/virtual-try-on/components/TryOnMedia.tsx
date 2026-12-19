import Image from "next/image";
import { Shirt } from "lucide-react";
import { cn, fixMediaUrl, isVideoFile, withFirstFrameHint } from "@/src/lib/utils";

/**
 * A product cover inside a sized, positioned parent. Some products use a video
 * as their cover, which `next/image` cannot render, so its first frame is shown.
 */
export function TryOnMedia({ src, alt, sizes, className }: { src: string | null | undefined; alt: string; sizes: string; className?: string }) {
  if (!src) return <Shirt aria-hidden="true" className="absolute inset-0 m-auto size-1/3 max-h-12 max-w-12 text-c2-neutral-450" />;
  const url = fixMediaUrl(src);
  if (isVideoFile(url)) {
    return <video src={withFirstFrameHint(url)} muted playsInline preload="metadata" aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={cn("absolute inset-0 size-full object-cover", className)} />;
  }
  return <Image src={url} alt={alt} fill sizes={sizes} className={cn("object-cover", className)} unoptimized />;
}
