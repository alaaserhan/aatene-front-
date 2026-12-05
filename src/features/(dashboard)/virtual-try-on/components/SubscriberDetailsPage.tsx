"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, UserRound } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Pagination } from "@/src/components/ui/Pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useLanguage } from "@/src/hooks/use-language";
import { useDebounce } from "@/src/hooks/use-debounce";
import { fixMediaUrl } from "@/src/lib/utils";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { useSubscriber, useSubscriberPurchases } from "../hooks";
import { formatCount, formatDay, formatUsd } from "../format";
import { getPackageName } from "@/src/features/(dashboard)/coins/api";
import { SubscriberTryOnsTab } from "./SubscriberTryOnsTab";
import { AdminTable, AdminTableCell, AdminTableRow, AdminTableStatus } from "./AdminTable";
import { ADMIN_SEARCH_INPUT, ADMIN_SECTION_TITLE, ADMIN_TABS_LIST, ADMIN_TABS_TRIGGER } from "./adminStyles";

function StatCard({ icon, iconBox, label, children }: { icon: string; iconBox: string; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-c2-gray-100 bg-white p-3.5 drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.1)]">
      <span aria-hidden="true" className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${iconBox}`}><Image src={`/icons/try-on-admin/${icon}.svg`} alt="" width={icon === "sparkles" ? 18 : 22} height={icon === "sparkles" ? 18 : 22} unoptimized /></span>
      <div className="min-w-0 space-y-1.5">
        <p className="font-digits text-xl font-bold leading-6 text-c2-navy-700">{children}</p>
        <p className="truncate text-sm font-medium leading-5 text-c2-gray-400">{label}</p>
      </div>
    </div>
  );
}

export function SubscriberDetailsPage({ userId }: { userId: number }) {
  const locale = useLanguage();
  const subscriber = useSubscriber(userId);
  const record = subscriber.data?.record;
  const summary = subscriber.data?.summary;

  return (
    <div dir="rtl" className="min-h-full space-y-4 bg-c2-neutral-50 py-5">
      <Link href={`/${locale}/admin/virtual-try-on`} className="inline-flex items-center gap-2 text-sm font-medium text-c2-navy-700 hover:underline"><Image src="/icons/try-on-admin/back-arrow.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" />العودة لإدارة المشترين</Link>

      {subscriber.isLoading ? (
        <div className="grid min-h-80 place-items-center" role="status"><Loader2 className="size-8 animate-spin text-c2-navy-700" /><span className="sr-only">جارٍ تحميل بيانات المستخدم</span></div>
      ) : subscriber.isError || !record || !summary ? (
        <div role="alert" className="space-y-4 rounded-2xl bg-white p-8 text-center"><p>{getTryOnError(subscriber.error, "تعذر تحميل بيانات المستخدم.")}</p><Button onClick={() => void subscriber.refetch()}>إعادة المحاولة</Button></div>
      ) : <>
        <header className="flex items-center rounded-xl border border-c2-navy-60 bg-white p-4 md:px-5">
          <h1 id="subscriber-title" className="text-xl font-bold text-c2-navy-930">تفاصيل المستخدم</h1>
        </header>
        <section aria-labelledby="subscriber-title" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,354fr)_minmax(0,290fr)_minmax(0,320fr)_minmax(0,270fr)]">
          <div className="flex items-center gap-3 rounded-xl border border-c2-navy-60 bg-white p-3.5">
            <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-c2-slate-300 text-white">
              {record.avatar_url ? <Image src={fixMediaUrl(record.avatar_url)} alt={record.name} fill sizes="56px" className="object-cover" unoptimized /> : <UserRound aria-hidden="true" className="size-7" />}
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-c2-navy-930">
                {record.name}
                {record.is_active !== undefined && <span className={record.is_active ? "rounded-full bg-c2-green-550-a10 px-3 py-px text-xs font-medium text-c2-emerald-600" : "rounded-full bg-c2-red-450-a10 px-3 py-px text-xs font-medium text-c2-danger"}>{record.is_active ? "نشط" : "غير نشط"}</span>}
              </p>
              <div className="space-y-1.25 text-xs font-medium text-c2-navy-930">
                {record.email && <p className="truncate"><bdi dir="ltr">{record.email}</bdi></p>}
                {record.phone && <p><bdi dir="ltr" className="font-digits">{record.phone}</bdi></p>}
              </div>
            </div>
          </div>
          <StatCard icon="sparkles" iconBox="bg-c2-navy-700-a10" label="إجمالي تجارب التلبيس">{formatCount(summary.try_ons_count)}</StatCard>
          <StatCard icon="coins" iconBox="bg-c2-navy-700-a10" label="إجمالي الرصيد المستخدم"><bdi dir="ltr">{formatCount(summary.coins_used)} / {formatCount(summary.coins_total)}</bdi></StatCard>
          <StatCard icon="dollar-circle-green" iconBox="bg-c2-green-450-a10" label="إجمالي المشتريات"><bdi dir="ltr">{formatUsd(summary.total_spent)}</bdi></StatCard>
        </section>

        <Tabs defaultValue="try-ons" className="gap-4">
          <TabsList className={ADMIN_TABS_LIST}>
            <TabsTrigger value="try-ons" className={ADMIN_TABS_TRIGGER}>سجل استخدام التلبيس</TabsTrigger>
            <TabsTrigger value="purchases" className={ADMIN_TABS_TRIGGER}>سجل باقات الشراء</TabsTrigger>
          </TabsList>
          <TabsContent value="try-ons" className="rounded-xl bg-white p-4 md:p-5"><SubscriberTryOnsTab userId={userId} /></TabsContent>
          <TabsContent value="purchases" className="rounded-xl bg-white p-4 md:p-5"><SubscriberPurchasesTab userId={userId} /></TabsContent>
        </Tabs>
      </>}
    </div>
  );
}

const PURCHASES_PER_PAGE = 10;
const PURCHASE_HEADERS = ["اسم الباقة", "السعر", "الرصيد", "تاريخ الشراء"];

function SubscriberPurchasesTab({ userId }: { userId: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400).trim();
  const purchases = useSubscriberPurchases(userId, { page, per_page: PURCHASES_PER_PAGE, search: debounced || undefined });
  const rows = purchases.data?.items ?? [];
  const totalPages = purchases.data?.pagination.total_pages ?? 0;

  return (
    <div className="space-y-4">
      <h3 className={ADMIN_SECTION_TITLE}>سجل شراء الباقات</h3>
      <div className="relative">
        <Image src="/icons/try-on-admin/search-detail.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2" />
        <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="ابحث باسم الباقة" aria-label="ابحث باسم الباقة" className={`${ADMIN_SEARCH_INPUT} border-c2-navy-60 placeholder:text-c2-slate-600`} />
      </div>
      <AdminTable headers={PURCHASE_HEADERS} variant="detail" minWidth="min-w-140">
        {purchases.isLoading ? <AdminTableStatus colSpan={PURCHASE_HEADERS.length}><Loader2 className="mx-auto size-6 animate-spin text-c2-gray-400" /><span className="sr-only">جارٍ تحميل المشتريات</span></AdminTableStatus>
          : purchases.isError && !purchases.data ? <AdminTableStatus colSpan={PURCHASE_HEADERS.length}><p role="alert" className="mb-3 text-c2-danger">{getTryOnError(purchases.error, "تعذر تحميل سجل الشراء.")}</p><Button variant="outline" onClick={() => void purchases.refetch()}>إعادة المحاولة</Button></AdminTableStatus>
            : rows.length === 0 ? <AdminTableStatus colSpan={PURCHASE_HEADERS.length}>{debounced ? "لا توجد باقات تطابق بحثك." : "لم يشترِ هذا المستخدم أي باقة بعد."}</AdminTableStatus>
              : rows.map((row) => (
                <AdminTableRow key={row.id}>
                  <AdminTableCell>{getPackageName(row.package)}{row.store && <span className="mt-1 block text-xs text-c2-slate-560">للمتجر: {row.store.name}</span>}</AdminTableCell>
                  <AdminTableCell><bdi className="font-digits" dir="ltr">{formatUsd(row.price)}</bdi></AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap"><bdi className="font-digits">{formatCount(row.coins_amount)}</bdi> رصيد</AdminTableCell>
                  <AdminTableCell className="whitespace-nowrap font-digits">{formatDay(row.purchased_at)}</AdminTableCell>
                </AdminTableRow>
              ))}
      </AdminTable>
      {totalPages > 1 && <div className="flex justify-center"><Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} /></div>}
    </div>
  );
}
