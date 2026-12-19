"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode, type Ref } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { fixMediaUrl, cn } from "@/src/lib/utils";
import { TryOnIcon } from "./TryOnIcon";
import { downloadTryOnImage, shareTryOnImage } from "../media";

interface UploadPhotoCardProps {
  currentPhotoUrl?: string | null;
  onUpload: (file: File) => Promise<unknown>;
  isUploading?: boolean;
  className?: string;
  /** Where the user manages the photo outside the room (the settings tab). */
  settingsHref?: string;
  /** Rendered under the photo, e.g. the image customisation section. */
  children?: ReactNode;
  /** Attached to the photo box, so the room can line its products column up with it. */
  photoRef?: Ref<HTMLDivElement>;
}

/** Returns an error message, or null when the file can be uploaded. */
export function validateTryOnPhoto(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.";
  if (file.size > 10 * 1024 * 1024 || file.size === 0) return "يجب أن تكون الصورة غير فارغة، وألا يتجاوز حجمها 10 ميجابايت.";
  return null;
}

export function UploadPhotoCard({ currentPhotoUrl, onUpload, isUploading = false, className, settingsHref, children, photoRef }: UploadPhotoCardProps) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function upload(file?: File) {
    if (!file || isUploading) return;
    const invalid = validateTryOnPhoto(file);
    setError(invalid ?? "");
    if (invalid) return;
    try { await onUpload(file); } catch { /* The mutation displays the server error and keeps the saved photo. */ }
  }

  function change(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    void upload(file);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void upload(event.dataTransfer.files[0]);
  }

  return (
    <section className={cn("min-w-0 space-y-4", className)} aria-labelledby="try-on-photo-title">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={change} aria-label="اختيار صورة التجربة" className="sr-only" disabled={isUploading} />
      <div className="flex min-h-13 items-center justify-between gap-3">
        <h2 id="try-on-photo-title" className="text-lg font-bold text-c2-navy-925 sm:text-xl">صورتك للتجربة</h2>
        <Button type="button" variant="outline" className="h-13 gap-2 rounded-lg border-c2-navy-110 bg-white px-4 text-sm font-bold text-c2-navy-700 hover:bg-c2-slate-50 sm:px-5.5 sm:text-base" onClick={() => input.current?.click()} disabled={isUploading}>
          <TryOnIcon name="upload" />تغيير الصورة
        </Button>
      </div>
      <div ref={photoRef} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}
        className={cn("relative isolate flex w-full items-center justify-center overflow-hidden rounded-2xl bg-c2-slate-50", currentPhotoUrl ? "aspect-[553/594]" : "min-h-105 border border-dashed border-c2-navy-80 md:aspect-[553/594]", dragging && "ring-2 ring-c2-navy-300")} aria-busy={isUploading}>
        {currentPhotoUrl ? (
          <>
            <Image src={fixMediaUrl(currentPhotoUrl)} alt="صورتك المحفوظة للتجربة" fill sizes="(max-width: 767px) 90vw, 40vw" className="object-cover" unoptimized priority />
            <div className="absolute left-2.5 top-8 flex gap-3.25" dir="ltr">
              <Button type="button" variant="ghost" className="h-9 rounded-lg bg-white/91 px-3 py-2 hover:bg-white" aria-label="مشاركة صورتك" onClick={() => void shareTryOnImage(currentPhotoUrl)}><TryOnIcon name="share" /></Button>
              <Button type="button" variant="ghost" className="h-9 rounded-lg bg-white/91 px-3 py-2 hover:bg-white" aria-label="تنزيل صورتك" onClick={() => void downloadTryOnImage(currentPhotoUrl, "aatene-photo.png")}><TryOnIcon name="download" /></Button>
            </div>
          </>
        ) : (
          <div className="flex w-full flex-col items-center gap-5 px-5 py-10 text-center">
            <span className="flex size-22 items-center justify-center rounded-full bg-c2-navy-40"><TryOnIcon name="photo" /></span>
            <h3 className="text-xl font-bold text-c2-navy-925 sm:text-2xl">أضف صورتك لتبدأ التجربة</h3>
            <p className="max-w-80 text-sm leading-relaxed text-c2-slate-550">منتجك جاهز. ارفع صورة أمامية واضحة لتشاهد كيف يبدو عليك قبل الشراء.</p>
            <Button type="button" className="h-13 bg-c2-navy-700 px-5 font-bold text-white" onClick={() => input.current?.click()} disabled={isUploading}><TryOnIcon name="upload" /> رفع صورة شخصية</Button>
            <p className="text-xs leading-relaxed text-c2-slate-550">اسحب الصورة هنا أو اخترها من جهازك<br /><bdi>JPG، PNG، WEBP</bdi> · حتى 10 ميجابايت</p>
          </div>
        )}
        {isUploading && <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/85 text-c2-navy-700" role="status"><Loader2 className="size-9 animate-spin" /><p>جارٍ رفع الصورة...</p></div>}
      </div>
      {error && <p role="alert" className="text-sm text-c2-danger">{error}</p>}
      <p className="text-sm text-c2-slate-550">تُستخدم صورتك لإنشاء التجربة فقط.{settingsHref && <> <Link href={settingsHref} className="font-bold text-c2-navy-700 underline underline-offset-4">إدارة الصورة من الإعدادات</Link></>}</p>
      {children}
    </section>
  );
}
