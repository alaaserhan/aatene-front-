import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { TryOnManagementPage } from "@/src/features/(dashboard)/virtual-try-on/components/TryOnManagementPage";

export const metadata = {
  title: "إدارة نظام التلبيس — لوحة التحكم",
};

export default async function AdminTryOnManagementRoute() {
  const jar = await cookies();
  if (jar.get("user_type")?.value !== "admin") notFound();

  return <Suspense><TryOnManagementPage /></Suspense>;
}
