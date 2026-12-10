"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Loader2, ImageOff, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { useLanguage } from "@/src/hooks/use-language";
import { cn, fixMediaUrl } from "@/src/lib/utils";
import { tryOnKeys, useDeleteTryOnGeneration, useTryOnGeneration, useTryOnGenerations } from "../hooks";
import { ConfirmDeleteModal } from "@/src/components/(dashboard)/ConfirmDeleteModal";
import { getTryOnError } from "../errors";
import { downloadTryOnImage, shareTryOnImage } from "../media";
import { isGenerationInProgress, type TryOnGeneration } from "../types";
import { TryOnIcon } from "./TryOnIcon";

function ResultImage({ generation, sizes = "250px" }: { generation: TryOnGeneration; sizes?: string }) {
  if (isGenerationInProgress(generation.status)) return <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-c2-navy-700" role="status"><Loader2 className="size-8 animate-spin" /><p className="text-sm">جارٍ إنشاء إطلالتك...</p><p className="text-xs text-c2-slate-550">يمكنك مغادرة الصفحة وسنُعلمك عند اكتمالها.</p></div>;
  if (generation.status === "failed" || !generation.result_url) return <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center"><ImageOff className="size-8 text-c2-danger" /><p className="text-sm font-bold">تعذر إنشاء الصورة</p><p className="text-xs text-c2-slate-550">{generation.error_message || "يرجى المحاولة مجددًا بصورة واضحة."}</p>{generation.coins_refunded && <p className="text-xs text-c2-navy-700">أُعيد الرصيد إلى حسابك.</p>}</div>;
  return <Image src={fixMediaUrl(generation.result_url)} alt="نتيجة تجربة الملابس على صورتك" fill sizes={sizes} className="object-cover" unoptimized />;
}

const arrowClass = "pointer-events-auto grid size-9 place-items-center rounded-full shadow-[0_2px_8px_rgba(16,34,53,0.18)] transition-colors";
/** Blue while there is more to scroll that way, white once that end is reached. */
const arrowLive = "cursor-pointer bg-c2-navy-700 text-white hover:bg-c2-navy-900";
const arrowIdle = "cursor-default border border-c2-slate-200 bg-white text-c2-navy-700";

function expirationLabel(generation: TryOnGeneration) {
  const created = new Date(generation.created_at.replace(" ", "T")).getTime();
  if (!Number.isFinite(created)) return "محفوظة لمدة 30 يومًا";
  const days = Math.max(0, Math.ceil((created + 30 * 86_400_000 - Date.now()) / 86_400_000));
  return `${days} يومًا`;
}

