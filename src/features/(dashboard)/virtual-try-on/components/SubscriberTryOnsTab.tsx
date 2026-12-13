"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Pagination } from "@/src/components/ui/Pagination";
import { useDebounce } from "@/src/hooks/use-debounce";
import { ADMIN_ACTION_CHIP, ADMIN_SEARCH_INPUT, ADMIN_SECTION_TITLE } from "./adminStyles";
import { fixMediaUrl } from "@/src/lib/utils";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { isGenerationInProgress } from "@/src/features/(web)/virtual-try-on/types";
import { TryOnMedia } from "@/src/features/(web)/virtual-try-on/components/TryOnMedia";
import { useSubscriberTryOn, useSubscriberTryOns } from "../hooks";
import type { SubscriberTryOn } from "../types";
import { formatCount, formatDay } from "../format";
import { AdminTable, AdminTableCell, AdminTableRow, AdminTableStatus } from "./AdminTable";

const PER_PAGE = 10;
const HEADERS = ["المنتجات المختارة", "عدد المنتجات", "الرصيد", "النتيجة النهائية", "تاريخ التجربة", "عمليات"];

type Product = SubscriberTryOn["products"][number];

function ProductThumb({ product, size = 32 }: { product: Product; size?: number }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-c2-slate-25" style={{ width: size, height: size }}>
      <TryOnMedia src={product.image || product.cover} alt="" sizes={`${size}px`} />
    </span>
  );
}

function statusLabel(item: SubscriberTryOn) {
  if (isGenerationInProgress(item.status)) return "قيد الإنشاء";
  if (item.status === "failed") return "فشلت التجربة";
  return null;
}

function productsCount(item: SubscriberTryOn) {
  return item.products_count ?? item.products.length;
}

