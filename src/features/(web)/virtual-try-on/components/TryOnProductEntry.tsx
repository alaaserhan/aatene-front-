"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { useLanguage } from "@/src/hooks/use-language";
import { useAuth } from "@/src/auth";
import { cn } from "@/src/lib/utils";
import { useAddToTryOnList, useIsInTryOnRoom, useRemoveFromTryOnList, useTryOnInfo } from "../hooks";
import { TryOnIcon } from "./TryOnIcon";
import { useTryOnImageChoices } from "../image-choice";
import { productImageActionClassName } from "../../product/components/productImageAction";
import { TryOnRechargeDialog } from "./TryOnRechargeDialog";
import { isCoinsEnabled } from "@/src/config/features";

interface TryOnProductEntryProps {
  productId: number;
  productName: string;
  /** The product's `is_try_on_available` flag from the API. */
  available?: boolean | number | string;
  className?: string;
  variant?: "default" | "card";
  /** The image of what is picked on the product page; it becomes the one tried on. */
  preferredImage?: string | null;
}

/**
 * The try-on button on a product. It is drawn from the product's own flag, so
 * it appears with the card; the account's try-on details load behind it.
 * Like the favourite button it is a toggle: one press adds the product to the
 * try-on room, the next removes it. Only a first-time user gets the welcome popup.
 */
export function TryOnProductEntry({ available, ...props }: TryOnProductEntryProps) {
  const { isLoggedIn } = useAuth();
  const eligible = available === true || available === 1 || available === "1";
  return eligible && isLoggedIn ? <TryOnEntry {...props} /> : null;
}

