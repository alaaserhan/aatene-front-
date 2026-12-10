"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Pagination } from "@/src/components/ui/Pagination";
import { useLanguage } from "@/src/hooks/use-language";
import { getPackageName } from "@/src/features/(dashboard)/coins/api";
import { formatPrice } from "@/src/lib/format-price";
import { useMyPurchases, useMySubscription } from "@/src/features/(dashboard)/coins/hooks";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { TryOnRechargeDialog } from "@/src/features/(web)/virtual-try-on/components/TryOnRechargeDialog";

const PER_PAGE = 10;

/** "2026-01-12 09:20:00" → a long date in the page locale, e.g. "12 January 2026". */
function formatPurchaseDate(value: string, locale: string) {
  const date = new Date(value.replace(" ", "T"));
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-2 rounded-xl border border-c2-gray-200 bg-white p-4">
      <p className="text-sm font-medium text-c2-neutral-550">{label}</p>
      <p className="text-xl font-bold text-c2-navy-700"><bdi className="font-digits">{value.toLocaleString("en-US")}</bdi> رصيد</p>
    </div>
  );
}

export function SubscriptionTab() {
  const locale = useLanguage();
  const [page, setPage] = useState(1);
  const [packagesOpen, setPackagesOpen] = useState(false);
  const subscription = useMySubscription();
  const purchases = useMyPurchases(page, PER_PAGE);
  const data = subscription.data;
  const rows = purchases.data?.items ?? [];
  const totalPages = purchases.data?.pagination.total_pages ?? 0;

  return (
    <div className="space-y-[22px] rounded-[10px] border border-c2-neutral-210 bg-white p-4 md:p-8">
      <div className="space-y-[15px] text-center md:text-right">
        <h1 className="text-3xl font-medium text-c2-neutral-760 md:text-4xl">الاشتراك</h1>
        <p className="text-base font-medium text-c2-neutral-430">استعرض رصيد التلبيس وتفاصيل الباقات التي اشتريتها.</p>
      </div>
      <div className="border-b border-c2-neutral-210" />

      {subscription.isLoading ? (
        <div className="grid min-h-60 place-items-center" role="status"><Loader2 className="size-8 animate-spin text-c2-navy-700" /><span className="sr-only">جارٍ تحميل الاشتراك</span></div>
      ) : subscription.isError || !data ? (
        <div role="alert" className="space-y-3 py-10 text-center"><p>{getTryOnError(subscription.error, "تعذر تحميل بيانات الاشتراك.")}</p><Button variant="outline" onClick={() => void subscription.refetch()}>إعادة المحاولة</Button></div>
      ) : <>
        <p className="flex items-center gap-3 rounded-xl border border-c2-navy-700/20 bg-c2-blue-100 px-4 py-3.5 text-base font-medium text-c2-navy-700">
          <Image src="/icons/try-on-admin/info-alert.svg" alt="" width={24} height={24} unoptimized aria-hidden="true" />
          {data.coins_left > 0
            ? <span>رصيدك متاح، تم استهلاك <bdi className="font-digits">{data.coins_used}</bdi> من إجمالي <bdi className="font-digits">{data.coins_total}</bdi> رصيد</span>
            : <span>انتهى رصيدك. يمكنك شراء باقة جديدة أو انتظار الرصيد المجاني غدًا.</span>}
        </p>

        <section aria-labelledby="balance-details" className="space-y-5 rounded-[10px] border border-c2-neutral-210 bg-white p-4 md:p-6">
          <div className="space-y-1.5">
            <h2 id="balance-details" className="text-2xl font-bold text-c2-neutral-950">تفاصيل الرصيد</h2>
            <p className="text-sm text-c2-neutral-550">تابع إجمالي الرصيد والرصيد المستهلك والمتبقي</p>
          </div>
          <div className="space-y-4 rounded-xl border border-c2-gray-200 bg-c2-slate-30 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-bold text-c2-neutral-950">رصيد التلبيس</p>
              <p className="text-sm font-medium text-c2-neutral-550">{data.current_package ? `ملخص الاشتراك · ${getPackageName(data.current_package)}` : "ملخص الاشتراك"}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="إجمالي الرصيد" value={data.coins_total} />
              <Stat label="إجمالي الرصيد المستهلك" value={data.coins_used} />
              <Stat label="إجمالي الرصيد المتبقي" value={data.coins_left} />
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-c2-gray-200 bg-c2-slate-30 p-5 drop-shadow-[0_4px_6px_rgba(0,0,0,0.05)]">
            <h2 id="purchase-history" className="text-lg font-bold text-c2-neutral-550">سجل شراء الباقات</h2>
            {purchases.isLoading ? (
              <div className="grid min-h-32 place-items-center" role="status"><Loader2 className="size-6 animate-spin text-c2-navy-700" /></div>
            ) : purchases.isError && !purchases.data ? (
              <div role="alert" className="space-y-3 py-6 text-center"><p>{getTryOnError(purchases.error, "تعذر تحميل سجل الشراء.")}</p><Button variant="outline" onClick={() => void purchases.refetch()}>إعادة المحاولة</Button></div>
            ) : rows.length === 0 ? (
              <div className="space-y-3 py-8 text-center">
                <p className="text-c2-neutral-550">لم تشترِ أي باقة بعد.</p>
                <Button type="button" className="bg-c2-navy-700 text-white hover:bg-c2-navy-900" onClick={() => setPackagesOpen(true)}>استعرض الباقات</Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table aria-labelledby="purchase-history" className="w-full min-w-120 text-center text-sm">
                  <thead>
                    <tr className="h-12 bg-c2-navy-700-a10 font-bold text-c2-navy-700">{["الباقة", "الرصيد", "تاريخ الشراء", "المبلغ"].map((header) => <th key={header} scope="col" className="border-b border-c2-gray-200 px-2 font-bold">{header}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} className="bg-white text-c2-neutral-950">
                        <td className="border-b border-c2-gray-200 px-2 py-3.5">{getPackageName(row.package)}</td>
                        <td className="whitespace-nowrap border-b border-c2-gray-200 px-2 py-3.5"><bdi className="font-digits">{row.coins_amount}</bdi> رصيد</td>
                        <td className="whitespace-nowrap border-b border-c2-gray-200 px-2 py-3.5">{formatPurchaseDate(row.purchased_at, locale)}</td>
                        <td className="border-b border-c2-gray-200 px-2 py-3.5"><bdi className="font-digits">{formatPrice(row.price)} $</bdi></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {totalPages > 1 && <div className="flex justify-center"><Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} /></div>}
          </div>
        </section>
      </>}
      <TryOnRechargeDialog open={packagesOpen} onOpenChange={setPackagesOpen} mode="browse" />
    </div>
  );
}
