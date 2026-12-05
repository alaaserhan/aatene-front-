"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useApiQuery } from "@/src/hooks/use-api-query";
import { getTryOnError } from "@/src/features/(web)/virtual-try-on/errors";
import { tryOnKeys } from "@/src/features/(web)/virtual-try-on/hooks";
import { isCoinsEnabled } from "@/src/config/features";
import { adminTryOnApi } from "./api";
import type { PackagePayload, StatsPeriod, SubscribersFilters, TryOnSettings, UserCoinsAction } from "./types";

export const adminTryOnKeys = {
  settings: ["admin", "try-on", "settings"] as const,
  packages: ["admin", "coins-packages", "list"] as const,
  stats: ["admin", "coins-packages", "stats"] as const,
  subscribers: ["admin", "coins-packages", "subscribers"] as const,
  subscriber: (userId: number) => ["admin", "coins-packages", "subscriber", userId] as const,
  userBalance: (userId: number) => ["admin", "user-coins", userId] as const,
};

export function useAdminTryOnSettings() {
  return useApiQuery({
    queryKey: adminTryOnKeys.settings,
    queryFn: ({ signal }) => adminTryOnApi.getSettings(signal),
  });
}

export function useSaveTryOnSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (settings: Partial<TryOnSettings>) => adminTryOnApi.saveTryOnSettings(settings),
    onSuccess: async () => {
      toast.success("تم حفظ إعدادات نظام التلبيس.");
      await Promise.all([
        client.invalidateQueries({ queryKey: adminTryOnKeys.settings }),
        client.invalidateQueries({ queryKey: ["settings"] }),
        client.invalidateQueries({ queryKey: tryOnKeys.all }),
      ]);
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر حفظ الإعدادات.")),
  });
}

export function useUpdateCategoryDressable() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ categoryId, isDressable }: { categoryId: number; isDressable: boolean }) => adminTryOnApi.updateCategoryDressable(categoryId, isDressable),
    onSuccess: async (data) => {
      toast.success(data.message);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["categories"] }),
        client.invalidateQueries({ queryKey: tryOnKeys.categories }),
        client.invalidateQueries({ queryKey: tryOnKeys.products }),
      ]);
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر تحديث حالة الفئة.")),
  });
}

// --- Packages ---

export function useAdminPackages(params: { page: number; per_page: number }) {
  return useApiQuery({
    queryKey: [...adminTryOnKeys.packages, params],
    queryFn: ({ signal }) => adminTryOnApi.getPackages(params, signal),
    enabled: isCoinsEnabled(),
    placeholderData: keepPreviousData,
  });
}

export function usePackagesStats(period: StatsPeriod) {
  return useApiQuery({
    queryKey: [...adminTryOnKeys.stats, period],
    queryFn: ({ signal }) => adminTryOnApi.getStats(period, signal),
    enabled: isCoinsEnabled(),
    placeholderData: keepPreviousData,
  });
}

function useInvalidatePackages() {
  const client = useQueryClient();
  return () => Promise.all([
    client.invalidateQueries({ queryKey: adminTryOnKeys.packages }),
    client.invalidateQueries({ queryKey: adminTryOnKeys.stats }),
    client.invalidateQueries({ queryKey: ["coins", "packages"] }),
  ]);
}

/** Field errors stay with the form (it reads them from the 422); only the general message is toasted. */
export function useSavePackage() {
  const invalidate = useInvalidatePackages();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: PackagePayload }) => id ? adminTryOnApi.updatePackage(id, payload) : adminTryOnApi.createPackage(payload),
    onSuccess: async (_data, { id }) => {
      toast.success(id ? "تم تعديل الباقة بنجاح" : "تم إضافة الباقة بنجاح");
      await invalidate();
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر حفظ الباقة.")),
  });
}

export function useSetPackageStatus() {
  const invalidate = useInvalidatePackages();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminTryOnApi.setPackageStatus(id, isActive),
    onSuccess: async (data) => {
      toast.success(data.message || "تم تحديث الباقة");
      await invalidate();
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر تحديث الباقة.")),
  });
}

