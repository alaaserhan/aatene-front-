import { formatPrice } from "@/src/lib/format-price";

/** Package prices and revenue are in USD. */
export function formatUsd(value: string | number | null | undefined): string {
  return `$${formatPrice(value)}`;
}

export function formatCount(value: number | null | undefined): string {
  return Number.isFinite(value) ? (value as number).toLocaleString("en-US") : "0";
}

/** "2026-09-20 14:32:10" (server time) → "20/9/2026". */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  return `${Number(match[3])}/${Number(match[2])}/${match[1]}`;
}
