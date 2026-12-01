import { AdminSearchDemands } from "@/components/admin/AdminSearchDemands";

export default function AdminPage() {
  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
        Àyòkáh administration
      </p>
      <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Admin workspace
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted sm:text-base">
        You’re signed in to the administration area.
      </p>
      <AdminSearchDemands />
    </section>
  );
}
