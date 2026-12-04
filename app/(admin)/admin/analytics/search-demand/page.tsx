import { AdminSearchDemands } from "@/components/admin/AdminSearchDemands";

export const instant = false;

export default function AdminSearchDemandPage() {
  return (
    <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6">
      <AdminSearchDemands />
    </div>
  );
}
