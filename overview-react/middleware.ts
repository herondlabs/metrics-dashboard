import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Per-route access control.
//  - PUBLIC (no login): the investor Snapshot page + the static parquet it reads.
//  - Everything else (Browser Pulse, Wallet, Herond Point, /api/*) stays behind
//    HTTP Basic Auth, credentials from env DASH_USER / DASH_PASS.
// Replaces Vercel's project-level Deployment Protection (which can't exempt a
// single page) — so turn that OFF in Vercel once DASH_USER/DASH_PASS are set.
const PUBLIC = ["/snapshot", "/data"];

function isPublic(pathname: string): boolean {
  return PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export function middleware(req: NextRequest) {
  if (isPublic(req.nextUrl.pathname)) return NextResponse.next();

  const user = process.env.DASH_USER;
  const pass = process.env.DASH_PASS;
  // Not configured yet → fail open so nobody is locked out during setup.
  // Set both env vars on Vercel to actually gate the internal pages.
  if (!user || !pass) return NextResponse.next();

  const header = req.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    const [u, p] = atob(header.slice(6)).split(":");
    if (u === user && p === pass) return NextResponse.next();
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Herond Dashboard"' },
  });
}

export const config = {
  // Run on pages, /data and /api; skip Next internals and static asset files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf)$).*)"],
};
