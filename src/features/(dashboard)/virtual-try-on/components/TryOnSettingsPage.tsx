"use client";

import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/src/hooks/use-language";
import { TryOnSettingsForm } from "./TryOnSettingsForm";

export function TryOnSettingsPage() {
  const locale = useLanguage();
  return (
    <div dir="rtl" data-full-bleed className="min-h-full bg-c2-neutral-50">
      <div className="flex h-14 items-center bg-white px-6 shadow-[0_16px_32px_-12px_rgba(88,92,95,0.1)]">
        <Link href={`/${locale}/admin/virtual-try-on`} className="inline-flex items-center gap-2 text-sm font-medium leading-6 text-c2-navy-700 hover:underline"><Image src="/icons/try-on-admin/back-arrow.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" />العودة لإدارة النظام</Link>
      </div>
      <div className="px-4 py-5 sm:px-6 lg:px-12">
        <section className="mx-auto max-w-7xl space-y-4 rounded-xl border border-c2-neutral-210 bg-white p-4 md:p-6">
          <header className="space-y-1.5 border-b border-c2-neutral-210 pb-3">
            <h1 className="text-xl font-medium text-c2-neutral-760">نظام التلبيس الافتراضي</h1>
            <p className="text-sm text-c2-neutral-430">عند الإيقاف، لن يتمكن المستخدمون من تجربة المنتجات على أنفسهم.</p>
          </header>
          <TryOnSettingsForm />
        </section>
      </div>
    </div>
  );
}
