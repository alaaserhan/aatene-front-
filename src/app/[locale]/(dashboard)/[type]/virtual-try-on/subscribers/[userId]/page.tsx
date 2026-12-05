import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { SubscriberDetailsPage } from "@/src/features/(dashboard)/virtual-try-on/components/SubscriberDetailsPage";

export const metadata = {
  title: "تفاصيل المستخدم — نظام التلبيس",
};

export default async function AdminTryOnSubscriberRoute({ params }: { params: Promise<{ userId: string }> }) {
  const jar = await cookies();
  if (jar.get("user_type")?.value !== "admin") notFound();
  const { userId } = await params;
  const id = Number(userId);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  return <SubscriberDetailsPage userId={id} />;
}
