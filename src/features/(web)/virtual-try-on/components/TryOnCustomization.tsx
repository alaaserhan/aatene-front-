"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/src/components/ui/accordion";
import { cn } from "@/src/lib/utils";
import type { TryOnAspectRatio } from "../types";
import { TryOnIcon } from "./TryOnIcon";

export const TRY_ON_DESCRIPTION_LIMIT = 500;

// Shape sizes come straight from the Figma ratio cards.
const RATIOS: { value: TryOnAspectRatio; label: string; shape: string }[] = [
  { value: "1:1", label: "مربع", shape: "size-[17px]" },
  { value: "3:4", label: "عمودي", shape: "h-[18px] w-[21px]" },
  { value: "9:16", label: "عمودي طويل", shape: "h-[23px] w-[15px]" },
];

interface TryOnCustomizationProps {
  description: string;
  onDescriptionChange: (value: string) => void;
  aspectRatio: TryOnAspectRatio;
  onAspectRatioChange: (value: TryOnAspectRatio) => void;
  disabled?: boolean;
}

export function TryOnCustomization({ description, onDescriptionChange, aspectRatio, onAspectRatioChange, disabled }: TryOnCustomizationProps) {
  return (
    <Accordion type="single" collapsible className="rounded-xl border border-c2-navy-80 p-4">
      <AccordionItem value="customize" className="border-0">
        <AccordionTrigger className="py-0 text-start hover:no-underline [&>svg]:hidden">
          <span className="flex w-full items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-c2-navy-40"><TryOnIcon name="settings" /></span>
            <span className="min-w-0 flex-1 space-y-1"><span className="block text-base font-bold leading-normal text-c2-navy-925">تخصيص صورة التجربة</span><span className="block text-sm font-normal leading-[1.55] text-c2-slate-550">أضف وصفًا أو اختر مقاس الصورة</span></span>
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center self-center rounded-full bg-c2-navy-40 transition-transform duration-200 group-data-[state=closed]:rotate-180"><TryOnIcon name="chevron" /></span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pb-0 pt-2.5">
          <fieldset disabled={disabled} className="space-y-3 rounded-xl border border-c2-slate-200 bg-c2-slate-25 px-4 py-3">
            <div className="space-y-2 px-3">
              <label htmlFor="try-on-description" className="block px-1.25 text-sm font-medium text-c2-navy-925">وصف إضافي للصورة <span className="text-c2-slate-400">(اختياري)</span></label>
              <textarea
                id="try-on-description"
                value={description}
                maxLength={TRY_ON_DESCRIPTION_LIMIT}
                onChange={(event) => onDescriptionChange(event.target.value)}
                placeholder="اكتب وصفًا يساعد في تحديد شكل النتيجة..."
                className="block h-23.5 w-full resize-none rounded-xl border border-c2-slate-200 bg-white p-4 text-xs leading-[1.55] text-c2-navy-925 outline-none placeholder:text-c2-slate-400 focus:border-c2-navy-300"
              />
              <p className="text-end text-xs text-c2-slate-400"><bdi className="font-digits" dir="ltr">{description.length}/{TRY_ON_DESCRIPTION_LIMIT}</bdi></p>
            </div>
            <div role="radiogroup" aria-labelledby="try-on-ratio-label" className="space-y-3">
              <p id="try-on-ratio-label" className="text-sm font-medium text-c2-navy-925">مقاس الصورة</p>
              <div className="grid grid-cols-3 gap-3">
                {RATIOS.map((ratio) => {
                  const checked = aspectRatio === ratio.value;
                  return (
                    <label key={ratio.value} className={cn("flex h-16.25 cursor-pointer flex-col items-center justify-between rounded-xl border p-3 text-center text-xs transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-c2-navy-300", checked ? "border-c2-navy-700 bg-c2-navy-40 font-bold text-c2-navy-700" : "border-c2-slate-200 bg-white text-c2-slate-550 hover:bg-c2-slate-25")}>
                      <input type="radio" name="try-on-aspect-ratio" value={ratio.value} checked={checked} onChange={() => onAspectRatioChange(ratio.value)} className="sr-only" />
                      <span aria-hidden="true" className={cn("rounded-[2px] border", checked ? "border-c2-navy-700 bg-white" : "border-c2-slate-200 bg-c2-slate-25", ratio.shape)} />
                      <span className="whitespace-nowrap"><bdi className="font-digits" dir="ltr">{ratio.value}</bdi> {ratio.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </fieldset>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
