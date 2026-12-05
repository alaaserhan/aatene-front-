"use client";

import Image from "next/image";
import { Loader2, ReceiptText, Ticket } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { usePackagesStats } from "../hooks";
import { STATS_PERIODS, type PackagesStats, type StatsPeriod } from "../types";
import { formatCount, formatUsd } from "../format";

export type StatsView = "subscribers" | "packages";

type CardIcon = "people" | "coins" | "dollar-circle" | "ticket" | "receipt";
const LUCIDE_ICONS = { ticket: Ticket, receipt: ReceiptText };
type Card = { label: string; icon: CardIcon; value: (stats: PackagesStats) => string };

// Ordered as in Figma, right to left.
const CARDS: Record<StatsView, Card[]> = {
  subscribers: [
    { label: "إجمالي المشترين", icon: "people", value: (s) => formatCount(s.total_subscribers) },
    { label: "إجمالي الرصيد المتبقي", icon: "coins", value: (s) => formatCount(s.total_coins_remaining) },
    { label: "إجمالي الرصيد المستخدم", icon: "coins", value: (s) => formatCount(s.total_coins_used) },
    { label: "إجمالي الإيرادات", icon: "dollar-circle", value: (s) => formatUsd(s.total_revenue) },
  ],
  packages: [
    { label: "إجمالي الباقات", icon: "ticket", value: (s) => formatCount(s.total_packages) },
    { label: "إجمالي المشترين", icon: "people", value: (s) => formatCount(s.total_subscribers) },
    { label: "إجمالي مرات الشراء", icon: "receipt", value: (s) => formatCount(s.total_purchases) },
    { label: "إجمالي الإيرادات", icon: "dollar-circle", value: (s) => formatUsd(s.total_revenue) },
  ],
};

function CardGlyph({ icon }: { icon: CardIcon }) {
  if (icon === "ticket" || icon === "receipt") {
    const Glyph = LUCIDE_ICONS[icon];
    return <Glyph className="size-5.5 text-c2-navy-700" strokeWidth={1.5} />;
  }
  return <Image src={`/icons/try-on-admin/${icon}.svg`} alt="" width={22} height={22} unoptimized />;
}

export function PackagesStatsCard({ view, period, onPeriodChange }: { view: StatsView; period: StatsPeriod; onPeriodChange: (period: StatsPeriod) => void }) {
  const stats = usePackagesStats(period);

  return (
    <section aria-labelledby="packages-stats-title" className="space-y-3 rounded-xl bg-white p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="packages-stats-title" className="flex items-center gap-1.5 text-lg font-medium text-c2-navy-930">
          <Image src="/icons/try-on-admin/stats-chart.svg" alt="" width={20} height={20} unoptimized aria-hidden="true" />
          ملخص أداء الباقات
          {stats.isFetching && <Loader2 aria-hidden="true" className="size-4 animate-spin text-c2-gray-400" />}
        </h2>
        <Select dir="rtl" value={period} onValueChange={(value) => onPeriodChange(value as StatsPeriod)}>
          <SelectTrigger className="h-10! w-auto min-w-36 gap-2 rounded-lg border-c2-slate-300 bg-white px-3 text-sm text-c2-gray-850" aria-label="فترة الإحصائيات">
            <Image src="/icons/try-on-admin/filter.svg" alt="" width={16} height={16} unoptimized aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>{STATS_PERIODS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {stats.isError && !stats.data ? (
        <p role="alert" className="text-sm text-c2-danger">{getTryOnError(stats.error, "تعذر تحميل الإحصائيات.")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS[view].map((card) => (
            <div key={card.label} className="flex items-center gap-3 rounded-xl border border-c2-slate-200 bg-white p-3.5">
              <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-c2-navy-700-a10">
                <CardGlyph icon={card.icon} />
              </span>
              <div className="min-w-0 space-y-1.5">
                <p className="font-digits text-xl font-bold leading-6 text-c2-navy-700"><bdi dir="ltr">{stats.data ? card.value(stats.data) : "—"}</bdi></p>
                <p className="truncate text-sm font-medium leading-5 text-c2-gray-400">{card.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