export function TryOnHistory({ page, setPage, enabled, selectedUuid, onSelect }: { page: number; setPage: (page: number) => void; enabled: boolean; selectedUuid: string; onSelect: (uuid: string) => void }) {
  const [toDelete, setToDelete] = useState("");
  const remove = useDeleteTryOnGeneration();
  const track = useRef<HTMLDivElement>(null);
  const history = useTryOnGenerations(page, enabled);
  const detail = useTryOnGeneration(selectedUuid, enabled);
  const locale = useLanguage();
  const queryClient = useQueryClient();
  // Which ends of the results row are reached; an arrow turns white once there is nothing left on its side.
  const [edges, setEdges] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const row = track.current;
    if (!row) return;
    // In a right-to-left row scrollLeft runs from 0 down to negative values.
    const offset = Math.abs(row.scrollLeft);
    setEdges({ start: offset <= 4, end: offset + row.clientWidth >= row.scrollWidth - 4 });
  }, []);
  const items = history.data?.items;
  useEffect(() => {
    const row = track.current;
    if (!row) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [items, measure]);
  // The dialog follows the URL, which updates a beat later: close it at once on the user's click.
  const [dismissedUuid, setDismissedUuid] = useState("");
  // Once the URL has caught up, forget the dismissal so the same result can be opened again.
  if (!selectedUuid && dismissedUuid) setDismissedUuid("");
  const detailsOpen = !!selectedUuid && selectedUuid !== dismissedUuid;
  const closeDetails = () => { setDismissedUuid(selectedUuid); onSelect(""); };
  useEffect(() => {
    if (!detail.data || isGenerationInProgress(detail.data.status)) return;
    void queryClient.invalidateQueries({ queryKey: tryOnKeys.generations });
    void queryClient.invalidateQueries({ queryKey: tryOnKeys.info });
  }, [detail.data?.status, selectedUuid, queryClient, detail.data]);
  const result = detail.data;
  return (
    <section aria-labelledby="try-on-results" className="min-w-0 space-y-4">
      <h2 id="try-on-results" className="text-lg font-bold text-c2-navy-925 sm:text-xl">آخر نتائج التلبيس</h2>
      {history.isLoading ? <div className="flex min-h-32 items-center justify-center rounded-2xl border border-c2-slate-200 bg-white" role="status"><Loader2 className="size-7 animate-spin text-c2-navy-700" /><span className="sr-only">جارٍ تحميل النتائج</span></div> :
        history.isError ? <div role="alert" className="rounded-2xl border border-c2-slate-200 bg-white p-7"><p>{getTryOnError(history.error, "تعذر تحميل النتائج.")}</p><Button variant="ghost" onClick={() => void history.refetch()}>إعادة المحاولة</Button></div> :
        !history.data?.items.length ? <div className="flex items-center gap-5 rounded-2xl border border-c2-slate-200 bg-white p-5 sm:p-7">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-c2-navy-40"><TryOnIcon name="results" /></span>
          <div className="min-w-0 space-y-1.5"><h3 className="text-base font-bold text-c2-navy-925 sm:text-lg">لم تبدأ أي تجربة بعد</h3><p className="text-sm leading-relaxed text-c2-slate-550">اختر منتجاتك وأضف صورتك، ثم اضغط «ابدأ التجربة» وستظهر نتائجك هنا.</p></div>
        </div> :
        <div className="relative rounded-2xl border border-c2-slate-200 bg-white p-4 shadow-[0_4px_12px_rgba(16,34,53,0.06)]">
          <div key={history.data.items[0].uuid} ref={track} onScroll={measure} className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {history.data.items.map((generation) => {
              const ready = generation.status === "completed" && !!generation.result_url;
              return <article key={generation.uuid} className="relative h-[286px] w-[259px] shrink-0 snap-start overflow-hidden rounded-[10px] bg-c2-slate-25">
                <ResultImage generation={generation} />
                <div className="absolute left-3 top-3.5 flex flex-col gap-3.25">
                  {ready && <>
                    <button type="button" className="grid size-[27px] cursor-pointer place-items-center rounded-sm bg-white/91 hover:bg-white" aria-label="تنزيل نتيجة التجربة" onClick={() => void downloadTryOnImage(generation.result_url!, `aatene-${generation.uuid}.png`)}><TryOnIcon name="resultDownload" /></button>
                    <button type="button" className="grid size-[27px] cursor-pointer place-items-center rounded-sm bg-white/91 hover:bg-white" aria-label="مشاركة نتيجة التجربة" onClick={() => void shareTryOnImage(generation.result_url!)}><TryOnIcon name="resultShare" /></button>
                  </>}
                  <button type="button" className="grid size-[27px] cursor-pointer place-items-center rounded-sm bg-white/91 hover:bg-white" aria-label="عرض الصورة وتفاصيل التجربة" onClick={() => onSelect(generation.uuid)}><TryOnIcon name="resultView" /></button>
                  {!isGenerationInProgress(generation.status) && <button type="button" className="grid size-[27px] cursor-pointer place-items-center rounded-sm bg-white/91 hover:bg-white" aria-label="حذف نتيجة التجربة" onClick={() => setToDelete(generation.uuid)}><Image src="/icons/try-on-admin/delete.svg" alt="" width={16} height={16} unoptimized aria-hidden="true" /></button>}
                </div>
                <span className="absolute bottom-3.5 right-3.5 flex w-[71px] items-center justify-center gap-1 rounded-[13px] bg-c2-neutral-640-a76 p-[7px] text-xs text-white"><TryOnIcon name="clock" /><span>{expirationLabel(generation)}</span></span>
              </article>;
            })}
          </div>
          {!(edges.start && edges.end) && <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between" dir="ltr">
            <button type="button" disabled={edges.end} className={cn(arrowClass, edges.end ? arrowIdle : arrowLive)} aria-label="عرض النتائج التالية" onClick={() => track.current?.scrollBy({ left: -271, behavior: "smooth" })}><ChevronLeft className="size-4" /></button>
            <button type="button" disabled={edges.start} className={cn(arrowClass, edges.start ? arrowIdle : arrowLive)} aria-label="عرض النتائج السابقة" onClick={() => track.current?.scrollBy({ left: 271, behavior: "smooth" })}><ChevronRight className="size-4" /></button>
          </div>}
        </div>}
      {!!history.data && history.data.pagination.total_pages > 1 && <div className="flex items-center justify-center gap-4">
        <Button variant="ghost" disabled={page <= 1 || history.isFetching} onClick={() => setPage(page - 1)}>السابق</Button>
        <span className="font-digits text-sm" dir="ltr">{page} / {history.data.pagination.total_pages}</span>
        <Button variant="ghost" disabled={page >= history.data.pagination.total_pages || history.isFetching} onClick={() => setPage(page + 1)}>التالي</Button>
      </div>}
      <ConfirmDeleteModal
        isOpen={!!toDelete}
        onClose={() => setToDelete("")}
        onConfirm={() => remove.mutate(toDelete, {
          onSuccess: () => {
            if (toDelete === selectedUuid) onSelect("");
            // Removing the last card of a page would otherwise leave an empty page behind.
            if (history.data?.items.length === 1 && page > 1) setPage(page - 1);
            setToDelete("");
          },
        })}
        title="هل أنت متأكد من حذف هذه النتيجة؟"
        description="سيتم حذف الصورة نهائيًا من نتائجك. لا يمكن التراجع عن هذا الإجراء."
        confirmPosition="start"
        isLoading={remove.isPending}
        autoCloseOnConfirm={false}
      />
      <Dialog open={detailsOpen} onOpenChange={(open) => { if (!open) closeDetails(); }}>
        <DialogContent dir="rtl" showCloseButton={false} className="max-h-[90dvh] min-w-0 max-w-2xl overflow-y-auto rounded-2xl">
          <DialogClose className="absolute end-3 top-3 z-50 grid size-10 cursor-pointer place-items-center rounded-full text-c2-navy-700 hover:bg-c2-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-c2-navy-700" aria-label="إغلاق"><X className="size-5" /></DialogClose>
          <DialogHeader className="pe-10"><DialogTitle>تفاصيل التجربة</DialogTitle><DialogDescription>يمكنك العودة إلى نتائجك خلال 30 يومًا من إنشائها.</DialogDescription></DialogHeader>
          {detail.isLoading ? <Loader2 className="mx-auto my-12 size-8 animate-spin text-c2-navy-700" /> : detail.isError ? <div role="alert"><p>{getTryOnError(detail.error, "تعذر تحميل التجربة.")}</p><Button variant="ghost" onClick={() => void detail.refetch()}>إعادة المحاولة</Button></div> : result && <div className="flex min-w-0 flex-col gap-4">
            <div className="relative mx-auto h-[min(56dvh,480px)] w-full max-w-90 shrink-0 overflow-hidden rounded-xl bg-c2-slate-50"><ResultImage generation={result} sizes="360px" /></div>
            {!!result.products.length && <div className="flex flex-wrap gap-2">{result.products.map((product) => <Link key={product.id} href={`/${locale}/products/${encodeURIComponent(product.slug || String(product.id))}`} className="rounded-lg border border-c2-neutral-200 px-3 py-2 text-sm text-c2-navy-700 hover:bg-c2-slate-50">{product.name}</Link>)}</div>}
            <p className="text-xs text-c2-slate-550">تاريخ التجربة: <bdi className="font-digits">{result.created_at}</bdi> · التكلفة: <bdi className="font-digits">{result.coins_refunded ? 0 : result.coins_cost}</bdi> رصيد</p>
            {result.status === "completed" && result.result_url && <div className="flex gap-3"><Button className="flex-1 bg-c2-navy-700 text-white" onClick={() => void downloadTryOnImage(result.result_url!, `aatene-${result.uuid}.png`)}><TryOnIcon name="download" />تنزيل الصورة</Button><Button variant="outline" className="flex-1 bg-white text-c2-navy-700" onClick={() => void shareTryOnImage(result.result_url!)}><TryOnIcon name="share" />مشاركة</Button></div>}
          </div>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
