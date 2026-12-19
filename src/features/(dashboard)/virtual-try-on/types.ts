import type { CoinPurchase, ListPagination, PaginatedList } from "@/src/features/(dashboard)/coins/api";
import type { TryOnGeneration } from "@/src/features/(web)/virtual-try-on/types";

export interface TryOnSettings {
  is_try_on_active: boolean;
  try_on_coins_per_generation: number;
  is_try_on_daily_coins_active: boolean;
  try_on_daily_coins: number;
  is_try_on_welcome_coins_active: boolean;
  try_on_welcome_coins: number;
}

export interface TryOnSettingsResponse {
  status: boolean;
  message: string;
  settings: Partial<Record<keyof TryOnSettings, unknown>>;
}

export interface UpdateDressableResponse {
  status: boolean;
  message: string;
  record: {
    id: number;
    name: string;
    parent_id: number | string;
    is_dressable: boolean;
  };
}

// --- Coins packages (admin) ---

export interface AdminCoinPackage {
  id: number;
  name: string | null;
  coins_count: number;
  price: string;
  is_featured: boolean;
  featured_label: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
  /** Distinct people who paid for it. Only on the list endpoint. */
  subscribers_count?: number;
  /** Paid purchases. Only on the list endpoint. */
  purchases_count?: number;
}

/** The packages list keeps the older DataTables shape and adds `pagination`. */
export interface AdminPackagesResponse {
  status: boolean;
  message: string;
  recordsTotal: number;
  recordsFiltered: number;
  data: AdminCoinPackage[];
  pagination?: ListPagination;
}

export interface AdminPackageRecordResponse {
  status: boolean;
  message: string;
  record: AdminCoinPackage;
}

export interface PackagePayload {
  name: string;
  coins_count: number;
  price: number;
  is_featured: boolean;
  featured_label: string | null;
  is_active: boolean;
}

// --- Manual user coins (admin) ---

export type UserCoinsAction = "add" | "deduct";

export interface UserCoinsResponse {
  status: boolean;
  message: string;
  coins_balance: number;
  free_coins_balance: number;
  paid_coins_balance: number;
}

export const STATS_PERIODS = [
  { value: "all", label: "كل الأوقات" },
  { value: "current_day", label: "اليوم" },
  { value: "last_day", label: "أمس" },
  { value: "current_week", label: "هذا الأسبوع" },
  { value: "last_week", label: "الأسبوع الماضي" },
  { value: "current_month", label: "هذا الشهر" },
  { value: "last_month", label: "الشهر الماضي" },
  { value: "current_year", label: "هذا العام" },
  { value: "last_year", label: "العام الماضي" },
] as const;

export type StatsPeriod = (typeof STATS_PERIODS)[number]["value"];

export interface PackagesStats {
  period: StatsPeriod;
  /** Current totals, not limited by the period. */
  total_packages: number;
  total_subscribers: number;
  total_purchases: number;
  total_coins_sold: number;
  total_coins_added?: number;
  total_coins_used?: number;
  total_coins_remaining?: number;
  total_revenue: number;
}

// --- Subscribers ---

interface SubscriberLatestPurchase {
  id?: number;
  package?: { id: number; name: string | null; coins_count: number } | null;
  coins_amount?: number;
  price?: string | number | null;
  purchased_at?: string | null;
}

/** The guide's flattened shape of the subscriber's latest package. */
interface SubscriberCurrentPackage {
  package_name?: string | null;
  coins_amount?: number;
  price?: string | number | null;
  purchased_at?: string | null;
}

export interface Subscriber {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_active?: boolean;
  coins_balance?: number;
  purchases_count?: number;
  coins_purchased?: number;
  total_spent?: number;
  // The Postman example and the written guide disagree on this field's name and
  // shape; `getSubscriberPackage` reads both.
  latest_purchase?: SubscriberLatestPurchase | null;
  current_package?: SubscriberCurrentPackage | null;
}

export interface SubscribersFilters {
  search?: string;
  package_id?: number;
  purchased_from?: string;
  purchased_to?: string;
}

export interface SubscriberDetailsResponse {
  status: boolean;
  message: string;
  record: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    avatar_url: string | null;
    is_active?: boolean;
    coins_balance?: number;
  };
  summary: {
    try_ons_count: number;
    coins_used: number;
    coins_balance: number;
    coins_total: number;
    purchases_count: number;
    coins_purchased: number;
    total_spent: number;
  };
}

export type SubscriberTryOn = TryOnGeneration & { products_count?: number };

export type SubscribersResponse = PaginatedList<Subscriber>;
export type SubscriberTryOnsResponse = PaginatedList<SubscriberTryOn>;
export type SubscriberPurchasesResponse = PaginatedList<CoinPurchase>;
