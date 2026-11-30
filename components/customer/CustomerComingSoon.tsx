import type { LucideIcon } from "lucide-react";

export function CustomerComingSoon({
  icon: Icon,
  title,
  description,
}: Readonly<{ icon: LucideIcon; title: string; description: string }>) {
  return (
    <section className="rounded-3xl border border-border bg-background px-6 py-14 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-heading text-2xl font-bold text-foreground">
        {title}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
    </section>
  );
}
