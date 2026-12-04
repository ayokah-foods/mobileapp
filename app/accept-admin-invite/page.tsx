import { AdminInvitationAcceptancePage } from "@/components/admin/AdminPlatformAccessPage";

export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token)
    ? params.token[0] ?? ""
    : params.token ?? "";
  return <AdminInvitationAcceptancePage token={token} />;
}
