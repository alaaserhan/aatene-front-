"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/auth";
import { useLanguage } from "@/src/hooks/use-language";
import { isCoinsEnabled } from "@/src/config/features";
import { getTryOnError, hasInsufficientTryOnBalance, hasRejectedTryOnImage, isTryOnDisabled } from "../errors";
import { useTryOnInfo, useUploadTryOnPhoto, useTryOnList, useRemoveFromTryOnList, useGenerateTryOn } from "../hooks";
import type { TryOnAspectRatio, TryOnProduct } from "../types";
import { UploadPhotoCard } from "./UploadPhotoCard";
import { TryOnProductCard } from "./TryOnProductCard";
import { TryOnImagePicker } from "./TryOnImagePicker";
import { useTryOnImageChoices } from "../image-choice";
import { useTryOnSelectionChoices } from "../selection-choice";
import { TryOnCoinsBar } from "./TryOnCoinsBar";
import { TryOnProductPicker } from "./TryOnProductPicker";
import { TryOnHistory } from "./TryOnHistory";
import { TryOnIcon } from "./TryOnIcon";
import { TryOnRechargeDialog } from "./TryOnRechargeDialog";
import { TryOnCustomization } from "./TryOnCustomization";
import { PaymentResultDialog, type PaymentReturn } from "./PaymentResultDialog";

const PAYMENT_PARAMS = ["uuid", "status", "success"];

/**
 * Height from the top of the products column to the bottom of the photo, on
 * two-column layouts, so "ابدأ التجربة" sits level with the photo's bottom edge
 * and a long list scrolls instead of stretching the card.
 */
function usePhotoAlignedHeight() {
  const photoRef = useRef<HTMLDivElement>(null);
  const columnRef = useRef<HTMLElement>(null);
  const [height, setHeight] = useState<number>();
  useEffect(() => {
    const photo = photoRef.current;
    const column = columnRef.current;
    if (!photo || !column) return;
    const wide = window.matchMedia("(min-width: 768px)");
    // The floor keeps a few product rows visible next to a short photo.
    const measure = () => setHeight(wide.matches ? Math.max(420, Math.round(photo.getBoundingClientRect().bottom - column.getBoundingClientRect().top)) : undefined);
    const observer = new ResizeObserver(measure);
    observer.observe(photo);
    observer.observe(column.parentElement ?? column);
    wide.addEventListener("change", measure);
    measure();
    return () => { observer.disconnect(); wide.removeEventListener("change", measure); };
    // Re-run every render: the photo and column mount only after the info query loads.
  });
  return { photoRef, columnRef, height };
}

