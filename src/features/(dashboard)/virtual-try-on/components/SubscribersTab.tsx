"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, UsersRound } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Pagination } from "@/src/components/ui/Pagination";
import { useDebounce } from "@/src/hooks/use-debounce";
import { useLanguage } from "@/src/hooks/use-language";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { getSubscriberPackage } from "../api";
import { getPackageName } from "@/src/features/(dashboard)/coins/api";
import { useExportSubscribers, useSubscribers } from "../hooks";
import { formatDay, formatUsd } from "../format";
import { AdminTable, AdminTableCell, AdminTableRow, AdminTableStatus } from "./AdminTable";
import { ADMIN_ACTION_CHIP, ADMIN_OUTLINE_BUTTON, ADMIN_SEARCH_INPUT, ADMIN_SECTION, ADMIN_SECTION_TITLE } from "./adminStyles";

const PER_PAGE = 10;
const HEADERS = ["الاسم", "البريد الإلكتروني", "رقم الهاتف", "الباقة الحالية", "السعر", "تاريخ الشراء", "عمليات"];

export function SubscribersTab() {
  const locale = useLanguage();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400).trim();
  const subscribers = useSubscribers({ page, per_page: PER_PAGE, search: debouncedSearch || undefined });
  const exportFile = useExportSubscribers();
  const rows = subscribers.data?.items ?? [];
  const total = subscribers.data?.pagination.total ?? 0;
  const totalPages = subscribers.data?.pagination.total_pages ?? 0;
  const noSubscribersAtAll = !debouncedSearch && !subscribers.isLoading && !subscribers.isError && total === 0;

  return (
    <section aria-labelledby="subscribers-title" className={ADMIN_SECTION}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="subscribers-title" className={ADMIN_SECTION_TITLE}>إدارة المشترين</h2>
        <Button type="button" variant="outline" disabled={exportFile.isPending || total === 0} onClick={() => exportFile.mutate({ search: debouncedSearch || undefined })} className={ADMIN_OUTLINE_BUTTON}>
          {exportFile.isPending ? <Loader2 className="size-4 animate-spin" /> : <Image src="/icons/try-on-admin/download.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" />}
          تحميل كملف Excel
        </Button>
      </div>

      <div className="relative">
        <Image src="/icons/try-on-admin/search.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2" />
        <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="ابحث باسم المستخدم أو البريد" aria-label="ابحث باسم المستخدم أو البريد أو رقم الهاتف" className={`${ADMIN_SEARCH_INPUT} border-c2-neutral-200 placeholder:text-c2-neutral-350`} />
        {subscribers.isFetching && !subscribers.isLoading && <Loader2 aria-hidden="true" className="absolute end-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-c2-gray-400" />}
      </div>

      {noSubscribersAtAll ? (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <span aria-hidden="true" className="flex size-24 items-center justify-center rounded-full text-c2-navy-700"><UsersRound className="size-16" strokeWidth={1.2} /></span>
          <p className="text-xl font-bold text-c2-navy-930">لا يوجد مشترين حالياً</p>
          <p className="text-sm text-c2-slate-560">سيظهر هنا المشترين في باقاتك عند بدء الشراء.</p>
        </div>
      ) : (
        <AdminTable headers={HEADERS} minWidth="min-w-200">
          {subscribers.isLoading ? <AdminTableStatus colSpan={HEADERS.length}><Loader2 className="mx-auto size-6 animate-spin text-c2-gray-400" /><span className="sr-only">جارٍ تحميل المشترين</span></AdminTableStatus>
            : subscribers.isError && !subscribers.data ? <AdminTableStatus colSpan={HEADERS.length}><p role="alert" className="mb-3 text-c2-danger">{getTryOnError(subscribers.error, "تعذر تحميل المشترين.")}</p><Button variant="outline" onClick={() => void subscribers.refetch()}>إعادة المحاولة</Button></AdminTableStatus>
              : rows.length === 0 ? <AdminTableStatus colSpan={HEADERS.length}>لا توجد نتائج مطابقة لبحثك.</AdminTableStatus>
                : rows.map((row) => {
                  const current = getSubscriberPackage(row);
                  const href = `/${locale}/admin/virtual-try-on/subscribers/${row.id}`;
                  return (
                    <AdminTableRow key={row.id}>
                      <AdminTableCell><Link href={href} className="hover:underline">{row.name}</Link></AdminTableCell>
                      <AdminTableCell><bdi dir="ltr">{row.email || "—"}</bdi></AdminTableCell>
                      <AdminTableCell><bdi dir="ltr" className="font-digits">{row.phone || "—"}</bdi></AdminTableCell>
                      <AdminTableCell>{getPackageName(current)}</AdminTableCell>
                      <AdminTableCell><bdi dir="ltr" className="font-digits">{current ? formatUsd(current.price) : "—"}</bdi></AdminTableCell>
                      <AdminTableCell className="font-digits">{formatDay(current?.purchasedAt)}</AdminTableCell>
                      <AdminTableCell>
                        <Link href={href} aria-label={`عرض تفاصيل ${row.name}`} className={`${ADMIN_ACTION_CHIP} mx-auto bg-c2-cyan-50`}>
                          <Image src="/icons/try-on-admin/view.svg" alt="" width={18} height={18} unoptimized />
                        </Link>
                      </AdminTableCell>
                    </AdminTableRow>
                  );
                })}
        </AdminTable>
      )}

      {totalPages > 1 && <div className="flex justify-center pt-2"><Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} /></div>}
    </section>
  );
}
