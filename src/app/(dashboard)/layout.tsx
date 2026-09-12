import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");

  await connectToDatabase();
  const user = await User.findById(session.userId).lean();
  if (!user) redirect("/login");

  return (
    <DashboardShell userName={user.name} isDemo={user.isDemo}>
      {children}
    </DashboardShell>
  );
}