export function TryOnPageClient() {
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const { unchecked, setSelected: toggleProduct, prune: pruneUnchecked } = useTryOnSelectionChoices();
  const [description, setDescription] = useState("");
  const [aspectRatio, setAspectRatio] = useState<TryOnAspectRatio>("1:1");
  const [imagePickerFor, setImagePickerFor] = useState<TryOnProduct | null>(null);
  const { choices, setImage } = useTryOnImageChoices();
  const locale = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoggedIn } = useAuth();
  const pickerOpen = searchParams.get("browse") === "1";
  const infoQuery = useTryOnInfo();
  const info = infoQuery.data;
  const active = isLoggedIn && !!info?.is_active;
  const list = useTryOnList(active);
  const upload = useUploadTryOnPhoto();
  const remove = useRemoveFromTryOnList();
  const generate = useGenerateTryOn();
  const [historyPage, setHistoryPage] = useState(1);
  const selectedUuid = searchParams.get("generation") || "";
  const { photoRef, columnRef, height } = usePhotoAlignedHeight();

  const paymentUuid = searchParams.get("uuid");
  const paymentStatus = searchParams.get("status");
  const payment = useMemo<PaymentReturn | null>(() => paymentUuid && paymentStatus && isCoinsEnabled() ? { uuid: paymentUuid, status: paymentStatus } : null, [paymentUuid, paymentStatus]);

  function replaceParams(update: (params: URLSearchParams) => void, push = false) {
    const params = new URLSearchParams(searchParams.toString());
    update(params);
    const url = `/${locale}/virtual-try-on${params.size ? `?${params}` : ""}`;
    if (push) router.push(url); else router.replace(url, { scroll: false });
  }
  const setPickerOpen = (open: boolean) => replaceParams((params) => { if (open) params.set("browse", "1"); else params.delete("browse"); }, true);
  const selectGeneration = (uuid: string) => replaceParams((params) => { if (uuid) params.set("generation", uuid); else params.delete("generation"); });
  const closePayment = () => replaceParams((params) => PAYMENT_PARAMS.forEach((key) => params.delete(key)));

  useEffect(() => {
    if (!list.isSuccess || list.isFetching || !list.data) return;
    // Only prune once the full room list is loaded (never while paginated/truncated).
    if (list.data.pagination.total > list.data.items.length) return;
    pruneUnchecked(new Set(list.data.items.map((item) => item.id)));
  }, [list.isSuccess, list.isFetching, list.data, pruneUnchecked]);

  if (infoQuery.isLoading || (isLoggedIn && !info && !infoQuery.isError)) return <div className="grid min-h-96 place-items-center" role="status"><Loader2 className="size-9 animate-spin text-c2-navy-700" /><span className="sr-only">جارٍ تحميل غرفة التجربة</span></div>;

  const disabled = !info?.is_active || isTryOnDisabled(infoQuery.error);
  const products = list.data?.items ?? [];
  const count = list.data?.pagination.total ?? info?.list_count ?? 0;
  const selectedIds = products.filter((product) => !unchecked[product.id]).map((product) => product.id);
  const hasPhoto = !!info?.try_on_image_url;
  const hasActivePackage = !!info?.active_package;
  const canGenerate = active && hasPhoto && selectedIds.length > 0 && count <= info.max_items && !list.isFetching && !list.isError && !remove.isPending && !upload.isPending && !generate.isPending && (info.coins_per_generation === 0 || info.coins_balance >= info.coins_per_generation);

  function startTryOn() {
    // The plain id list is enough unless some product has another image picked.
    const hasPickedImage = selectedIds.some((id) => choices[id]);
    const items = hasPickedImage
      ? { products: selectedIds.map((id) => ({ product_id: id, ...(choices[id] ? { image: choices[id] } : {}) })) }
      : { product_ids: selectedIds };
    generate.mutate(
      { ...items, description, aspect_ratio: aspectRatio },
      {
        onSuccess: (data) => {
          setHistoryPage(1);
          if (data.record) selectGeneration(data.record.uuid);
        },
        onError: (error) => {
          if (hasInsufficientTryOnBalance(error)) setRechargeOpen(true);
          // A picked image the product no longer has would fail every time.
          if (hasPickedImage && hasRejectedTryOnImage(error)) selectedIds.forEach((id) => setImage(id, null));
        },
      },
    );
  }

  if (active && info && pickerOpen) return <TryOnProductPicker info={info} onClose={() => setPickerOpen(false)} />;

  const statusLabel = disabled ? "غير متاحة حاليًا" : generate.isPending ? "جارٍ بدء التجربة" : hasActivePackage ? "اشتراك مفعل" : "جاهزة للتجربة";

  return (
    <div dir="rtl" className="w-full flex-1 bg-c2-slate-25">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-8 px-4 pb-14 pt-6 sm:px-8 md:pt-10 lg:px-20">
        <header className="space-y-4">
          <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-sm text-c2-slate-550"><Link href={`/${locale}`}>الرئيسية</Link><TryOnIcon name="breadcrumb" /><span className="font-bold text-c2-navy-700">غرفة التجربة</span></nav>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-2"><h1 className="flex items-center gap-3 text-2xl font-bold text-c2-navy-925 sm:text-4xl"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-c2-navy-400-a10 sm:size-11.5"><TryOnIcon name="sparkles" /></span>غرفة التجربة</h1><p className="text-sm leading-[1.55] text-c2-slate-550 sm:text-base">جرّب القطع التي اخترتها على صورتك قبل الشراء، ونسّق إطلالتك بثقة.</p></div>
            {hasActivePackage && !disabled
              ? <span className="flex shrink-0 items-center gap-2 rounded-full bg-c2-green-50 px-3.5 py-2 text-xs font-bold text-c2-green-900 sm:text-sm"><span aria-hidden="true" className="grid size-4 place-items-center rounded-lg bg-c2-green-700"><TryOnIcon name="crownBadge" /></span>{statusLabel}</span>
              : <span className="flex shrink-0 items-center gap-2 rounded-full bg-c2-navy-40 px-3.5 py-2 text-xs font-bold text-c2-navy-700 sm:text-sm"><TryOnIcon name="badge" />{statusLabel}</span>}
          </div>
        </header>

        {infoQuery.isError && !isTryOnDisabled(infoQuery.error) ? <div className="space-y-4 rounded-2xl border bg-white p-7 text-center" role="alert"><p>{getTryOnError(infoQuery.error, "تعذر تحميل غرفة التجربة.")}</p><Button onClick={() => void infoQuery.refetch()}>إعادة المحاولة</Button></div> : disabled ? <div className="space-y-4 rounded-2xl border border-c2-neutral-200 bg-white p-8 text-center"><h2 className="text-xl font-bold">التجربة الافتراضية غير متاحة حاليًا</h2><p className="text-sm text-c2-slate-550">يرجى المحاولة لاحقًا. تبقى نتائجك السابقة متاحة في السجل.</p><Button asChild variant="outline" className="bg-white text-c2-navy-700"><Link href={`/${locale}/products`}>تصفح المنتجات<ArrowLeft className="size-4" /></Link></Button></div> : info && <>
          <div className="grid min-w-0 items-start gap-6 rounded-3xl border border-c2-slate-200 bg-white p-4 shadow-[0_10px_28px_rgba(16,34,53,0.08)] sm:p-7 md:grid-cols-[minmax(0,561fr)_minmax(0,612fr)] md:gap-8">
            <div className="min-w-0">
              <div className="mb-4 md:hidden"><TryOnCoinsBar info={info} onRecharge={() => setRechargeOpen(true)} /></div>
              {!hasPhoto && count > 0 && <p role="alert" className="mb-3 text-sm font-medium text-c2-danger">الصورة الشخصية مطلوبة لبدء التجربة.</p>}
              <UploadPhotoCard photoRef={photoRef} currentPhotoUrl={info.try_on_image_url} onUpload={(file) => upload.mutateAsync(file)} isUploading={upload.isPending} settingsHref={`/${locale}/settings?tab=try-on`}>
                <TryOnCustomization description={description} onDescriptionChange={setDescription} aspectRatio={aspectRatio} onAspectRatioChange={setAspectRatio} disabled={generate.isPending} />
              </UploadPhotoCard>
            </div>
            <section ref={columnRef} style={height ? { height } : undefined} className="flex min-h-0 min-w-0 flex-col gap-6" aria-labelledby="try-on-products">
              <div className="hidden md:block"><TryOnCoinsBar info={info} onRecharge={() => setRechargeOpen(true)} /></div>
              <div className="-mb-3 flex items-end justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <h2 id="try-on-products" className="text-lg font-bold text-c2-navy-925 sm:text-xl">المنتجات المضافة</h2>
                  {info.max_items > 0 && <p className="text-xs text-c2-slate-550">يمكنك تجربة حتى <bdi className="font-digits">{info.max_items}</bdi> قطع معًا</p>}
                </div>
                <Button type="button" variant="ghost" className="h-auto shrink-0 p-0 text-sm font-bold text-c2-navy-700 underline underline-offset-4 hover:bg-transparent" onClick={() => setPickerOpen(true)}>إضافة منتجات</Button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto pe-3 [&::-webkit-scrollbar]:w-[9px] [&::-webkit-scrollbar-thumb]:rounded-[14px] [&::-webkit-scrollbar-thumb]:bg-c2-navy-700 [&::-webkit-scrollbar-track]:rounded-[14px] [&::-webkit-scrollbar-track]:bg-c2-neutral-150">
                {list.isLoading ? <div className="grid min-h-60 place-items-center" role="status"><Loader2 className="size-7 animate-spin text-c2-navy-700" /></div> : list.isError ? <div role="alert" className="space-y-3 rounded-xl border p-5"><p className="text-sm">{getTryOnError(list.error, "تعذر تحميل المنتجات المضافة.")}</p><Button onClick={() => void list.refetch()}>إعادة المحاولة</Button></div> : products.length ? <div className="space-y-3">{products.map((product) => <TryOnProductCard key={product.id} product={product} variant="list" checked={!unchecked[product.id]} onCheckedChange={toggleProduct} image={choices[product.id]} onChangeImage={setImagePickerFor} onRemove={(id) => remove.mutate(id, { onSuccess: () => { toggleProduct(id, true); setImage(id, null); } })} isRemoving={remove.isPending && remove.variables === product.id} disabled={remove.isPending || generate.isPending} />)}</div> : <div className="flex min-h-90 flex-col items-center justify-center gap-4 rounded-2xl border border-c2-neutral-200 bg-c2-neutral-50 px-5 py-10 text-center"><span className="flex size-22 items-center justify-center rounded-full bg-c2-navy-700-a08"><TryOnIcon name="hanger" /></span><h3 className="text-lg font-bold text-c2-navy-900">لا توجد منتجات للتجربة بعد</h3><p className="max-w-80 text-sm leading-relaxed text-c2-slate-550">أضف الملابس من صفحات المنتجات باستخدام أيقونة التجربة، وستظهر هنا تلقائيًا.</p><Button type="button" className="h-12 bg-c2-navy-700 font-bold text-white" onClick={() => setPickerOpen(true)}>تصفح المنتجات<ArrowLeft className="size-4" /></Button></div>}
              </div>
              <div className="shrink-0 space-y-3">
                {count > info.max_items && <p role="alert" className="text-sm text-c2-danger">تجاوزت الحد الأقصى. أزل بعض المنتجات لتبقى <bdi className="font-digits">{info.max_items}</bdi> قطع أو أقل.</p>}
                {products.length > 0 && selectedIds.length === 0 && <p role="alert" className="text-center text-xs text-c2-danger">حدّد منتجًا واحدًا على الأقل لبدء التجربة.</p>}
                <Button type="button" className="h-13 w-full rounded-lg bg-c2-navy-700 text-base font-bold text-white" disabled={!canGenerate} onClick={startTryOn}>{generate.isPending ? <Loader2 className="size-5 animate-spin" /> : <TryOnIcon name="generate" />}{generate.isPending ? "جارٍ بدء التجربة..." : "ابدأ التجربة"}</Button>
                {(!hasPhoto || count === 0) && <p className="text-center text-xs text-c2-slate-550">أضف صورتك ومنتجًا واحدًا على الأقل لبدء التجربة.</p>}
              </div>
            </section>
          </div>
        </>}
        <TryOnHistory page={historyPage} setPage={setHistoryPage} enabled={isLoggedIn} selectedUuid={selectedUuid} onSelect={selectGeneration} />
        <TryOnImagePicker product={imagePickerFor} selected={imagePickerFor ? choices[imagePickerFor.id] : undefined} onSelect={setImage} onClose={() => setImagePickerFor(null)} />
        <TryOnRechargeDialog open={active && rechargeOpen} onOpenChange={setRechargeOpen} />
        <PaymentResultDialog payment={payment} onClose={closePayment} />
      </div>
    </div>
  );
}
