"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Image from "next/image";
import { isAxiosError } from "axios";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { useGetCoinsPackages, usePurchaseForMe } from "@/src/features/(dashboard)/coins/hooks";
import { getFeaturedLabel, getPackageName, isPackageOnSale } from "@/src/features/(dashboard)/coins/api";
import { useLanguage } from "@/src/hooks/use-language";
import { cn } from "@/src/lib/utils";
import { getTryOnError } from "../errors";
import { useTryOnInfo } from "../hooks";
import { TryOnIcon } from "./TryOnIcon";
import { isCoinsEnabled } from "@/src/config/features";

/** Figma writes prices as "35$"; cents show only when there are any. */
function formatPackagePrice(price: string, currency = "USD") {
  const amount = Number(price).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return currency.toUpperCase() === "USD" ? `${amount}$` : `${amount} ${currency}`;
}

type RechargeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "browse" opens the same packages from a menu, so it drops the "you ran out" headline. */
  mode?: "recharge" | "browse";
};

/** Renders nothing while the coins system is switched off (NEXT_PUBLIC_COINS_ENABLED). */
export function TryOnRechargeDialog(props: RechargeDialogProps) {
  return isCoinsEnabled() ? <RechargeDialog {...props} /> : null;
}

function RechargeDialog({ open, onOpenChange, mode = "recharge" }: RechargeDialogProps) {
  const purchaseLockRef = useRef(false);
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!purchaseLockRef.current) onOpenChange(next); }}>
      <DialogContent dir="rtl" showCloseButton={false} className="max-h-[92dvh] min-w-0 max-w-[calc(100%_-_3rem)] sm:max-h-[90dvh] gap-0 overflow-y-auto rounded-3xl border border-white/15 p-0 shadow-[0_25px_60px_-15px_rgba(10,20,32,0.8),0_0_50px_rgba(60,93,128,0.12)] sm:max-w-[1009px] sm:rounded-3xl" overlayClassName="backdrop-blur-[13.1px]">
        <RechargeContent purchaseLockRef={purchaseLockRef} mode={mode} />
      </DialogContent>
    </Dialog>
  );
}

/**
 * One sliding row for any number of packages. Nothing wraps onto a second line,
 * so the raised card can never cover another one, and the popup keeps its height.
 */
