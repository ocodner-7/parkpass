import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// Every page that uses this sits under the dashboard, so "back" goes up to it.
// router.back() would follow the browser history instead, which is wrong when
// someone arrives by typing a URL or straight after signing in.
export function BackButton({ href = "/dashboard" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-content-secondary transition-colors hover:bg-surface-hover hover:text-content-primary"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Back to dashboard
    </Link>
  );
}