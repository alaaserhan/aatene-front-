"use client";

import { useEffect } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { useMyPurchases } from "@/src/features/(dashboard)/coins/hooks";
import { tryOnKeys } from "../hooks";

/** The query string Paymob sends the buyer back with. */
export interface PaymentReturn {
  uuid: string;
  status: string;
}

/**
 * Shown when the buyer lands back in the room after the hosted checkout. The
 * `status` in the URL is only a hint: the purchase counts once it shows up in
 * the paid purchases list.
 */
export function PaymentResultDialog({ payment, onClose }: { payment: PaymentReturn | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const purchases = useMyPurchases(1, 10, !!payment);
  const purchase = payment ? purchases.data?.items.find((item) => item.uuid === payment.uuid) : undefined;
  const failed = !purchase && (payment?.status === "failed" || payment?.status === "cancelled");
  const checking = !purchase && !failed && (purchases.isLoading || purchases.isFetching);

  useEffect(() => {
    if (!payment) return;
    void queryClient.invalidateQueries({ queryKey: ["my-coins"] });
    void queryClient.invalidateQueries({ queryKey: tryOnKeys.info });
  }, [payment, queryClient]);

  return (
    <Dialog open={!!payment} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent dir="rtl" showCloseButton={false} className="rounded-3xl p-8 text-center sm:max-w-md">
        {checking ? <>
          <Loader2 aria-hidden="true" className="mx-auto size-14 animate-spin text-c2-navy-700" />
          <DialogTitle className="text-xl font-bold text-c2-navy-900">جارٍ تأكيد عملية الدفع</DialogTitle>
          <DialogDescription className="text-sm text-c2-slate-550">لحظات ونحدّث رصيدك.</DialogDescription>
        </> : purchase ? <>
          <CheckCircle2 aria-hidden="true" className="mx-auto size-20 text-c2-success" />
          <DialogTitle className="text-xl font-bold text-c2-navy-900">تم تجديد رصيدك بنجاح</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-c2-slate-550">تمت عملية شراء الباقة بنجاح، وتمت إضافة <bdi className="font-digits font-bold">{purchase.coins_amount}</bdi> رصيد إلى حسابك.</DialogDescription>
        </> : failed ? <>
          <XCircle aria-hidden="true" className="mx-auto size-20 text-c2-danger" />
          <DialogTitle className="text-xl font-bold text-c2-navy-900">لم تكتمل عملية الدفع</DialogTitle>
          <DialogDescription className="text-sm text-c2-slate-550">لم يُخصم أي مبلغ ولم يتغير رصيدك. يمكنك المحاولة مجددًا في أي وقت.</DialogDescription>
        </> : <>
          <Loader2 aria-hidden="true" className="mx-auto size-14 text-c2-navy-700" />
          <DialogTitle className="text-xl font-bold text-c2-navy-900">الدفع قيد المعالجة</DialogTitle>
          <DialogDescription className="text-sm text-c2-slate-550">سيُضاف الرصيد إلى حسابك فور تأكيد الدفع.</DialogDescription>
          <Button variant="outline" disabled={purchases.isFetching} onClick={() => void purchases.refetch()}>تحديث الحالة</Button>
        </>}
        {!checking && <Button onClick={onClose} className="h-12 w-full rounded-lg bg-c2-navy-700 font-bold text-white">تم</Button>}
      </DialogContent>
    </Dialog>
  );
}
