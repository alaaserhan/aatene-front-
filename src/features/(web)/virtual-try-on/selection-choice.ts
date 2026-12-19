"use client";

import { useCallback } from "react";
import { createUserRecordStore } from "./user-record-store";

const selectionStore = createUserRecordStore<true>(
  "aatene:try-on:unchecked",
  (value): value is true => value === true,
);

/** Removes any saved exclusion for `productId` so it defaults back to checked. */
export function clearUncheckedTryOnProduct(userId: number | string | undefined, productId: number) {
  selectionStore.setEntry(userId, productId, null);
}

/** Persists which products in the try-on room were explicitly unchecked by the user. */
export function useTryOnSelectionChoices() {
  const { entries: unchecked, set, prune } = selectionStore.useStore();

  const setSelected = useCallback(
    (productId: number, selected: boolean) => set(productId, selected ? null : true),
    [set],
  );

  return { unchecked, setSelected, prune };
}
