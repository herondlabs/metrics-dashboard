"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Internal, auth-gated tabs. Snapshot is intentionally excluded: it's the public,
// no-login investor view and must not link back into the gated pages.
const TABS = [
  { href: "/north-star", label: "North Star" },
  { href: "/", label: "Browser Pulse" },
  { href: "/wallet", label: "Wallet" },
  { href: "/herond-point", label: "Herond Point" },
];

export function Nav() {
  const path = usePathname();
  // Snapshot is a standalone public page — render no nav there (no links to gated pages).
  if (path === "/snapshot") return null;
  return (
    <nav className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1180px] items-center gap-1 px-6">
        <span className="mr-4 py-3 text-sm font-bold tracking-tight">Herond</span>
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "-mb-px border-b-2 px-3 py-3 text-sm font-medium transition-colors",
                active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
