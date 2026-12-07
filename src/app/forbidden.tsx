import Link from "next/link";

export default function Forbidden() {
  return (
    <section className="flex min-h-[80svh] flex-col items-center justify-center px-4 pt-24 text-center">
      <p className="text-[11px] uppercase tracking-[0.32em] text-stone">403 · Admins only</p>
      <h1 className="mt-6 font-serif text-6xl leading-none text-matcha-deep md:text-8xl">
        Not your <em className="text-persimmon">tea room.</em>
      </h1>
      <p className="mt-6 max-w-sm text-ink/70">
        This area needs the admin role. Your account is a customer account — the server refused the request.
      </p>
      <Link
        href="/login?next=/admin"
        className="mt-10 bg-persimmon px-8 py-4 text-[11px] uppercase tracking-[0.3em] text-rice transition-colors duration-500 hover:bg-ink"
      >
        Sign in as demo admin
      </Link>
    </section>
  );
}