function TryOnEntry({ productId, productName, className, variant = "default", preferredImage }: Omit<TryOnProductEntryProps, "available">) {
  const [open, setOpen] = useState(false);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  // Pressed before the account's details arrived: the press waits for them, then goes through.
  const [queued, setQueued] = useState(false);
  const locale = useLanguage();
  const router = useRouter();
  const info = useTryOnInfo();
  const data = info.data;
  // Shared cache with the room. It loads alongside the details and is only skipped once the feature is known to be off.
  const { list, inRoom } = useIsInTryOnRoom(productId, data?.is_active !== false && !info.isError);
  const add = useAddToTryOnList();
  const { setImage } = useTryOnImageChoices();
  const remove = useRemoveFromTryOnList();
  const busy = add.isPending || remove.isPending;
  // The welcome gift copy only makes sense while welcome coins are switched on.
  const isFirstVisit = !!data?.is_first_use && (data.welcome_coins ?? 0) > 0;
  const dailyCoins = data?.daily_coins ?? 0;
  // Show the state being switched to while the request runs, like the favourite button.
  const shownInRoom = add.isPending ? true : remove.isPending ? false : inRoom;
  const insufficientBalance = !!data && data.coins_per_generation > 0 && data.coins_balance < data.coins_per_generation;

  // Hidden only once the server says the feature is off, or its details cannot be loaded.
  if (data ? !data.is_active : info.isError) return null;

  const close = () => setOpen(false);

  function hasRoomFor(details: NonNullable<typeof data>, room: NonNullable<typeof list.data>) {
    if (room.pagination.total < details.max_items) return true;
    toast.error(`يمكن إضافة ${details.max_items} منتجات كحد أقصى. أزل منتجًا من غرفة التجربة أولًا.`);
    return false;
  }

  async function toggle() {
    if (busy || queued) return;
    let details = data;
    let room = list.isFetching ? undefined : list.data;
    if (!details || !room) {
      setQueued(true);
      try {
        const [freshInfo, freshList] = await Promise.all([details ? null : info.refetch(), list.refetch()]);
        details = details ?? freshInfo?.data;
        room = freshList.data;
      } finally {
        setQueued(false);
      }
      if (!details?.is_active || !room) return;
    }
    if (room.items.some((item) => item.id === productId)) {
      remove.mutate(productId);
      return;
    }
    if (details.is_first_use && (details.welcome_coins ?? 0) > 0) {
      setOpen(true);
      return;
    }
    if (!hasRoomFor(details, room)) return;
    setImage(productId, preferredImage ?? null);
    add.mutate(productId);
  }

  async function select(goToRoom: boolean) {
    if (!data) return;
    if (goToRoom && insufficientBalance) {
      if (!isCoinsEnabled()) {
        toast.error("رصيدك غير كافٍ لتجربة جديدة حاليًا.");
        return;
      }
      close();
      setRechargeOpen(true);
      return;
    }
    if (!list.data || list.isFetching || list.isError) return;
    const included = list.data.items.some((item) => item.id === productId);
    if (!included && !hasRoomFor(data, list.data)) return;
    try {
      if (!included || preferredImage) setImage(productId, preferredImage ?? null);
      if (!included) await add.mutateAsync(productId);
      close();
      if (goToRoom) router.push(`/${locale}/virtual-try-on`);
    } catch {
      // The mutation displays the API error and keeps the dialog open.
    }
  }

  return <>
    <Button type="button" variant="ghost" size="icon" aria-pressed={shownInRoom} className={cn("group/try-on", variant === "card" ? productImageActionClassName : "relative z-20 size-10 rounded-full bg-white/55 p-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.3),0_4px_8px_3px_rgba(0,0,0,0.15)] backdrop-blur-sm hover:bg-white/85 sm:size-12 sm:p-3", className)} aria-label={shownInRoom ? `إزالة ${productName} من غرفة التجربة` : `إضافة ${productName} إلى غرفة التجربة`} title={shownInRoom ? "إزالة من غرفة التجربة" : "إضافة إلى غرفة التجربة"} onClick={(event) => { event.preventDefault(); event.stopPropagation(); void toggle(); }}>
      {queued ? <Loader2 className="size-5 animate-spin text-c2-navy-700" /> : <>
        {/* Phones get the heart's glyph size; the full 24px glyph crowded the small cards. */}
        <TryOnIcon name="entry" className={cn("size-5 sm:size-6", shownInRoom ? "hidden" : "group-hover/try-on:hidden")} />
        <TryOnIcon name="entryActive" className={cn("size-5 sm:size-6", shownInRoom ? "" : "hidden group-hover/try-on:block")} />
      </>}
    </Button>
    <TryOnRechargeDialog open={rechargeOpen && !!data} onOpenChange={setRechargeOpen} />
    <Dialog open={open && !!data} onOpenChange={(next) => { if (add.isPending) return; if (next) setOpen(true); else close(); }}>
      <DialogContent dir="rtl" showCloseButton={false} className="max-h-[90dvh] min-w-0 gap-0 overflow-y-auto overflow-x-hidden rounded-3xl border border-white/15 p-0 shadow-[0_25px_60px_-15px_rgba(10,20,32,0.8),0_0_50px_rgba(60,93,128,0.12)] sm:max-w-218" overlayClassName="backdrop-blur-[13.1px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-c2-navy-610/10 to-transparent" />
        <DialogClose disabled={add.isPending} className="absolute end-6 top-5 z-10 grid size-8 place-items-center rounded-full hover:bg-c2-navy-610-a5" aria-label="إغلاق"><TryOnIcon name="close" /></DialogClose>
        <div className="relative grid min-w-0 sm:min-h-[579px] sm:grid-cols-[minmax(0,493fr)_minmax(0,377fr)]">
          <div className="flex min-w-0 flex-col items-center justify-center gap-2 px-6 pb-8 pt-14 text-center sm:px-8 sm:py-14">
            <div className="flex w-full max-w-[430px] flex-col items-center gap-4">
              {isFirstVisit ? <>
                <div className="flex flex-col items-center gap-1">
                  <DialogTitle className="max-w-[286px] text-2xl font-medium leading-normal text-c2-navy-920">لديك <bdi className="font-digits font-bold text-c2-navy-600">{data?.free_coins_left ?? data?.coins_balance} رصيد</bdi> مجاني الآن كهدية ترحيبية بانضمامك <span className="inline-block align-middle"><TryOnIcon name="gift" /></span></DialogTitle>
                  <DialogDescription className="max-w-95 px-6 pt-1.75 text-sm font-medium leading-[21.94px] text-c2-slate-560">{dailyCoins > 0 ? <><span className="text-c2-navy-700">{dailyCoins === 2 ? "رصيدان مجانيان جديدان" : <><bdi className="font-digits">{dailyCoins}</bdi> رصيد مجاني جديد</>}</span> بانتظارك غدًا، أو احصل على رصيد إضافي الآن</> : "استمتع بتجربة الملابس على صورتك قبل الشراء."}</DialogDescription>
                </div>
                <p className="pt-1.75 text-base font-medium leading-[21.94px] text-c2-navy-930">جرّبه عليك الآن، أو أضفه إلى غرفة التجربة لتجرّبه مع منتجات أخرى.</p>
              </> : <>
                <DialogTitle className="max-w-[286px] text-2xl font-medium leading-normal text-c2-navy-920">جرّبه عليك الآن، أو أضفه إلى غرفة التجربة لتجرّبه مع منتجات أخرى.</DialogTitle>
                <DialogDescription className="sr-only">اختر تجربة المنتج الآن أو إضافته إلى غرفة التجربة.</DialogDescription>
              </>}
              {list.isError && <div className="text-sm text-c2-danger" role="alert">تعذر تحميل قائمة التجربة. <Button variant="ghost" onClick={() => void list.refetch()}>إعادة المحاولة</Button></div>}
              <div className="flex w-full max-w-[414px] flex-col gap-3 pt-2">
                <Button className="h-13 w-full rounded-lg bg-c2-navy-700 text-base font-bold text-white shadow-[0_4px_6px_-4px_rgba(212,168,67,0.25)] hover:bg-c2-navy-900" disabled={!list.data || list.isFetching || add.isPending} onClick={() => void select(true)}>{add.isPending && <Loader2 className="size-4 animate-spin" />}جرّبه عليك الآن</Button>
                <Button variant="outline" className="h-13 w-full rounded-lg border-c2-navy-700 bg-white text-base font-bold text-c2-navy-700 shadow-[0_4px_6px_-4px_rgba(212,168,67,0.25)]" disabled={!list.data || list.isFetching || add.isPending} onClick={() => void select(false)}>أضف إلى غرفة التجربة</Button>
              </div>
            </div>
            {isCoinsEnabled() && <p className="px-6 pt-1.75 text-xs font-medium leading-[21.94px] text-c2-slate-560">احتجت محاولات أكثر؟ يمكنك شراء باقات إضافية في أي وقت!</p>}
          </div>
          <div className="order-first flex min-h-48 items-center justify-center bg-c2-navy-610-a5 py-6 sm:order-last">
            <div className="relative h-46 w-50 overflow-hidden sm:h-[281px] sm:w-[307px]"><Image src="/virtual-try-on/261d3.png" alt="" width={580} height={317} className="absolute max-w-none" style={{ width: "188.91%", height: "112.89%", left: "-46.89%", top: "-5.78%" }} aria-hidden="true" /></div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