export function SubscriberTryOnsTab({ userId }: { userId: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400).trim();
  const tryOns = useSubscriberTryOns(userId, { page, per_page: PER_PAGE, search: debounced || undefined });
  const [productsOf, setProductsOf] = useState<SubscriberTryOn | null>(null);
  const [previewOf, setPreviewOf] = useState<SubscriberTryOn | null>(null);
  const [detailsUuid, setDetailsUuid] = useState("");
  const rows = tryOns.data?.items ?? [];
  const totalPages = tryOns.data?.pagination.total_pages ?? 0;

  return (
    <div className="space-y-4">
      <h3 className={ADMIN_SECTION_TITLE}>سجل استخدام التلبيس الافتراضي</h3>
      <div className="relative">
        <Image src="/icons/try-on-admin/search-detail.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2" />
        <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="ابحث باسم المنتج" aria-label="ابحث باسم المنتج" className={`${ADMIN_SEARCH_INPUT} border-c2-navy-60 placeholder:text-c2-slate-600`} />
        {tryOns.isFetching && !tryOns.isLoading && <Loader2 aria-hidden="true" className="absolute end-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-c2-gray-400" />}
      </div>

      <AdminTable headers={HEADERS} variant="detail" minWidth="min-w-200">
        {tryOns.isLoading ? <AdminTableStatus colSpan={HEADERS.length}><Loader2 className="mx-auto size-6 animate-spin text-c2-gray-400" /><span className="sr-only">جارٍ تحميل التجارب</span></AdminTableStatus>
          : tryOns.isError && !tryOns.data ? <AdminTableStatus colSpan={HEADERS.length}><p role="alert" className="mb-3 text-c2-danger">{getTryOnError(tryOns.error, "تعذر تحميل سجل التجارب.")}</p><Button variant="outline" onClick={() => void tryOns.refetch()}>إعادة المحاولة</Button></AdminTableStatus>
            : rows.length === 0 ? <AdminTableStatus colSpan={HEADERS.length}>{debounced ? "لا توجد تجارب تطابق بحثك." : "لم يجرّب هذا المستخدم أي منتج بعد."}</AdminTableStatus>
              : rows.map((item) => {
                const shown = item.products.slice(0, 3);
                const extra = productsCount(item) - shown.length;
                const status = statusLabel(item);
                return (
                  <AdminTableRow key={item.uuid}>
                    <AdminTableCell>
                      <button type="button" onClick={() => setProductsOf(item)} disabled={!item.products.length} aria-label={`عرض المنتجات المختارة (${productsCount(item)})`} className="flex cursor-pointer items-center gap-2">
                        {shown.map((product) => <ProductThumb key={product.id} product={product} />)}
                        {extra > 0 && <span className="flex size-8 items-center justify-center rounded-lg border border-c2-navy-60 bg-c2-slate-25 font-digits text-xs font-bold text-c2-navy-700" dir="ltr">+{extra}</span>}
                      </button>
                    </AdminTableCell>
                    <AdminTableCell className="font-digits">{formatCount(productsCount(item))}</AdminTableCell>
                    <AdminTableCell>
                      <bdi className="font-digits">{formatCount(item.coins_cost)}</bdi>
                      {item.coins_refunded && <span className="ms-2 rounded-full bg-c2-green-550-a10 px-2 py-0.5 text-xs text-c2-emerald-600">مُسترد</span>}
                    </AdminTableCell>
                    <AdminTableCell>
                      {item.result_url && item.status === "completed" ? (
                        <button type="button" onClick={() => setPreviewOf(item)} aria-label="معاينة النتيجة" className="relative mx-auto block size-11 cursor-pointer overflow-hidden rounded-xl bg-c2-slate-25">
                          <Image src={fixMediaUrl(item.result_url)} alt="" fill sizes="44px" className="object-cover" unoptimized />
                        </button>
                      ) : <span className="text-sm text-c2-slate-560">{status ?? "—"}</span>}
                    </AdminTableCell>
                    <AdminTableCell className="whitespace-nowrap font-digits">{formatDay(item.created_at)}</AdminTableCell>
                    <AdminTableCell>
                      <button type="button" onClick={() => setDetailsUuid(item.uuid)} aria-label="تفاصيل التجربة" className={`${ADMIN_ACTION_CHIP} mx-auto bg-c2-cyan-50`}><Image src="/icons/try-on-admin/view.svg" alt="" width={18} height={18} unoptimized /></button>
                    </AdminTableCell>
                  </AdminTableRow>
                );
              })}
      </AdminTable>

      {totalPages > 1 && <div className="flex justify-center"><Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} /></div>}

      <Dialog open={!!productsOf} onOpenChange={(open) => { if (!open) setProductsOf(null); }}>
        <DialogContent dir="rtl" className="max-h-[85dvh] overflow-y-auto rounded-2xl sm:max-w-md">
          <DialogHeader className="pe-6 text-start"><DialogTitle>جميع المنتجات</DialogTitle><DialogDescription className="sr-only">المنتجات التي اختارها المستخدم لهذه التجربة.</DialogDescription></DialogHeader>
          <ul className="divide-y divide-c2-neutral-200">
            {productsOf?.products.map((product) => <li key={product.id} className="flex items-center gap-3 py-3"><ProductThumb product={product} size={48} /><span className="text-sm font-medium text-c2-navy-900">{product.name}</span></li>)}
          </ul>
          <Button variant="outline" onClick={() => setProductsOf(null)} className="w-full">إغلاق</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewOf} onOpenChange={(open) => { if (!open) setPreviewOf(null); }}>
        <DialogContent dir="rtl" className="max-h-[90dvh] min-w-0 overflow-y-auto rounded-2xl sm:max-w-lg">
          <DialogHeader className="pe-6 text-start"><DialogTitle>معاينة النتيجة</DialogTitle><DialogDescription>نتيجة التلبيس النهائية</DialogDescription></DialogHeader>
          {previewOf?.result_url && <div className="relative mx-auto aspect-[3/4] w-full max-w-90 overflow-hidden rounded-xl bg-c2-slate-50"><Image src={fixMediaUrl(previewOf.result_url)} alt="نتيجة التلبيس النهائية" fill sizes="360px" className="object-contain" unoptimized /></div>}
          {!!previewOf?.products.length && <p className="text-sm text-c2-neutral-600">تم إنشاء النتيجة من {previewOf.products.map((product) => product.name).join("، ")}.</p>}
          <Button variant="outline" onClick={() => setPreviewOf(null)} className="w-full">إغلاق</Button>
        </DialogContent>
      </Dialog>

      <TryOnDetailsDialog userId={userId} uuid={detailsUuid} onClose={() => setDetailsUuid("")} />
    </div>
  );
}