function PackageRow({ count, children }: { count: number; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const row = track.current;
    if (!row) return;
    // In a right-to-left row scrollLeft runs from 0 down to negative values.
    const offset = Math.abs(row.scrollLeft);
    setEdges({ start: offset <= 4, end: offset + row.clientWidth >= row.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    // The preselected package may sit past the first three.
    row.querySelector("input:checked")?.parentElement?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [count, measure]);

  const slide = (direction: -1 | 1) => {
    const card = track.current?.firstElementChild;
    if (card) track.current?.scrollBy({ left: direction * (card.clientWidth + 12), behavior: "smooth" });
  };
  const arrow = "pointer-events-auto hidden size-8 cursor-pointer place-items-center rounded-full shadow-[0_2px_8px_rgba(16,34,53,0.18)] sm:grid";

  return (
    <div className="relative">
      <div ref={track} onScroll={measure} className={cn("-mx-3 flex snap-x snap-mandatory scroll-px-1.5 items-center gap-2 overflow-x-auto px-1.5 pb-3 pt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:gap-3", count <= 3 && "justify-center")}>
        {children}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between" dir="ltr">
        <button type="button" className={cn(arrow, "-ms-4 bg-c2-navy-700 text-white hover:bg-c2-navy-900", edges.end && "invisible")} aria-label="عرض الباقات التالية" onClick={() => slide(-1)}><ChevronLeft className="size-4" /></button>
        <button type="button" className={cn(arrow, "-me-4 border border-c2-slate-200 bg-white text-c2-navy-700 hover:bg-c2-slate-25", edges.start && "invisible")} aria-label="عرض الباقات السابقة" onClick={() => slide(1)}><ChevronRight className="size-4" /></button>
      </div>
    </div>
  );
}

function RechargeContent({ purchaseLockRef, mode }: { purchaseLockRef: RefObject<boolean>; mode: "recharge" | "browse" }) {
  const packagesQuery = useGetCoinsPackages();
  const info = useTryOnInfo().data;
  // Figma has two headlines: the free coins ran out, or what is left does not cover one try.
  const freeRanOut = info?.free_coins_left === 0 && !info.paid_coins_left;
  const dailyCoins = info?.daily_coins ?? 0;
  const purchase = usePurchaseForMe();
  const queryClient = useQueryClient();
  const locale = useLanguage();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const packages = (packagesQuery.data?.packages ?? []).filter(isPackageOnSale);
  const selected = packages.find((item) => item.id === selectedId) ?? packages.find((item) => item.is_featured) ?? packages[0];
  const busy = purchase.isPending || submitted;

  async function refreshBalance() {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-coins"] }),
        queryClient.invalidateQueries({ queryKey: ["try-on", "info"] }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  async function checkout() {
    if (!selected || purchaseLockRef.current || busy || packagesQuery.isFetching || packagesQuery.isError) return;
    purchaseLockRef.current = true;
    setError("");
    try {
      // Always come back to the room: it shows the result of the payment.
      const callback = new URL(`/${locale}/virtual-try-on`, window.location.origin);
      const result = await purchase.mutateAsync({ package_id: selected.id, callback_url: callback.toString() });
      // A created transaction is not proof that payment was completed.
      setSubmitted(true);
      void refreshBalance();
      const paymentUrl = result.transaction?.payment_url;
      if (paymentUrl) {
        let destination: URL;
        try {
          destination = new URL(paymentUrl);
          if (destination.protocol !== "https:" || destination.username || destination.password) throw new Error("Invalid payment URL");
        } catch {
          setError("تعذر فتح رابط الدفع. يرجى التواصل مع الدعم لمراجعة طلب الشحن.");
          return;
        }
        window.location.assign(destination.toString());
      }
    } catch (cause) {
      setError(isAxiosError(cause) && cause.response?.status === 404
        ? "خدمة شحن الرصيد غير متاحة حاليًا. يرجى المحاولة لاحقًا."
        : getTryOnError(cause, "تعذر بدء شحن الرصيد. يرجى المحاولة مجددًا."));
    } finally {
      purchaseLockRef.current = false;
    }
  }

  return <>
    <DialogClose disabled={purchase.isPending} className="absolute end-6 top-10 z-10 sm:top-5 grid size-8 place-items-center rounded-full hover:bg-slate-100" aria-label="إغلاق"><TryOnIcon name="close" /></DialogClose>
    <div className="pointer-events-none absolute inset-x-0 top-0 h-40 rounded-t-3xl bg-linear-to-b from-c2-navy-610/10 to-transparent" />
    <div className="relative grid min-w-0 md:min-h-140 md:grid-cols-[minmax(0,630fr)_minmax(0,377fr)]">
      <div className="flex min-w-0 flex-col items-center justify-center gap-4 px-6 pb-5 pt-4 text-center sm:pb-8 sm:pt-14 md:pb-14 md:pt-28">
        <div className="max-w-96 space-y-1.5 sm:space-y-2">
          <DialogTitle className="text-base font-medium leading-6 text-c2-navy-920 sm:text-2xl sm:font-bold sm:leading-[33px] sm:tracking-[-0.6px] sm:text-c2-navy-700">{mode === "browse" ? "باقات التلبيس" : freeRanOut ? "انتهى الرصيد المجاني لهذا اليوم" : "رصيدك غير كافٍ"}</DialogTitle>
          <DialogDescription className="text-xs leading-[21.94px] text-c2-slate-560 sm:text-[13.5px] sm:text-c2-slate-500">{mode === "browse" ? "اختر الباقة المناسبة لك واحصل على رصيد إضافي لتجربة الملابس على صورتك." : dailyCoins > 0 ? <>{dailyCoins === 2 ? "رصيدان مجانيان جديدان" : <><bdi className="font-digits">{dailyCoins}</bdi> رصيد مجاني جديد</>} بانتظارك غدًا، أو احصل على رصيد إضافي الآن</> : "احصل على رصيد إضافي لمتابعة تجربة الملابس."}</DialogDescription>
        </div>

        {packagesQuery.isPending ? <div role="status" className="grid min-h-48 w-full place-items-center text-c2-navy-700"><Loader2 className="size-7 animate-spin" /><span className="sr-only">جارٍ تحميل خيارات الشحن</span></div>
          : packagesQuery.isError ? <div role="alert" className="flex min-h-48 flex-col items-center justify-center gap-3"><p className="text-sm text-c2-danger">تعذر تحميل خيارات الشحن.</p><Button variant="outline" onClick={() => void packagesQuery.refetch()}>إعادة المحاولة</Button></div>
            : !packages.length ? <p role="status" className="py-16 text-sm text-c2-slate-500">لا تتوفر خيارات لشحن الرصيد حاليًا. يرجى المحاولة لاحقًا.</p>
              : <fieldset disabled={busy} className="w-full min-w-0 max-w-[559px] sm:pt-4">
                <legend className="sr-only">اختر رصيد الشحن</legend>
                <PackageRow count={packages.length}>
                  {packages.map((item) => {
                    const checked = selected?.id === item.id;
                    return <label key={item.id} className={cn("relative block min-w-0 shrink-0 cursor-pointer snap-start sm:basis-[calc((100%_-_1.5rem)/3)]", packages.length > 3 ? "basis-[30%]" : "basis-[calc((100%_-_1rem)/3)]")}>
                      <input type="radio" name="try-on-coins-package" value={item.id} checked={checked} onChange={() => setSelectedId(item.id)} className="peer sr-only" />
                      <span className={cn("relative flex h-[127px] min-w-0 flex-col items-center justify-center rounded-xl border border-c2-navy-700 bg-white px-1.5 text-c2-neutral-950 sm:h-35 sm:rounded-2xl sm:px-3 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-c2-navy-700 peer-focus-visible:ring-offset-4 peer-disabled:cursor-default", checked && "h-[135px] -translate-y-1 rounded-2xl border-2 bg-c2-blue-150 sm:h-[152px] sm:-translate-y-1.5")}>
                        <span className="absolute start-2.5 top-2.5 hidden sm:block"><TryOnIcon name={checked ? "packageSelected" : "packageUnselected"} /></span>
                        {getFeaturedLabel(item) && <span className="absolute inset-x-0 -top-2.5 mx-auto w-fit max-w-full truncate rounded-full border border-white/30 bg-linear-to-r from-c2-navy-700 to-c2-navy-350 px-[11px] py-[3px] text-[10.5px] font-bold leading-[15.75px] text-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]">{getFeaturedLabel(item)}</span>}
                        {/* On phones the radio sits beside the name; from sm up it moves to the corner.
                            shrink-0 keeps the full line box, so Arabic dots are never clipped. */}
                        <span className="flex w-full shrink-0 items-center justify-center gap-1 sm:px-4">
                          <span className="shrink-0 sm:hidden"><TryOnIcon name={checked ? "packageSelected" : "packageUnselected"} /></span>
                          <span className="min-w-0 truncate text-sm font-bold leading-6 tracking-[-0.6px] sm:text-base">{getPackageName(item)}</span>
                        </span>
                        <span className={cn("mt-1 shrink-0 font-digits font-bold tracking-[-0.6px]", checked ? "text-xl leading-7 text-c2-navy-700 sm:text-[28px]" : "text-lg leading-6 sm:text-2xl")} dir="ltr">{Number(item.coins_count).toLocaleString("en-US")}</span>
                        <span className={cn("mt-1 shrink-0 text-xs font-medium leading-[16.5px]", checked ? "text-c2-navy-700" : "text-c2-slate-650")}>رصيد</span>
                        <span className="mt-2 w-full shrink-0 border-t border-c2-navy-610/20 pt-3 font-digits text-base font-bold leading-[19.5px]" dir="ltr">{formatPackagePrice(item.price, item.currency)}</span>
                      </span>
                    </label>;
                  })}
                </PackageRow>
              </fieldset>}

        <div className="flex w-full max-w-[535px] flex-col items-center gap-3 pt-2">
          {error && <p role="alert" className="text-sm leading-relaxed text-c2-danger">{error}</p>}
          {submitted ? <>
            <p role="status" className="text-sm leading-relaxed text-c2-navy-700">تم إرسال طلب الشحن. يُحدّث رصيدك بعد تأكيد الدفع.</p>
            <Button className="h-13 w-full bg-c2-navy-700 font-bold text-white" onClick={() => void refreshBalance()} disabled={refreshing}>{refreshing && <Loader2 className="size-4 animate-spin" />}تحديث الرصيد</Button>
          </> : <Button className="h-13 w-full rounded-lg bg-c2-navy-700 text-base font-bold text-white shadow-[0_4px_6px_-4px_rgba(212,168,67,0.25)]" onClick={() => void checkout()} disabled={!selected || busy || packagesQuery.isFetching || packagesQuery.isError}>{purchase.isPending ? <Loader2 className="size-4 animate-spin" /> : <span className="order-last rotate-180"><TryOnIcon name="paymentArrow" /></span>}{purchase.isPending ? "جارٍ فتح الدفع..." : "احصل على الرصيد الآن"}</Button>}
          <p className="hidden items-center justify-center gap-1.5 text-xs text-c2-slate-600 sm:flex"><TryOnIcon name="paymentLock" />الدفع آمن ومشفر بالكامل</p>
        </div>
      </div>
      <div className="order-first flex items-center justify-center pt-20 sm:bg-c2-navy-610-a5 sm:py-5 md:order-last md:min-h-140">
        <div className="relative h-32 w-35 overflow-hidden sm:h-40 sm:w-44 md:h-[281px] md:w-[307px]"><Image src="/virtual-try-on/261d3.png" alt="" width={580} height={317} className="absolute max-w-none" style={{ width: "188.91%", height: "112.89%", left: "-46.89%", top: "-5.78%" }} aria-hidden="true" /></div>
      </div>
    </div>
  </>;
}
