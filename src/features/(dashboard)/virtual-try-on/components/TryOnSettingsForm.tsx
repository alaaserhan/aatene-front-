"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { useAdminTryOnSettings, useSaveTryOnSettings } from "../hooks";
import type { TryOnSettings } from "../types";

type Draft = { [K in keyof TryOnSettings]: TryOnSettings[K] extends number ? string : boolean };
type NumberKey = "try_on_coins_per_generation" | "try_on_daily_coins" | "try_on_welcome_coins";

function toDraft(settings: TryOnSettings): Draft {
  return {
    ...settings,
    try_on_coins_per_generation: String(settings.try_on_coins_per_generation),
    try_on_daily_coins: String(settings.try_on_daily_coins),
    try_on_welcome_coins: String(settings.try_on_welcome_coins),
  };
}

function Radio({ name, checked, onChange, label, small }: { name: string; checked: boolean; onChange: () => void; label: string; small?: boolean }) {
  return (
    <label className={`flex w-fit cursor-pointer items-center gap-3 leading-6 text-c2-neutral-1000 ${small ? "text-sm" : "text-sm"}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span aria-hidden="true" className="grid size-5 place-items-center rounded-full border border-c2-navy-700 bg-c2-navy-400-a10 peer-checked:border-0 peer-checked:bg-transparent peer-focus-visible:ring-2 peer-focus-visible:ring-c2-navy-300">
        {checked && <Image src="/icons/try-on-admin/radio-checked.svg" alt="" width={20} height={20} unoptimized />}
      </span>
      {label}
    </label>
  );
}

function YesNo({ name, value, onChange, label, description, small }: { name: string; value: boolean; onChange: (value: boolean) => void; label?: string; description?: string; small?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label ?? description} className="space-y-2">
      {label && <p className="text-base font-medium leading-6 text-c2-neutral-720">{label}</p>}
      {description && <p className="text-sm leading-[21px] text-c2-neutral-720">{description}</p>}
      <Radio name={name} checked={value} onChange={() => onChange(true)} label="نعم" small={small} />
      <Radio name={name} checked={!value} onChange={() => onChange(false)} label="لا" small={small} />
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-lg border border-c2-neutral-200 bg-white px-4 py-3">
      <legend className="sr-only">{title}</legend>
      <p className="text-base font-medium leading-6 text-c2-neutral-720">{title}</p>
      <div className="space-y-2.5 pt-2">{children}</div>
    </fieldset>
  );
}

/** The whole try-on configuration, with its own save button. */
export function TryOnSettingsForm() {
  const query = useAdminTryOnSettings();
  if (query.isLoading) return <div className="grid min-h-60 place-items-center" role="status"><Loader2 className="size-8 animate-spin text-c2-navy-700" /><span className="sr-only">جارٍ تحميل الإعدادات</span></div>;
  if (query.isError || !query.data) return <div className="space-y-4 py-8" role="alert"><p>{getTryOnError(query.error, "تعذر تحميل الإعدادات.")}</p><Button onClick={() => void query.refetch()}>إعادة المحاولة</Button></div>;
  // Keyed on the saved values so a successful save resets the draft to them.
  return <SettingsFields key={JSON.stringify(query.data)} saved={query.data} />;
}

function SettingsFields({ saved }: { saved: TryOnSettings }) {
  const save = useSaveTryOnSettings();
  const [draft, setDraft] = useState<Draft>(() => toDraft(saved));
  const [errors, setErrors] = useState<Partial<Record<NumberKey, string>>>({});
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((previous) => ({ ...previous, [key]: value }));
  const initial = toDraft(saved);
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some((key) => draft[key] !== initial[key]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numberKeys: NumberKey[] = ["try_on_coins_per_generation", "try_on_daily_coins", "try_on_welcome_coins"];
    const nextErrors: Partial<Record<NumberKey, string>> = {};
    for (const key of numberKeys) {
      if (!/^\d+$/.test(draft[key]) || !Number.isSafeInteger(Number(draft[key]))) nextErrors[key] = "أدخل عددًا صحيحًا يساوي صفرًا أو أكثر.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !dirty) return;
    // Only changed keys are sent, so this form never overwrites a value another admin just saved.
    const patch: Partial<TryOnSettings> = {};
    for (const key of Object.keys(draft) as (keyof Draft)[]) {
      if (draft[key] === initial[key]) continue;
      (patch as Record<string, unknown>)[key] = typeof draft[key] === "string" ? Number(draft[key]) : draft[key];
    }
    try {
      await save.mutateAsync(patch);
    } catch {
      // The mutation shows the server message.
    }
  }

  const numberField = (key: NumberKey, label: string, disabled = false, hint?: string) => (
    <div className="space-y-2">
      <Label htmlFor={key} className="text-sm font-medium leading-5 text-c2-neutral-720">{label}</Label>
      <Input id={key} type="number" inputMode="numeric" min={0} step={1} value={draft[key]} disabled={disabled} onChange={(event) => set(key, event.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `${key}-error` : hint ? `${key}-hint` : undefined} className="h-10 rounded-lg border-c2-neutral-200 px-3 text-right font-digits text-sm text-c2-neutral-950 shadow-none" dir="ltr" />
      {errors[key] && <p id={`${key}-error`} role="alert" className="text-sm text-c2-danger">{errors[key]}</p>}
      {hint && <p id={`${key}-hint`} className="flex items-center gap-1 text-sm leading-[21px] text-c2-navy-700"><Image src="/icons/try-on-admin/info-circle.svg" alt="" width={16} height={16} unoptimized aria-hidden="true" />{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={save.isPending} className="space-y-4">
        <div><YesNo name="is_try_on_active" label="تفعيل نظام التلبيس" value={draft.is_try_on_active} onChange={(value) => set("is_try_on_active", value)} /></div>
        {draft.is_try_on_active && <div className="space-y-3">
          <Panel title="تكلفة تجربة التلبيس الواحدة">
            <p className="text-sm leading-[21px] text-c2-neutral-720">حدّد عدد الرصيد الذي يتم خصمه من المستخدم مقابل كل تجربة تلبيس افتراضي.</p>
            {numberField("try_on_coins_per_generation", "عدد الرصيد")}
          </Panel>
          <Panel title="الرصيد اليومي">
            <YesNo name="is_try_on_daily_coins_active" small description="تفعيل الرصيد المجاني الذي يتجدد يوميًا بعد استهلاك رصيد الترحيب بالكامل" value={draft.is_try_on_daily_coins_active} onChange={(value) => set("is_try_on_daily_coins_active", value)} />
            {numberField("try_on_daily_coins", "عدد الرصيد اليومي", !draft.is_try_on_daily_coins_active, "يتجدد الرصيد يوميًا، ولا يتم ترحيل الرصيد الغير مستخدم إلى اليوم التالي")}
          </Panel>
          <Panel title="رصيد الترحيب">
            <YesNo name="is_try_on_welcome_coins_active" small description="تفعيل الرصيد المجاني الذي يحصل عليه المستخدم عند إنشاء حساب جديد" value={draft.is_try_on_welcome_coins_active} onChange={(value) => set("is_try_on_welcome_coins_active", value)} />
            {numberField("try_on_welcome_coins", "عدد رصيد", !draft.is_try_on_welcome_coins_active, "تُمنح مرة واحدة لكل مستخدم جديد، ولا تُضاف مجددًا للحسابات الحالية عند تعديل العدد")}
          </Panel>
        </div>}
      </fieldset>
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="submit" disabled={save.isPending} className="h-10 min-w-44 rounded-full border border-c2-navy-450 bg-c2-navy-700 px-8 text-sm font-bold text-white hover:bg-c2-navy-900">{save.isPending && <Loader2 className="size-4 animate-spin" />}{save.isPending ? "جارٍ الحفظ..." : "حفظ الإعدادات"}</Button>
        {dirty && <Button type="button" variant="outline" disabled={save.isPending} onClick={() => { setDraft(initial); setErrors({}); }} className="h-10 rounded-full text-sm">إلغاء التغييرات</Button>}
      </div>
    </form>
  );
}
