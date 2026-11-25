"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/src/auth";
import { useLanguage } from "@/src/hooks/use-language";
import { useGetStores } from "@/src/features/(dashboard)/stores/hooks";
import {
    getStoreContext,
    setStoreContext,
    STORE_CONTEXT_UPDATED_EVENT,
    type ReadStoreContext,
} from "@/src/store-context";

/**
 * Public storefront URL (`/{lang}/stores/{slug}`) of the merchant's current
 * store, or `null` while unknown / for non-merchants.
 *
 * The store-context cookies are only written by the dashboard (StoreGuard,
 * DashboardUserMenu) and are wiped on sign-out, so a merchant who logs in and
 * stays on the public site has none. When the id or slug is missing this hook
 * looks the store up itself and writes the context, instead of waiting for a
 * dashboard visit.
 */
export function useMyStoreHref(): string | null {
    const { user } = useAuth();
    const lang = useLanguage();
    const isMerchant = user?.user_type === "merchant";

    // Cookies are read after mount only, so server and client render the same.
    const [ctx, setCtx] = useState<ReadStoreContext | null>(null);

    useEffect(() => {
        const sync = () => setCtx(getStoreContext());
        sync();
        window.addEventListener(STORE_CONTEXT_UPDATED_EVENT, sync);
        return () => window.removeEventListener(STORE_CONTEXT_UPDATED_EVENT, sync);
    }, []);

    const needsLookup = isMerchant && ctx !== null && (!ctx.storeId || !ctx.storeSlug);

    const params = useMemo(() => {
        const p = new URLSearchParams();
        p.set("per_page", "100");
        return p;
    }, []);

    const { data } = useGetStores(params, { enabled: needsLookup });

    useEffect(() => {
        if (!needsLookup || !data) return;
        const stores = data.data ?? [];
        // Same preference as StoreGuard: keep the selected store if it is still
        // usable, else an approved one, else one pending review.
        const usable = stores.filter((s) => s.status === "approved" || s.status === "pending");
        const target =
            usable.find((s) => String(s.id) === ctx?.storeId) ??
            usable.find((s) => s.status === "approved") ??
            usable[0];
        if (!target?.slug) return;

        setStoreContext({
            storeId: String(target.id),
            storeType: target.type,
            storeSlug: target.slug,
            storeRole: target.role_in_store ?? null,
        });
    }, [needsLookup, data, ctx?.storeId]);

    if (!isMerchant || !ctx?.storeSlug) return null;
    return `/${lang}/stores/${ctx.storeSlug}`;
}
