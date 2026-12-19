"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useApiQuery } from "@/src/hooks/use-api-query";
import { useAuth } from "@/src/auth";
import { tryOnApi } from "./api";
import { getTryOnError, isTryOnDisabled, hasInsufficientTryOnBalance } from "./errors";
import { clearUncheckedTryOnProduct } from "./selection-choice";
import { isGenerationInProgress, type TryOnGenerationStatus, type TryOnInfo } from "./types";

export const tryOnKeys = {
  all: ["try-on"] as const,
  info: ["try-on", "info"] as const,
  categories: ["try-on", "categories"] as const,
  products: ["try-on", "products"] as const,
  list: ["try-on", "list"] as const,
  generations: ["try-on", "generations"] as const,
  generation: (uuid: string) => ["try-on", "generation", uuid] as const,
};

export function useTryOnInfo() {
  const { user } = useAuth();
  return useApiQuery({
    queryKey: [...tryOnKeys.info, user?.id],
    queryFn: ({ signal }) => tryOnApi.getInfo(signal),
    enabled: !!user,
    staleTime: 30_000,
    refetchOnWindowFocus: "always",
    refetchInterval: 60_000,
  });
}

export function useTryOnAvailability(error: unknown) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isTryOnDisabled(error)) return;
    queryClient.setQueriesData<TryOnInfo>({ queryKey: tryOnKeys.info }, (info) => info ? { ...info, is_active: false } : info);
  }, [error, queryClient]);
}

export function useTryOnCategories(enabled = true) {
  const query = useApiQuery({
    queryKey: tryOnKeys.categories,
    queryFn: ({ signal }) => tryOnApi.getCategories(signal),
    enabled,
    staleTime: 300_000,
  });
  useTryOnAvailability(query.error);
  return query;
}

export function useTryOnProducts(categoryId?: number, page = 1, enabled = true) {
  const query = useApiQuery({
    queryKey: [...tryOnKeys.products, { categoryId, page }],
    queryFn: ({ signal }) => tryOnApi.getProducts({ category_id: categoryId, page, per_page: 12 }, signal),
    enabled,
    staleTime: 60_000,
  });
  useTryOnAvailability(query.error);
  return query;
}

const roomSnapshotKey = (userId: number | string) => `aatene:try-on-room:${userId}`;
const noopSubscribe = () => () => {};

export function useTryOnList(enabled = true) {
  const { user } = useAuth();
  const query = useApiQuery({
    queryKey: [...tryOnKeys.list, user?.id],
    queryFn: ({ signal }) => tryOnApi.getList(signal),
    enabled: enabled && !!user,
  });
  useTryOnAvailability(query.error);
  // Remember which products are in the room, so a reload draws every button in its
  // final state at once instead of "not added" first and "added" a moment later.
  const items = query.data?.items;
  useEffect(() => {
    if (!items || !user?.id) return;
    try {
      localStorage.setItem(roomSnapshotKey(user.id), items.map((item) => item.id).join(","));
    } catch {
      // Storage can be full or blocked; the list still loads from the API.
    }
  }, [items, user?.id]);
  return query;
}

/** Whether a product is in the room: the live list once loaded, the last known one until then. */
export function useIsInTryOnRoom(productId: number, enabled = true) {
  const { user } = useAuth();
  const list = useTryOnList(enabled);
  const snapshot = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return user?.id ? localStorage.getItem(roomSnapshotKey(user.id)) ?? "" : "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const inRoom = list.data
    ? list.data.items.some((item) => item.id === productId)
    : snapshot.split(",").includes(String(productId));
  return { list, inRoom };
}

function useMutationError(fallback: string) {
  const queryClient = useQueryClient();
  return (error: unknown) => {
    if (isTryOnDisabled(error)) {
      queryClient.setQueriesData<TryOnInfo>({ queryKey: tryOnKeys.info }, (info) => info ? { ...info, is_active: false } : info);
    }
    toast.error(getTryOnError(error, fallback));
  };
}

