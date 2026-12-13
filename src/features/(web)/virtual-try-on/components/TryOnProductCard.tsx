"use client";

import Link from "next/link";
import { Check, Images, Loader2, Plus } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { cn } from "@/src/lib/utils";
import { useLanguage } from "@/src/hooks/use-language";
import { formatPrice } from "@/src/lib/format-price";
import { shouldShowAskForPrice } from "@/src/lib/normalizeAskForPrice";
import type { TryOnProduct } from "../types";
import { TryOnIcon } from "./TryOnIcon";
import { TryOnMedia } from "./TryOnMedia";

interface TryOnProductCardProps {
  product: TryOnProduct;
  onAdd?: (productId: number) => void;
  onRemove?: (productId: number) => void;
  /** List mode: whether the product is ticked for the next try-on. */
  checked?: boolean;
  onCheckedChange?: (productId: number, checked: boolean) => void;
  isAdding?: boolean;
  isRemoving?: boolean;
  disabled?: boolean;
  variant?: "picker" | "list";
  /** List mode: the image picked for the try-on, when it is not the main one. */
  image?: string;
  onChangeImage?: (product: TryOnProduct) => void;
}

export function TryOnProductCard({ product, onAdd, onRemove, checked = true, onCheckedChange, isAdding, isRemoving, disabled, variant = "picker", image, onChangeImage }: TryOnProductCardProps) {
  const locale = useLanguage();
  const selected = !!product.in_try_on_list || variant === "list";
  const busy = isAdding || isRemoving;
  const productHref = `/${locale}/products/${encodeURIComponent(product.slug || String(product.id))}`;
  const price = product.price_after_discount ?? product.price;
  const priceLabel = shouldShowAskForPrice(product.ask_for_price, price) ? "اطلب السعر" : `${formatPrice(price ?? 0)} ₪`;
  const storeHref = product.store?.slug ? `/${locale}/stores/${encodeURIComponent(product.store.slug)}` : null;

  if (variant === "list") {
    const askForPrice = shouldShowAskForPrice(product.ask_for_price, price);
    return (
      <article className={cn("flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 transition-colors", checked ? "border-c2-navy-700" : "border-c2-slate-200")}>
        <Checkbox checked={checked} disabled={busy || disabled} onCheckedChange={(value) => onCheckedChange?.(product.id, value === true)} aria-label={`تضمين ${product.name} في التجربة`} className="size-6.5 shrink-0 rounded-sm border-[1.5px] border-c2-navy-700 shadow-none data-[state=checked]:bg-c2-navy-700 data-[state=checked]:text-white" />
        <div className="relative h-21.5 w-19.5 shrink-0 overflow-hidden rounded-lg bg-c2-slate-50">
          <Link href={productHref} className="absolute inset-0">
            <TryOnMedia src={image ?? product.cover} alt={product.name} sizes="78px" />
          </Link>
          {onChangeImage && <button type="button" disabled={busy || disabled} onClick={() => onChangeImage(product)} aria-label={`تغيير صورة ${product.name} في التجربة`} className="absolute inset-x-1 bottom-1 flex h-6 cursor-pointer items-center justify-center gap-1 rounded-md bg-white/90 text-xs font-bold text-c2-navy-700 shadow-sm hover:bg-white"><Images aria-hidden="true" className="size-3.5" />تغيير</button>}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <Link href={productHref} className="line-clamp-2 text-base font-bold text-c2-navy-925 hover:underline">{product.name}</Link>
          {askForPrice
            ? <p className="text-lg font-medium text-c2-navy-1000">اطلب السعر</p>
            : <p className="flex items-center gap-1 text-lg font-medium leading-[1.4] text-c2-navy-1000"><bdi className="font-digits" dir="ltr">{formatPrice(price ?? 0)}</bdi><span className="grid size-6 place-items-center" aria-label="شيكل"><TryOnIcon name="shekel" /></span></p>}
          {product.store && (storeHref ? <Link href={storeHref} className="block truncate text-sm font-medium text-c2-slate-550 hover:underline">{product.store.name}</Link> : <p className="truncate text-sm font-medium text-c2-slate-550">{product.store.name}</p>)}
        </div>
        <Button type="button" variant="ghost" size="icon" disabled={busy || disabled} onClick={() => onRemove?.(product.id)} className="size-9 shrink-0 rounded-lg bg-c2-red-50 hover:bg-c2-red-100" aria-label={`حذف ${product.name}`}>{busy ? <Loader2 className="size-4 animate-spin text-c2-danger" /> : <TryOnIcon name="trash" />}</Button>
      </article>
    );
  }

  return (
    <article className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-white", selected ? "border-c2-navy-700" : "border-c2-slate-200")}>
      <Link href={productHref} className="relative aspect-square overflow-hidden bg-slate-50">
        <TryOnMedia src={product.cover} alt={product.name} sizes="(max-width: 767px) 40vw, 200px" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link href={productHref} className="line-clamp-2 text-sm font-bold text-c2-navy-925 hover:underline">{product.name}</Link>
        {product.store && (storeHref ? <Link href={storeHref} className="truncate text-xs text-c2-slate-550 hover:underline">{product.store.name}</Link> : <p className="truncate text-xs text-c2-slate-550">{product.store.name}</p>)}
        <p className="mt-auto font-digits text-sm font-bold text-c2-navy-700" dir="ltr">{priceLabel}</p>
        <Button type="button" variant="outline" className={cn("mt-1 w-full bg-white text-xs text-c2-navy-700 hover:bg-slate-50", selected && "border-c2-navy-700 bg-c2-navy-40")} onClick={() => selected ? onRemove?.(product.id) : onAdd?.(product.id)} disabled={disabled || busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : selected ? <Check className="size-4" /> : <Plus className="size-4" />}
          {selected ? "تمت الإضافة" : "أضف للتجربة"}
        </Button>
      </div>
    </article>
  );
}