function TryOnDetailsDialog({ userId, uuid, onClose }: { userId: number; uuid: string; onClose: () => void }) {
  const detail = useSubscriberTryOn(userId, uuid);
  const item = detail.data;
  return (
    <Dialog open={!!uuid} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent dir="rtl" className="max-h-[90dvh] min-w-0 overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader className="pe-6 text-start"><DialogTitle>تفاصيل التجربة</DialogTitle><DialogDescription className="sr-only">النتيجة والمنتجات والرصيد المستهلك.</DialogDescription></DialogHeader>
        {detail.isLoading ? <Loader2 className="mx-auto my-12 size-8 animate-spin text-c2-navy-700" /> : detail.isError || !item ? (
          <div role="alert" className="space-y-3"><p>{getTryOnError(detail.error, "تعذر تحميل التجربة.")}</p><Button variant="outline" onClick={() => void detail.refetch()}>إعادة المحاولة</Button></div>
        ) : <>
          <div className="space-y-2">
            <p className="text-sm font-medium text-c2-neutral-800">النتيجة النهائية</p>
            <div className="relative mx-auto flex aspect-[3/4] w-full max-w-72 items-center justify-center overflow-hidden rounded-xl bg-c2-slate-50">
              {item.result_url && item.status === "completed" ? <Image src={fixMediaUrl(item.result_url)} alt="نتيجة التلبيس النهائية" fill sizes="288px" className="object-contain" unoptimized />
                : <div className="flex flex-col items-center gap-2 p-4 text-center text-sm text-c2-neutral-600">{isGenerationInProgress(item.status) ? <Loader2 className="size-6 animate-spin" /> : <ImageOff className="size-6 text-c2-danger" />}{statusLabel(item)}{item.error_message && <span className="text-xs">{item.error_message}</span>}</div>}
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-c2-slate-50 p-3"><dt className="text-xs text-c2-neutral-600">المنتجات المختارة</dt><dd className="mt-1 font-bold"><bdi className="font-digits">{formatCount(productsCount(item))}</bdi> منتجات</dd></div>
            <div className="rounded-xl bg-c2-slate-50 p-3"><dt className="text-xs text-c2-neutral-600">الرصيد المستهلك</dt><dd className="mt-1 font-bold"><bdi className="font-digits">{formatCount(item.coins_refunded ? 0 : item.coins_cost)}</bdi></dd></div>
            <div className="rounded-xl bg-c2-slate-50 p-3"><dt className="text-xs text-c2-neutral-600">التاريخ</dt><dd className="mt-1 font-digits font-bold">{formatDay(item.created_at)}</dd></div>
          </dl>
          {!!item.products.length && <ul className="flex flex-wrap gap-2">{item.products.map((product) => <li key={product.id} className="flex items-center gap-2 rounded-lg border border-c2-neutral-200 p-1.5 pe-3 text-sm"><ProductThumb product={product} size={32} />{product.name}</li>)}</ul>}
          {item.description && <p className="text-sm text-c2-neutral-600">الوصف: {item.description}</p>}
        </>}
        <Button variant="outline" onClick={onClose} className="w-full">إغلاق</Button>
      </DialogContent>
    </Dialog>
  );
}
