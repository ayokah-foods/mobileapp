import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/common/Button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[50dvh] max-w-xl flex-col items-center justify-center px-5 py-16 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">
        404
      </p>
      <h1 className="mt-2 font-heading text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        This page may have moved, been removed, or the address may be incorrect.
      </p>
      <Link href="/" className="mt-6">
        <Button type="button">Return home</Button>
      </Link>
    </section>
  );
}