export function useDeletePackage() {
  const invalidate = useInvalidatePackages();
  return useMutation({
    mutationFn: (id: number) => adminTryOnApi.deletePackage(id),
    onSuccess: async () => {
      toast.success("تم حذف الباقة بنجاح");
      await invalidate();
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر حذف الباقة.")),
  });
}

// --- Subscribers ---

export function useSubscribers(params: SubscribersFilters & { page: number; per_page: number }) {
  return useApiQuery({
    queryKey: [...adminTryOnKeys.subscribers, params],
    queryFn: ({ signal }) => adminTryOnApi.getSubscribers(params, signal),
    enabled: isCoinsEnabled(),
    placeholderData: keepPreviousData,
  });
}

export function useExportSubscribers() {
  return useMutation({
    mutationFn: (filters: SubscribersFilters) => adminTryOnApi.exportSubscribers(filters),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "coins-subscribers.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر تحميل ملف المشترين.")),
  });
}

export function useSubscriber(userId: number) {
  return useApiQuery({
    queryKey: adminTryOnKeys.subscriber(userId),
    queryFn: ({ signal }) => adminTryOnApi.getSubscriber(userId, signal),
    enabled: Number.isSafeInteger(userId) && userId > 0,
  });
}

export function useSubscriberTryOns(userId: number, params: { page: number; per_page: number; search?: string }, enabled = true) {
  return useApiQuery({
    queryKey: [...adminTryOnKeys.subscriber(userId), "try-ons", params],
    queryFn: ({ signal }) => adminTryOnApi.getSubscriberTryOns(userId, params, signal),
    enabled: enabled && userId > 0,
    placeholderData: keepPreviousData,
  });
}

export function useSubscriberTryOn(userId: number, uuid: string) {
  return useApiQuery({
    queryKey: [...adminTryOnKeys.subscriber(userId), "try-on", uuid],
    queryFn: ({ signal }) => adminTryOnApi.getSubscriberTryOn(userId, uuid, signal),
    enabled: userId > 0 && !!uuid,
  });
}

export function useSubscriberPurchases(userId: number, params: { page: number; per_page: number; search?: string }, enabled = true) {
  return useApiQuery({
    queryKey: [...adminTryOnKeys.subscriber(userId), "purchases", params],
    queryFn: ({ signal }) => adminTryOnApi.getSubscriberPurchases(userId, params, signal),
    enabled: enabled && userId > 0,
    placeholderData: keepPreviousData,
  });
}

// --- Manual user coins ---

/**
 * A user's coin balance for the users page. The admin user record does not carry
 * it, so it is read from the coins summary endpoint.
 */
export function useUserCoinsBalance(userId: number) {
  return useQuery({
    queryKey: adminTryOnKeys.userBalance(userId),
    // Not useApiQuery: a user without a coins record must not turn the whole page into a 404.
    queryFn: async ({ signal }) => (await adminTryOnApi.getSubscriber(userId, signal)).summary.coins_balance,
    enabled: isCoinsEnabled() && userId > 0,
    retry: false,
  });
}

export function useChangeUserCoins(userId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ action, amount }: { action: UserCoinsAction; amount: number }) => adminTryOnApi.changeUserCoins(userId, action, amount),
    onSuccess: async (data, { action }) => {
      toast.success(action === "add" ? "تم إضافة الرصيد بنجاح" : "تم تعديل الرصيد بنجاح");
      client.setQueryData(adminTryOnKeys.userBalance(userId), data.coins_balance);
      await Promise.all([
        client.invalidateQueries({ queryKey: adminTryOnKeys.subscriber(userId) }),
        client.invalidateQueries({ queryKey: adminTryOnKeys.stats }),
      ]);
    },
    onError: (error: unknown) => toast.error(getTryOnError(error, "تعذر تحديث رصيد المستخدم.")),
  });
}
