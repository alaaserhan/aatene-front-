"use client";

import { TryOnSettingsForm } from "@/src/features/(dashboard)/virtual-try-on/components/TryOnSettingsForm";

/**
 * The same form as the try-on settings page. It saves on its own button, so
 * the try-on keys stay out of this page's "save all" payload.
 */
export function TryOnSection() {
  return <TryOnSettingsForm />;
}
