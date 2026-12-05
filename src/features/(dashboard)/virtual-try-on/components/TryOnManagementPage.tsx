"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useLanguage } from "@/src/hooks/use-language";
import { isCoinsEnabled } from "@/src/config/features";
import type { StatsPeriod } from "../types";
import { ADMIN_OUTLINE_BUTTON, ADMIN_TABS_LIST, ADMIN_TABS_TRIGGER } from "./adminStyles";
import { PackagesStatsCard, type StatsView } from "./PackagesStatsCard";
import { PackagesTab } from "./PackagesTab";
import { SubscribersTab } from "./SubscribersTab";

export function TryOnManagementPage() {
  const locale = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [period, setPeriod] = useState<StatsPeriod>("current_month");
  const tab: StatsView = searchParams.get("tab") === "packages" ? "packages" : "subscribers";

  function changeTab(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  return (
    <div dir="rtl" className="min-h-full space-y-4 bg-c2-neutral-50 py-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-c2-navy-60 bg-white p-4 md:px-5">
        <h1 className="text-xl font-bold text-c2-navy-930">إدارة نظام التلبيس</h1>
        <Button asChild variant="outline" className={ADMIN_OUTLINE_BUTTON}>
          <Link href={`/${locale}/admin/virtual-try-on/settings`}><Image src="/icons/try-on-admin/settings.svg" alt="" width={18} height={18} unoptimized aria-hidden="true" />إعدادات النظام</Link>
        </Button>
      </header>

      {!isCoinsEnabled() ? (
        <p className="rounded-2xl bg-white p-8 text-center text-c2-neutral-600">نظام الرصيد متوقف حاليًا، لذلك لا تظهر الباقات والمشترون.</p>
      ) : (
        <Tabs value={tab} onValueChange={changeTab} className="gap-4">
          <TabsList className={ADMIN_TABS_LIST}>
            <TabsTrigger value="subscribers" className={ADMIN_TABS_TRIGGER}>المشترين</TabsTrigger>
            <TabsTrigger value="packages" className={ADMIN_TABS_TRIGGER}>الباقات</TabsTrigger>
          </TabsList>
          <PackagesStatsCard view={tab} period={period} onPeriodChange={setPeriod} />
          <TabsContent value="subscribers"><SubscribersTab /></TabsContent>
          <TabsContent value="packages"><PackagesTab /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}
