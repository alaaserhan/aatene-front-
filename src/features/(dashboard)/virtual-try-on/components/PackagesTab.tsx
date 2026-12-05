"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Switch } from "@/src/components/ui/switch";
import { Pagination } from "@/src/components/ui/Pagination";
import { ConfirmDeleteModal } from "@/src/components/(dashboard)/ConfirmDeleteModal";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { useAdminPackages, useDeletePackage, useSetPackageStatus } from "../hooks";
import type { AdminCoinPackage } from "../types";
import { formatCount, formatDay, formatUsd } from "../format";
import { PackageFormDialog } from "./PackageFormDialog";
import { PACKAGE_SWITCH_CLASS } from "./switchStyles";
import { ADMIN_ACTION_CHIP, ADMIN_PRIMARY_BUTTON, ADMIN_SECTION, ADMIN_SECTION_TITLE } from "./adminStyles";
import { getFeaturedLabel, getPackageName } from "@/src/features/(dashboard)/coins/api";
import { AdminTable, AdminTableCell, AdminTableRow, AdminTableStatus } from "./AdminTable";

const PER_PAGE = 10;
const HEADERS = ["اسم الباقة", "عدد الرصيد", "مميزة", "السعر", "عدد المشترين", "عدد مرات الشراء", "الحالة", "تاريخ الإنشاء", "عمليات"];

export function PackagesTab() {
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCoinPackage | null>(null);
  const [toDelete, setToDelete] = useState<AdminCoinPackage | null>(null);
  const packages = useAdminPackages({ page, per_page: PER_PAGE });
  const status = useSetPackageStatus();
  const remove = useDeletePackage();

  const rows = packages.data?.data ?? [];
  const totalPages = packages.data?.pagination?.total_pages ?? Math.ceil((packages.data?.recordsFiltered ?? 0) / PER_PAGE);

  function openForm(item: AdminCoinPackage | null) {
    setEditing(item);
    setFormOpen(true);
  }

  function confirmDelete() {
    if (!toDelete) return;
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        setToDelete(null);
        // Deleting the last row of a page would otherwise leave an empty page behind.
        if (rows.length === 1 && page > 1) setPage(page - 1);
      },
    });
  }

  return (
    <section aria-labelledby="packages-title" className={ADMIN_SECTION}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="packages-title" className={ADMIN_SECTION_TITLE}>رصيد التلبيس</h2>
        <Button type="button" onClick={() => openForm(null)} className={ADMIN_PRIMARY_BUTTON}><Image src="/icons/try-on-admin/plus.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" />إضافة باقة جديدة</Button>
      </div>

      <AdminTable headers={HEADERS} minWidth="min-w-220">
        {packages.isLoading ? <AdminTableStatus colSpan={HEADERS.length}><Loader2 className="mx-auto size-6 animate-spin text-c2-gray-400" /><span className="sr-only">جارٍ تحميل الباقات</span></AdminTableStatus>
          : packages.isError && !packages.data ? <AdminTableStatus colSpan={HEADERS.length}><p role="alert" className="mb-3 text-c2-danger">{getTryOnError(packages.error, "تعذر تحميل الباقات.")}</p><Button variant="outline" onClick={() => void packages.refetch()}>إعادة المحاولة</Button></AdminTableStatus>
            : rows.length === 0 ? <AdminTableStatus colSpan={HEADERS.length}><p className="text-base font-bold text-c2-navy-930">لا توجد باقات رصيد بعد</p><p className="mt-1">أضف أول باقة ليتمكن المستخدمون من شراء رصيد إضافي لتجربة التلبيس</p><Button type="button" onClick={() => openForm(null)} className={`${ADMIN_PRIMARY_BUTTON} mt-4`}>إضافة أول باقة</Button></AdminTableStatus>
              : rows.map((item) => {
                const togglingThis = status.isPending && status.variables?.id === item.id;
                const name = getPackageName(item);
                return (
                  <AdminTableRow key={item.id}>
                    <AdminTableCell>{name}</AdminTableCell>
                    <AdminTableCell><bdi className="font-digits">{formatCount(item.coins_count)}</bdi> رصيد</AdminTableCell>
                    <AdminTableCell>{getFeaturedLabel(item) ?? <span className="text-c2-gray-400">—</span>}</AdminTableCell>
                    <AdminTableCell><bdi className="font-digits" dir="ltr">{formatUsd(item.price)}</bdi></AdminTableCell>
                    <AdminTableCell className="font-digits">{formatCount(item.subscribers_count)}</AdminTableCell>
                    <AdminTableCell className="font-digits">{formatCount(item.purchases_count)}</AdminTableCell>
                    <AdminTableCell>
                      <Switch checked={item.is_active} disabled={togglingThis} onCheckedChange={(checked) => status.mutate({ id: item.id, isActive: checked })} aria-label={`تفعيل ${name}`} className={PACKAGE_SWITCH_CLASS} />
                    </AdminTableCell>
                    <AdminTableCell className="whitespace-nowrap font-digits">{formatDay(item.created_at)}</AdminTableCell>
                    <AdminTableCell>
                      <div className="flex items-center justify-center gap-2">
                        <button type="button" onClick={() => openForm(item)} aria-label={`تعديل ${name}`} className={`${ADMIN_ACTION_CHIP} bg-c2-navy-400-a10`}><Image src="/icons/try-on-admin/pencil.svg" alt="" width={18} height={18} unoptimized /></button>
                        <button type="button" onClick={() => setToDelete(item)} aria-label={`حذف ${name}`} className={`${ADMIN_ACTION_CHIP} bg-c2-red-450-a10`}><Image src="/icons/try-on-admin/delete.svg" alt="" width={18} height={18} unoptimized /></button>
                      </div>
                    </AdminTableCell>
                  </AdminTableRow>
                );
              })}
      </AdminTable>

      {totalPages > 1 && <div className="flex justify-center"><Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} /></div>}

      <PackageFormDialog open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <ConfirmDeleteModal
        isOpen={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="هل أنت متأكد من حذف هذه الباقة؟"
        description="سيتم حذف هذه الباقة نهائيًا، ولن تظهر بعد الآن للمستخدمين الراغبين في شراء رصيد إضافي. لا يمكن التراجع عن هذا الإجراء."
        confirmPosition="start"
        isLoading={remove.isPending}
        autoCloseOnConfirm={false}
      />
    </section>
  );
}
