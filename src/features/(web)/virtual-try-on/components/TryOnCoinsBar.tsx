import type { TryOnInfo } from "../types";
import { getPackageName } from "@/src/features/(dashboard)/coins/api";
import { Button } from "@/src/components/ui/button";
import { TryOnIcon } from "./TryOnIcon";
import { isCoinsEnabled } from "@/src/config/features";

interface TryOnCoinsBarProps {
  info: TryOnInfo;
  onRecharge: () => void;
}

export function TryOnCoinsBar({ info, onRecharge }: TryOnCoinsBarProps) {
  const free = info.coins_per_generation === 0;
  const dailyCoins = info.daily_coins ?? 0;
  const depletedMessage = [
    info.free_coins_left === 0 ? "انتهى الرصيد المجاني اليوم." : "رصيدك غير كافٍ لتجربة جديدة.",
    isCoinsEnabled() ? (dailyCoins > 0 ? "جرّب غدًا أو اشترك في إحدى الباقات." : "اشترك في إحدى الباقات للمتابعة.") : (dailyCoins > 0 ? "جرّب غدًا." : ""),
  ].filter(Boolean).join(" ");

  if (!free && info.coins_balance < info.coins_per_generation) return (
    <div className="flex min-h-17 items-center gap-1.5 rounded-xl border border-c2-orange-500 bg-c2-orange-50 px-3 py-2.5" role="status">
      <TryOnIcon name="depleted" />
      <p className="min-w-0 flex-1 text-sm font-medium leading-normal text-c2-orange-450">{depletedMessage}</p>
      {isCoinsEnabled() && <Button type="button" onClick={onRecharge} className="h-8.5 shrink-0 rounded-md bg-c2-navy-700 px-4 text-sm font-bold text-white hover:bg-c2-navy-900">اشترك الآن</Button>}
    </div>
  );

  const activePackage = info.active_package;
  if (activePackage && !free) return (
    <div className="flex items-center gap-3 rounded-xl border border-c2-navy-700/20 bg-c2-blue-100 px-4 py-3.5" role="status">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-c2-amber-500 to-c2-amber-300"><TryOnIcon name="crownPackage" /></span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-base font-bold text-c2-navy-925">{getPackageName(activePackage)} مفعلة - <bdi className="font-digits">{activePackage.coins_count}</bdi> رصيد</p>
        <p className="text-sm text-c2-navy-700">متبقي لك <bdi className="font-digits">{info.paid_coins_left ?? info.coins_balance}</bdi> رصيد في باقتك المدفوعة{!!info.free_coins_left && <> و<bdi className="font-digits">{info.free_coins_left}</bdi> رصيد مجاني</>}</p>
      </div>
    </div>
  );

  const dailyTotal = !info.paid_coins_left && dailyCoins > 0 && info.coins_balance <= dailyCoins ? dailyCoins : null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-c2-navy-700/20 bg-c2-blue-100 px-4 py-3.5" role="status">
      <TryOnIcon name="info" />
      <p className="min-w-0 flex-1 text-base font-medium text-c2-navy-700">
        {free ? "التجربة مجانية حاليًا" : <>متبقي <bdi className="font-digits">{info.coins_balance}</bdi>{dailyTotal !== null && <> من <bdi className="font-digits">{dailyTotal}</bdi></>} رصيد{!info.paid_coins_left && " اليوم"}</>}
      </p>
    </div>
  );
}