export function useUploadTryOnPhoto() {
  const queryClient = useQueryClient();
  const onError = useMutationError("تعذر رفع الصورة. يرجى المحاولة مجددًا.");
  return useMutation({
    mutationFn: tryOnApi.uploadPhoto,
    onSuccess: async (data) => {
      toast.success(data.message);
      await queryClient.invalidateQueries({ queryKey: tryOnKeys.info });
    },
    onError,
  });
}

function useTryOnListMutation(action: "add" | "remove") {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const onError = useMutationError("تعذر تحديث قائمة التجربة.");
  return useMutation({
    mutationKey: [...tryOnKeys.list, action],
    mutationFn: action === "add" ? tryOnApi.addToList : tryOnApi.removeFromList,
    onSuccess: async (_data, productId) => {
      // Reset any saved exclusion so newly added or re-added products always start checked.
      clearUncheckedTryOnProduct(user?.id, productId);
      toast.success(action === "add" ? "تمت إضافة المنتج إلى غرفة التجربة" : "تمت إزالة المنتج من غرفة التجربة");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tryOnKeys.list }),
        queryClient.invalidateQueries({ queryKey: tryOnKeys.products }),
        queryClient.invalidateQueries({ queryKey: tryOnKeys.info }),
      ]);
    },
    onError,
  });
}

export function useAddToTryOnList() { return useTryOnListMutation("add"); }
export function useRemoveFromTryOnList() { return useTryOnListMutation("remove"); }

export function useGenerateTryOn() {
  const queryClient = useQueryClient();
  const onError = useMutationError("تعذر بدء التجربة. يرجى المحاولة مجددًا.");
  return useMutation({
    mutationFn: tryOnApi.generate,
    onSuccess: async (data) => {
      toast.success(data.message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tryOnKeys.generations }),
        queryClient.invalidateQueries({ queryKey: tryOnKeys.info }),
      ]);
    },
    onError: (error) => {
      onError(error);
      if (hasInsufficientTryOnBalance(error)) void queryClient.invalidateQueries({ queryKey: tryOnKeys.info });
    },
  });
}

export function useDeleteTryOnGeneration() {
  const queryClient = useQueryClient();
  const onError = useMutationError("تعذر حذف النتيجة. يرجى المحاولة مجددًا.");
  return useMutation({
    mutationFn: tryOnApi.deleteGeneration,
    onSuccess: async (_data, uuid) => {
      toast.success("تم حذف النتيجة بنجاح");
      queryClient.removeQueries({ queryKey: tryOnKeys.generation(uuid) });
      await queryClient.invalidateQueries({ queryKey: tryOnKeys.generations });
    },
    onError,
  });
}

export function useTryOnGenerations(page = 1, enabled = true) {
  const queryClient = useQueryClient();
  const statuses = useRef(new Map<string, TryOnGenerationStatus>());
  const query = useApiQuery({
    queryKey: [...tryOnKeys.generations, page],
    queryFn: ({ signal }) => tryOnApi.getGenerations(page, signal),
    enabled,
    refetchInterval: (query) => query.state.data?.items.some((item) => isGenerationInProgress(item.status)) ? 5_000 : false,
  });
  useEffect(() => {
    if (!enabled || !query.data) return;
    let finished = false;
    for (const generation of query.data.items) {
      const previous = statuses.current.get(generation.uuid);
      if (previous && isGenerationInProgress(previous) && !isGenerationInProgress(generation.status)) finished = true;
      statuses.current.set(generation.uuid, generation.status);
    }
    if (finished) void queryClient.invalidateQueries({ queryKey: tryOnKeys.info });
  }, [enabled, query.data, queryClient]);
  return query;
}

export function useTryOnGeneration(uuid: string, enabled = true) {
  return useApiQuery({
    queryKey: tryOnKeys.generation(uuid),
    queryFn: ({ signal }) => tryOnApi.getGenerationByUuid(uuid, signal),
    enabled: enabled && !!uuid,
    refetchInterval: (query) => query.state.data && isGenerationInProgress(query.state.data.status) ? 5_000 : false,
  });
}
