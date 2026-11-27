import Link from "next/link";

export default function CustomerAccountPage() {
  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
        Customer account
      </p>
      <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Your account
      </h1>
      <p className="max-w-2xl text-sm leading-6 text-muted sm:text-base">
        Your Àyòkáh customer space.
      </p>
      <Link
        href="/products"
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Explore the marketplace
      </Link>
    </section>
  );
}
