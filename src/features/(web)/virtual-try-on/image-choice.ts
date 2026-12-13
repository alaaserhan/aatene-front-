"use client";

import { createUserRecordStore } from "./user-record-store";

const imageStore = createUserRecordStore<string>(
  "aatene:try-on:images",
  (value): value is string => typeof value === "string" && value.length > 0,
);

/** The picked images, per user, shared by the product pages and the try-on room. */
export function useTryOnImageChoices() {
  const { entries: choices, set: setImage } = imageStore.useStore();
  return { choices, setImage };
}
