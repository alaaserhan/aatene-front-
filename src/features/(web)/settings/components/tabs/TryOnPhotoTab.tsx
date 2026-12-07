"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn, fixMediaUrl } from "@/src/lib/utils";
import { useTryOnInfo, useUploadTryOnPhoto } from "@/src/features/(web)/virtual-try-on/hooks";
import { validateTryOnPhoto } from "@/src/features/(web)/virtual-try-on/components/UploadPhotoCard";

export function TryOnPhotoTab() {
  const info = useTryOnInfo();
  const upload = useUploadTryOnPhoto();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(next?: File) {
    if (!next) return;
    const invalid = validateTryOnPhoto(next);
    setError(invalid ?? "");
    if (!invalid) setFile(next);
  }

  function change(event: ChangeEvent<HTMLInputElement>) {
    pick(event.target.files?.[0]);
    event.target.value = "";
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files[0]);
  }

  async function save() {
    if (!file) return;
    try {
      await upload.mutateAsync(file);
      setFile(null);
    } catch {
      // The mutation shows the server message and keeps the chosen file for a retry.
    }
  }

  const saved = info.data?.try_on_image_url ? fixMediaUrl(info.data.try_on_image_url) : null;
  const shown = preview ?? saved;

  return (
    <div className="space-y-[22px] rounded-[10px] border border-c2-neutral-210 bg-white p-4 md:p-8">
      <div className="space-y-[15px] text-center md:text-right">
        <h1 className="text-3xl font-medium text-c2-neutral-760 md:text-4xl">صورة نظام التلبيس</h1>
        <p className="text-base text-c2-neutral-430">تعديل الصورة المستخدمة في نظام التلبيس</p>
      </div>
      <div className="border-b border-c2-neutral-210" />

      <p className="flex items-center gap-3 rounded-xl border border-c2-navy-700/20 bg-c2-blue-100 px-4 py-3.5 text-base font-medium text-c2-navy-700">
        <Image src="/icons/try-on-admin/info-alert.svg" alt="" width={24} height={24} unoptimized aria-hidden="true" />
        <span>للحصول على أفضل نتيجة يجب أن تكون الصورة واضحة والخلفية بيضاء وأبعاد الصورة <bdi className="font-digits" dir="ltr">553 × 594</bdi></span>
      </p>

      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={change} className="sr-only" aria-label="اختيار صورة التلبيس" disabled={upload.isPending} />
      <div
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={cn("relative flex h-[594px] flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border border-dashed border-c2-slate-200 bg-c2-slate-25 p-10", dragging && "ring-2 ring-c2-navy-300")}
        aria-busy={upload.isPending}
      >
        {info.isLoading ? <Loader2 className="size-8 animate-spin text-c2-navy-700" /> : shown ? <>
          <Image src={shown} alt="صورتك المستخدمة في نظام التلبيس" fill sizes="(max-width: 1024px) 90vw, 836px" className="object-contain" unoptimized />
          <Button type="button" variant="outline" disabled={upload.isPending} onClick={() => input.current?.click()} className="absolute bottom-4 z-10 h-11 gap-2 rounded-lg border-c2-navy-110 bg-white font-bold text-c2-navy-700">تغيير الصورة</Button>
        </> : <>
          <span aria-hidden="true" className="flex size-22 items-center justify-center rounded-full bg-c2-navy-40"><Image src="/virtual-try-on/04e2f.svg" alt="" width={45} height={45} unoptimized /></span>
          <p className="max-w-[378px] text-center text-2xl font-bold leading-[1.55] text-c2-navy-925">أضف صورتك الشخصية المستخدمة في نظام التلبيس</p>
          <Button type="button" onClick={() => input.current?.click()} className="h-13 gap-2 rounded-lg border border-c2-navy-700 bg-c2-navy-700 px-5.5 text-base font-bold text-white hover:bg-c2-navy-900"><Image src="/virtual-try-on/d41b8.svg" alt="" width={24} height={24} unoptimized aria-hidden="true" />رفع صورة شخصية</Button>
          <p className="text-[13px] leading-[1.55] text-c2-slate-550">اسحب الصورة هنا أو اخترها من جهازك</p>
        </>}
        {upload.isPending && <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-white/85 text-c2-navy-700" role="status"><Loader2 className="size-8 animate-spin" /><p>جارٍ رفع الصورة...</p></div>}
      </div>
      {error && <p role="alert" className="text-sm text-c2-danger">{error}</p>}

      <div className="flex justify-end" dir="rtl">
        <Button type="button" onClick={() => void save()} disabled={!file || upload.isPending} className="h-auto rounded-[70px] border border-c2-navy-450 bg-c2-navy-700 px-16 py-3.5 text-xl font-bold text-white hover:bg-c2-navy-900">
          {upload.isPending && <Loader2 className="size-4 animate-spin" />}حفظ
        </Button>
      </div>
    </div>
  );
}
