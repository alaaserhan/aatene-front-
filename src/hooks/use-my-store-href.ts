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
 * Where the merchant's "go to store" link points, or `null` while unknown /
 * for non-merchants: the public storefront (`/{lang}/stores/{slug}`) once the
 * store is approved, the dashboard preview while it is pending review (its
 * public page isn't live yet).
 *
 * The store-context cookies are only written by the dashboard (StoreGuard,
 * DashboardUserMenu) and are wiped on sign-out, so a merchant who logs in and
 * stays on the public site has none. The store list fetched here fills them in
 * instead of waiting for a dashboard visit.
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

    const params = useMemo(() => {
        const p = new URLSearchParams();
        p.set("per_page", "100");
        return p;
    }, []);

    const { data, isError } = useGetStores(params, { enabled: isMerchant });

    // Same preference as StoreGuard: keep the selected store if it is still
    // usable, else an approved one, else one pending review.
    const selected = useMemo(() => {
        if (!data || !ctx) return undefined;
        const usable = (data.data ?? []).filter(
            (s) => s.status === "approved" || s.status === "pending"
        );
        return (
            usable.find((s) => String(s.id) === ctx.storeId) ??
            usable.find((s) => s.status === "approved") ??
            usable[0]
        );
    }, [data, ctx]);

    useEffect(() => {
        if (!selected || !ctx) return;
        const slug = selected.slug ?? undefined;
        if (String(selected.id) === ctx.storeId && slug === ctx.storeSlug) return;

        setStoreContext({
            storeId: String(selected.id),
            storeType: selected.type,
            storeSlug: selected.slug ?? null,
            storeRole: selected.role_in_store ?? null,
        });
    }, [selected, ctx]);

    if (!isMerchant) return null;

    // List unavailable: fall back to the cookie so the link doesn't vanish.
    if (isError) return ctx?.storeSlug ? `/${lang}/stores/${ctx.storeSlug}` : null;

    if (!selected) return null;
    if (selected.status === "approved" && selected.slug) {
        return `/${lang}/stores/${selected.slug}`;
    }
    return `/${lang}/admin/stores/${selected.id}`;
}
