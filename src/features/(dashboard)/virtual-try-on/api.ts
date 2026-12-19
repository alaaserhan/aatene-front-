import axiosInstance from "@/src/lib/axios";
import type {
  AdminPackageRecordResponse, AdminPackagesResponse, PackagePayload, PackagesStats, StatsPeriod,
  Subscriber, SubscriberDetailsResponse, SubscriberPurchasesResponse, SubscribersFilters,
  SubscribersResponse, SubscriberTryOn, SubscriberTryOnsResponse, TryOnSettings, TryOnSettingsResponse,
  UpdateDressableResponse, UserCoinsAction, UserCoinsResponse,
} from "./types";

function requireSuccess<T extends { status: boolean; message: string }>(data: T): T {
  if (!data.status) throw new Error(data.message);
  return data;
}

function toFlag(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  return fallback;
}

function toCount(value: unknown, fallback: number): number {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isSafeInteger(number) && number >= 0 ? number : fallback;
}

/**
 * Settings come back as loosely typed values, and the daily / welcome keys are
 * missing until an admin saves them once. The backend then falls back to 2 and
 * 5 tries' worth, so the form shows the same numbers.
 */
function parseTryOnSettings(raw: TryOnSettingsResponse["settings"]): TryOnSettings {
  const cost = toCount(raw.try_on_coins_per_generation, 0);
  return {
    is_try_on_active: toFlag(raw.is_try_on_active, false),
    try_on_coins_per_generation: cost,
    is_try_on_daily_coins_active: toFlag(raw.is_try_on_daily_coins_active, true),
    try_on_daily_coins: toCount(raw.try_on_daily_coins, cost * 2),
    is_try_on_welcome_coins_active: toFlag(raw.is_try_on_welcome_coins_active, true),
    try_on_welcome_coins: toCount(raw.try_on_welcome_coins, cost * 5),
  };
}

/** Drops empty filters so the export and the list send the same query string. */
function cleanFilters(filters: object) {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""));
}

/** A failed blob request still carries the JSON error; read its message out of it. */
async function readBlobError(error: unknown): Promise<unknown> {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (!(data instanceof Blob)) return error;
  try {
    const parsed = JSON.parse(await data.text()) as { message?: string };
    return new Error(parsed.message || "تعذر تحميل الملف.");
  } catch {
    return new Error("تعذر تحميل الملف.");
  }
}

export const adminTryOnApi = {
  async getSettings(signal?: AbortSignal): Promise<TryOnSettings> {
    const { data } = await axiosInstance.get<TryOnSettingsResponse>("/admin/settings/get", { signal, silent: true });
    return parseTryOnSettings(requireSuccess(data).settings ?? {});
  },
  async saveTryOnSettings(settings: Partial<TryOnSettings>): Promise<void> {
    const { data } = await axiosInstance.post<{ status: boolean; message: string }>("/admin/settings", settings, { silent: true });
    requireSuccess(data);
  },
  async updateCategoryDressable(categoryId: number, isDressable: boolean): Promise<UpdateDressableResponse> {
    const { data } = await axiosInstance.post<UpdateDressableResponse>(`/admin/categories/${categoryId}/update-dressable`, { is_dressable: isDressable }, { silent: true });
    return requireSuccess(data);
  },

  // --- Packages ---
  async getPackages(params: { page: number; per_page: number; name?: string }, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<AdminPackagesResponse>("/admin/coins-packages", { params: cleanFilters(params), signal, silent: true });
    return requireSuccess(data);
  },
  async createPackage(payload: PackagePayload) {
    const { data } = await axiosInstance.post<AdminPackageRecordResponse>("/admin/coins-packages", payload, { silent: true });
    return requireSuccess(data);
  },
  /** Updates are POST, not PUT. */
  async updatePackage(id: number, payload: PackagePayload) {
    const { data } = await axiosInstance.post<AdminPackageRecordResponse>(`/admin/coins-packages/${id}`, payload, { silent: true });
    return requireSuccess(data);
  },
  async setPackageStatus(id: number, isActive: boolean) {
    const { data } = await axiosInstance.post<AdminPackageRecordResponse>(`/admin/coins-packages/${id}/update-status`, { is_active: isActive }, { silent: true });
    return requireSuccess(data);
  },
  async deletePackage(id: number) {
    const { data } = await axiosInstance.delete<{ status: boolean; message: string }>(`/admin/coins-packages/${id}`, { silent: true });
    return requireSuccess(data);
  },
  async getStats(period: StatsPeriod, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<PackagesStats & { status: boolean; message: string }>("/admin/coins-packages/stats", { params: { period }, signal, silent: true });
    return requireSuccess(data);
  },

  // --- Subscribers ---
  async getSubscribers(params: SubscribersFilters & { page: number; per_page: number }, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<SubscribersResponse>("/admin/coins-packages/subscribers", { params: cleanFilters(params), signal, silent: true });
    return requireSuccess(data);
  },
  async exportSubscribers(filters: SubscribersFilters): Promise<Blob> {
    try {
      const { data } = await axiosInstance.get<Blob>("/admin/coins-packages/subscribers/export", { params: cleanFilters(filters), responseType: "blob", silent: true });
      return data;
    } catch (error) {
      throw await readBlobError(error);
    }
  },
  async getSubscriber(userId: number, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<SubscriberDetailsResponse>(`/admin/coins-packages/subscribers/${userId}`, { signal, silent: true });
    return requireSuccess(data);
  },
  async getSubscriberTryOns(userId: number, params: { page: number; per_page: number; search?: string }, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<SubscriberTryOnsResponse>(`/admin/coins-packages/subscribers/${userId}/try-ons`, { params: cleanFilters(params), signal, silent: true });
    return requireSuccess(data);
  },
  async getSubscriberTryOn(userId: number, uuid: string, signal?: AbortSignal): Promise<SubscriberTryOn> {
    const { data } = await axiosInstance.get<{ status: boolean; message: string; record: SubscriberTryOn }>(`/admin/coins-packages/subscribers/${userId}/try-ons/${encodeURIComponent(uuid)}`, { signal, silent: true });
    return requireSuccess(data).record;
  },
  async getSubscriberPurchases(userId: number, params: { page: number; per_page: number; search?: string }, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<SubscriberPurchasesResponse>(`/admin/coins-packages/subscribers/${userId}/purchases`, { params: cleanFilters(params), signal, silent: true });
    return requireSuccess(data);
  },

  // --- Manual user coins ---
  /** Added coins are paid coins; deductions take paid coins first. */
  async changeUserCoins(userId: number, action: UserCoinsAction, amount: number) {
    const { data } = await axiosInstance.post<UserCoinsResponse>(`/admin/users/${userId}/coins/${action}`, { amount }, { silent: true });
    return requireSuccess(data);
  },
};

/** The subscriber's latest package, whichever of the two documented shapes the row uses. */
export function getSubscriberPackage(subscriber: Subscriber) {
  const latest = subscriber.latest_purchase;
  const current = subscriber.current_package;
  if (latest) return { name: latest.package?.name ?? null, coins: latest.coins_amount ?? latest.package?.coins_count ?? null, price: latest.price ?? null, purchasedAt: latest.purchased_at ?? null };
  if (current) return { name: current.package_name ?? null, coins: current.coins_amount ?? null, price: current.price ?? null, purchasedAt: current.purchased_at ?? null };
  return null;
}
