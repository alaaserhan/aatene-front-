import type { Metadata } from "next";
import DashboardNavbar from "@/src/components/(dashboard)/DashboardNavbar";
import { StoreGuard } from "@/src/components/providers/StoreGuard";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Role = "admin" | "merchant" | "user";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; type: string; }>;
}) {
  const { locale, type } = await params;

  if (type !== "admin") {
    notFound();
  }

  const jar = await cookies();
  const token = jar.get("token")?.value;
  const role = jar.get("user_type")?.value as Role | undefined;

  if (!token || !role) redirect(`/${locale}/login`);

  if (type === "admin" && role !== "admin" && role !== "merchant") {
    redirect(`/${locale}`);
  }

  return <>
    <DashboardNavbar navPrefix="/admin" />
    <StoreGuard>
      {/* A page marks its root with data-full-bleed to use the whole window width. */}
      <div className="mx-auto w-full max-w-350 px-3 sm:px-4 has-data-full-bleed:max-w-none has-data-full-bleed:px-0">
        {children}
      </div>
    </StoreGuard>
  </>;
}
