"use client";

import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Loader2, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import { useSavePackage } from "../hooks";
import type { AdminCoinPackage, PackagePayload } from "../types";
import { PACKAGE_SWITCH_CLASS } from "./switchStyles";

type Field = keyof PackagePayload;
type Errors = Partial<Record<Field, string>>;

function serverFieldErrors(error: unknown): Errors {
  if (!isAxiosError(error) || error.response?.status !== 422) return {};
  const errors = (error.response.data as { errors?: Record<string, string[]> | [] })?.errors;
  if (!errors || Array.isArray(errors)) return {};
  return Object.fromEntries(Object.entries(errors).map(([key, messages]) => [key, messages[0]])) as Errors;
}

interface PackageFormDialogProps {
  open: boolean;
  /** The package being edited; null opens the dialog in "add" mode. */
  editing: AdminCoinPackage | null;
  onOpenChange: (open: boolean) => void;
}

export function PackageFormDialog({ open, editing, onOpenChange }: PackageFormDialogProps) {
  const save = useSavePackage();
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!save.isPending) onOpenChange(next); }}>
      <DialogContent dir="rtl" showCloseButton={false} className="max-h-[90dvh] gap-0 overflow-y-auto rounded-2xl border-0 p-0 drop-shadow-[0_15px_12.5px_rgba(0,0,0,0.1)] sm:max-w-[508px]">
        {/* Keyed so each open starts from the package's current values. */}
        {open && <PackageForm key={editing?.id ?? "new"} editing={editing} save={save} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function PackageForm({ editing, save, onDone }: { editing: AdminCoinPackage | null; save: ReturnType<typeof useSavePackage>; onDone: () => void }) {
  const [name, setName] = useState(editing?.name ?? "");
  const [coins, setCoins] = useState(editing ? String(editing.coins_count) : "");
  const [price, setPrice] = useState(editing ? String(Number(editing.price)) : "");
  const [featured, setFeatured] = useState(editing?.is_featured ?? false);
  const [label, setLabel] = useState(editing?.featured_label ?? "");
  const [errors, setErrors] = useState<Errors>({});

  function validate(): Errors {
    const next: Errors = {};
    if (!name.trim()) next.name = "اسم الباقة مطلوب";
    else if (name.trim().length > 255) next.name = "يجب ألا يتجاوز اسم الباقة 255 حرفًا";
    if (!/^\d+$/.test(coins) || Number(coins) < 1) next.coins_count = "أدخل عدد رصيد صحيحًا لا يقل عن 1";
    if (price.trim() === "" || !Number.isFinite(Number(price)) || Number(price) < 0) next.price = "أدخل سعرًا صحيحًا يساوي صفرًا أو أكثر";
    return next;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      await save.mutateAsync({ id: editing?.id, payload: { name: name.trim(), coins_count: Number(coins), price: Number(price), is_featured: featured, featured_label: label.trim() || null, is_active: editing?.is_active ?? true } });
      onDone();
    } catch (error) {
      setErrors(serverFieldErrors(error));
    }
  }

  const field = (id: Field) => ({ "aria-invalid": !!errors[id], "aria-describedby": errors[id] ? `${id}-error` : undefined });
  const errorText = (id: Field) => errors[id] && <p id={`${id}-error`} role="alert" className="text-xs text-c2-danger">{errors[id]}</p>;

  const inputClass = "h-10 rounded-xl border-[0.8px] border-c2-gray-200 bg-c2-gray-50 px-3.5 text-sm text-c2-navy-930 shadow-none placeholder:text-c2-slate-560 focus-visible:ring-1 focus-visible:ring-c2-navy-300";
  const labelClass = "text-sm font-medium leading-5 text-c2-gray-700";

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader className="flex-row items-center justify-between border-b-[0.8px] border-c2-gray-100 px-6 pb-4 pt-5 text-start">
        <DialogTitle className="text-lg font-bold leading-7 text-c2-navy-700">{editing ? "تعديل الباقة" : "إضافة باقة جديدة"}</DialogTitle>
        <DialogDescription className="sr-only">أدخل اسم الباقة وعدد الرصيد والسعر.</DialogDescription>
        <DialogClose disabled={save.isPending} className="grid size-8 place-items-center rounded-full text-c2-gray-600 hover:bg-c2-gray-100" aria-label="إغلاق"><X className="size-5" /></DialogClose>
      </DialogHeader>

      <fieldset disabled={save.isPending} className="space-y-5 px-6 py-5">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name" className={labelClass}>اسم الباقة</Label>
            <Input id="name" value={name} maxLength={255} onChange={(event) => setName(event.target.value)} placeholder="مثال: الأساسية" className={inputClass} {...field("name")} />
            {errorText("name")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="coins_count" className={labelClass}>عدد الرصيد</Label>
            <Input id="coins_count" type="number" inputMode="numeric" min={1} step={1} value={coins} onChange={(event) => setCoins(event.target.value)} placeholder="مثال: 50" className={`${inputClass} font-digits`} {...field("coins_count")} />
            {errorText("coins_count")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="price" className={labelClass}>السعر</Label>
            <div className="relative">
              <Input id="price" type="number" inputMode="decimal" min={0} step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="20" className={`${inputClass} ps-8 font-digits`} {...field("price")} />
              <span aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-c2-slate-560">$</span>
            </div>
            {errorText("price")}
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-c2-navy-700/20 bg-c2-navy-610/10 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor="is_featured" className="text-sm font-medium leading-5 text-c2-gray-800">باقة مميزة؟</Label>
              <p className="text-xs leading-4 text-c2-slate-560">ستظهر بادچ مميز فوق هذه الباقة</p>
            </div>
            <Switch id="is_featured" checked={featured} onCheckedChange={setFeatured} className={PACKAGE_SWITCH_CLASS} />
          </div>
          {featured && <div className="space-y-1.5">
            <Input id="featured_label" aria-label="نص الشارة" value={label} maxLength={30} onChange={(event) => setLabel(event.target.value)} placeholder="مثال: الأكثر طلبًا" className="h-10 rounded-xl border-[0.8px] border-c2-navy-700/30 bg-white px-3.5 text-xs text-c2-navy-930 shadow-none placeholder:text-c2-slate-560 focus-visible:ring-1 focus-visible:ring-c2-navy-300 md:text-xs" {...field("featured_label")} />
            {errorText("featured_label")}
          </div>}
        </div>
      </fieldset>

      <div className="flex gap-3 rounded-b-2xl border-t-[0.8px] border-c2-gray-100 bg-c2-gray-50/50 px-6 py-4">
        <Button type="submit" disabled={save.isPending} className="h-10 flex-1 rounded-lg bg-c2-navy-700 text-sm font-bold text-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] hover:bg-c2-navy-900">
          {save.isPending && <Loader2 className="size-4 animate-spin" />}
          {editing ? "حفظ" : "نشر"}
        </Button>
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone} className="h-10 flex-1 rounded-lg border-[0.8px] border-c2-gray-200 bg-white text-sm font-bold text-c2-gray-600">إلغاء</Button>
      </div>
    </form>
  );
}
