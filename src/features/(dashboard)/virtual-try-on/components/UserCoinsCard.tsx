"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Loader2, SquarePen, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { isCoinsEnabled } from "@/src/config/features";
import { useChangeUserCoins, useUserCoinsBalance } from "../hooks";
import { formatCount } from "../format";
import type { UserCoinsAction } from "../types";

const MAX_AMOUNT = 1_000_000;

/** "add" tops the balance up; "edit" sets it to a new value. */
type Mode = "add" | "edit";

/** The user's try-on balance on the admin users page. */
export function UserCoinsCard({ userId }: { userId: number }) {
  return isCoinsEnabled() ? <CoinsCard key={userId} userId={userId} /> : null;
}

function CoinsCard({ userId }: { userId: number }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const balance = useUserCoinsBalance(userId);
  const change = useChangeUserCoins(userId);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-c2-navy-700/20 bg-c2-navy-700-a10 p-3">
      <div className="flex items-center gap-1">
        <p className="text-sm font-bold text-c2-navy-700">عدد رصيد التلبيس :</p>
        <button type="button" onClick={() => setMode("edit")} disabled={balance.data === undefined} aria-label="تعديل الرصيد" className="flex h-8 cursor-pointer items-center gap-2 rounded-full border border-c2-navy-700 px-3 text-sm font-bold text-c2-navy-700 hover:bg-white/60 disabled:cursor-default disabled:opacity-60">
          <SquarePen aria-hidden="true" className="size-4" />
          {balance.isLoading ? <Loader2 className="size-4 animate-spin" /> : <span><bdi className="font-digits">{balance.data === undefined ? "—" : formatCount(balance.data)}</bdi> رصيد</span>}
        </button>
      </div>
      <Button type="button" onClick={() => setMode("add")} className="h-9 gap-2 rounded-lg bg-c2-navy-700 px-3 text-sm font-bold text-white hover:bg-c2-navy-900">
        <Image src="/icons/try-on-admin/plus.svg" alt="" width={16} height={16} unoptimized aria-hidden="true" />
        إضافة رصيد جديد
      </Button>
      {balance.isError && <p role="alert" className="w-full text-xs text-c2-danger">تعذر تحميل رصيد المستخدم الحالي.</p>}

      <Dialog open={mode !== null} onOpenChange={(open) => { if (!open && !change.isPending) setMode(null); }}>
        <DialogContent dir="rtl" showCloseButton={false} className="gap-0 overflow-hidden rounded-2xl border-0 p-0 drop-shadow-[0_15px_12.5px_rgba(0,0,0,0.1)] sm:max-w-[508px]">
          {mode && <CoinsForm mode={mode} balance={balance.data} change={change} onDone={() => setMode(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CoinsForm({ mode, balance, change, onDone }: { mode: Mode; balance: number | undefined; change: ReturnType<typeof useChangeUserCoins>; onDone: () => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const adding = mode === "add";
  const number = /^\d+$/.test(value) ? Number(value) : null;
  const difference = adding || number === null ? 0 : number - (balance ?? 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The dialog is portalled out of the user form, but React still bubbles the submit to it.
    event.stopPropagation();
    let action: UserCoinsAction = "add";
    let amount: number;
    if (adding) {
      if (number === null || number < 1 || number > MAX_AMOUNT) return setError("أدخل عددًا صحيحًا من 1 إلى 1,000,000.");
      amount = number;
    } else {
      if (number === null) return setError("أدخل عددًا صحيحًا يساوي صفرًا أو أكثر.");
      if (difference === 0) return setError("أدخل رصيدًا مختلفًا عن الرصيد الحالي.");
      if (Math.abs(difference) > MAX_AMOUNT) return setError("لا يمكن تغيير أكثر من 1,000,000 رصيد في المرة الواحدة.");
      action = difference > 0 ? "add" : "deduct";
      amount = Math.abs(difference);
    }
    setError("");
    try {
      await change.mutateAsync({ action, amount });
      onDone();
    } catch {
      // The mutation shows the server message; the dialog stays open for a retry.
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader className="flex-row items-center justify-between border-b-[0.8px] border-c2-gray-100 px-6 pb-4 pt-5 text-start">
        <DialogTitle className="text-lg font-bold leading-7 text-c2-navy-700">{adding ? "إضافة رصيد يدويًا" : "تعديل الرصيد"}</DialogTitle>
        <DialogDescription className="sr-only">{adding ? "أدخل عدد الرصيد المراد إضافته." : "أدخل الرصيد الجديد للمستخدم."}</DialogDescription>
        <DialogClose disabled={change.isPending} className="grid size-8 cursor-pointer place-items-center rounded-full text-c2-gray-600 hover:bg-c2-gray-100" aria-label="إغلاق"><X className="size-5" /></DialogClose>
      </DialogHeader>
      <div className="space-y-2 px-6 pb-9 pt-5">
        <Label htmlFor="coins-amount" className="text-sm font-medium leading-5 text-c2-gray-700">عدد الرصيد</Label>
        <Input id="coins-amount" type="number" inputMode="numeric" min={adding ? 1 : 0} step={1} value={value} disabled={change.isPending} onChange={(event) => { setValue(event.target.value); setError(""); }} placeholder="مثال: 15" aria-invalid={!!error} aria-describedby={error ? "coins-amount-error" : undefined} className="h-10 rounded-xl border-[0.8px] border-c2-gray-200 bg-c2-gray-50 px-3.5 font-digits text-sm text-c2-navy-930 shadow-none placeholder:text-c2-slate-560 focus-visible:ring-1 focus-visible:ring-c2-navy-300" />
        {error && <p id="coins-amount-error" role="alert" className="text-xs text-c2-danger">{error}</p>}
        {!adding && !error && difference !== 0 && <p className="text-xs text-c2-slate-560">{difference > 0 ? "سيتم إضافة" : "سيتم خصم"} <bdi className="font-digits">{formatCount(Math.abs(difference))}</bdi> رصيد (الرصيد الحالي <bdi className="font-digits">{formatCount(balance)}</bdi>).</p>}
      </div>
      <div className="flex gap-3 border-t-[0.8px] border-c2-gray-100 bg-c2-gray-50/50 px-6 py-4">
        <Button type="submit" disabled={change.isPending} className="h-10 flex-1 rounded-lg bg-c2-navy-700 text-sm font-bold text-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] hover:bg-c2-navy-900">
          {change.isPending && <Loader2 className="size-4 animate-spin" />}
          {adding ? "إضافة الرصيد" : "حفظ التعديلات"}
        </Button>
        <Button type="button" variant="outline" disabled={change.isPending} onClick={onDone} className="h-10 flex-1 rounded-lg border-[0.8px] border-c2-gray-200 bg-white text-sm font-bold text-c2-gray-600">إلغاء</Button>
      </div>
    </form>
  );
}
