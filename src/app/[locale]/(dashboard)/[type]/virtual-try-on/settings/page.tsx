import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { TryOnSettingsPage } from "@/src/features/(dashboard)/virtual-try-on/components/TryOnSettingsPage";

export const metadata = {
  title: "إعدادات نظام التلبيس — لوحة التحكم",
};

export default async function AdminTryOnSettingsRoute() {
  const jar = await cookies();
  if (jar.get("user_type")?.value !== "admin") notFound();

  return <TryOnSettingsPage />;
}
