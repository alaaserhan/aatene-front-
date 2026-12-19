"use client";

import { createContext, useContext, type ReactNode } from "react";
import { cn } from "@/src/lib/utils";

/**
 * The two table looks of the try-on admin screens in Figma:
 * - `list` (packages, subscribers): tinted header with rounded top corners,
 *   black 12px headers, 12px cells and a rule under every row.
 * - `detail` (the subscriber page): the table sits in a framed card, with navy
 *   14px headers and 16px cells.
 */
type Variant = "list" | "detail";
const VariantContext = createContext<Variant>("list");

export function AdminTable({ headers, minWidth = "min-w-180", variant = "list", children }: { headers: string[]; minWidth?: string; variant?: Variant; children: ReactNode }) {
  const detail = variant === "detail";
  return (
    <VariantContext.Provider value={variant}>
      <div className={cn("overflow-x-auto", detail && "rounded-xl border border-c2-navy-60")}>
        <table className={cn("w-full border-separate border-spacing-0", minWidth)}>
          <thead>
            <tr>
              {headers.map((header, index) => (
                <th key={header} scope="col" className={cn(
                  "whitespace-nowrap bg-c2-navy-70-a60 px-3 py-3 text-center text-sm font-medium",
                  detail ? "text-c2-navy-700" : "text-c2-neutral-1000",
                  !detail && index === 0 && "rounded-tr-xl",
                  !detail && index === headers.length - 1 && "rounded-tl-xl",
                )}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </VariantContext.Provider>
  );
}

export function AdminTableRow({ children }: { children: ReactNode }) {
  return <tr className="transition-colors hover:bg-c2-slate-25">{children}</tr>;
}

export function AdminTableCell({ children, className }: { children: ReactNode; className?: string }) {
  const detail = useContext(VariantContext) === "detail";
  return <td className={cn(
    "border-b px-3 py-2.5 text-center text-sm font-medium",
    detail ? "border-c2-navy-60 text-c2-navy-930" : "border-c2-slate-300 text-c2-navy-660",
    className,
  )}>{children}</td>;
}

/** A full-width row for loading, error and empty states. */
export function AdminTableStatus({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return <tr><td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-c2-slate-560">{children}</td></tr>;
}
