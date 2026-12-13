"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { getProductBySlug } from "@/src/features/(web)/product/api";
import { useLanguage } from "@/src/hooks/use-language";
import { cn } from "@/src/lib/utils";
import { getTryOnImageOptions } from "../image-options";
import type { TryOnProduct } from "../types";
import { TryOnMedia } from "./TryOnMedia";

interface TryOnImagePickerProps {
  /** The product whose images are offered; null keeps the dialog closed. */
  product: TryOnProduct | null;
  selected: string | undefined;
  onSelect: (productId: number, image: string | null) => void;
  onClose: () => void;
}

export function TryOnImagePicker({ product, selected, onSelect, onClose }: TryOnImagePickerProps) {
  const locale = useLanguage();
  // Not useApiQuery: a product that was removed must not turn the whole room into a 404.
  const details = useQuery({
    queryKey: ["product", product?.slug, locale],
    queryFn: () => getProductBySlug(product!.slug),
    enabled: !!product,
    retry: false,
  });
  const options = details.data ? getTryOnImageOptions(details.data) : [];

  return (
    <Dialog open={!!product} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent dir="rtl" className="max-h-[85dvh] min-w-0 overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader className="pe-6 text-start">
          <DialogTitle className="text-lg font-bold text-c2-navy-925">اختر الصورة التي تريد تجربتها</DialogTitle>
          <DialogDescription className="text-sm text-c2-slate-550">اختر صورة تُظهر القطعة كاملة للحصول على أفضل نتيجة.</DialogDescription>
        </DialogHeader>
        {details.isLoading ? <div role="status" className="grid min-h-40 place-items-center"><Loader2 className="size-7 animate-spin text-c2-navy-700" /><span className="sr-only">جارٍ تحميل الصور</span></div>
          : details.isError ? <div role="alert" className="space-y-3 py-6 text-center"><p className="text-sm text-c2-danger">تعذر تحميل صور المنتج.</p><Button variant="outline" onClick={() => void details.refetch()}>إعادة المحاولة</Button></div>
            : <>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {options.map((option) => {
                  const active = selected ? selected === option.url : option.isCover;
                  const label = option.label ?? (option.isCover ? "الأساسية" : null);
                  return (
                    <li key={option.url} className="min-w-0 space-y-1.5">
                      <button type="button" aria-pressed={active} aria-label={label ?? product?.name} onClick={() => { onSelect(product!.id, option.isCover ? null : option.url); onClose(); }} className={cn("relative block aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-lg border-2 bg-c2-slate-50", active ? "border-c2-navy-700" : "border-transparent hover:border-c2-slate-300")}>
                        <TryOnMedia src={option.url} alt="" sizes="120px" />
                        {active && <span className="absolute end-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-c2-navy-700 text-white"><Check className="size-3" /></span>}
                      </button>
                      {label && <p className="truncate text-center text-xs font-medium text-c2-navy-925">{label}</p>}
                    </li>
                  );
                })}
              </ul>
              {options.length <= 1 && <p className="text-center text-sm text-c2-slate-550">لا توجد صور أخرى لهذا المنتج.</p>}
            </>}
      </DialogContent>
    </Dialog>
  );
}
