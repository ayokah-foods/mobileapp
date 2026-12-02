import { NextResponse, type NextRequest } from "next/server";

const DEFAULT_ADMIN_HOST = "admin.ayokah.co.uk";

function requestHost(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host
  )
    .split(",")[0]
    .trim()
    .toLowerCase()
    .split(":")[0];
}

export function proxy(request: NextRequest) {
  const adminHost = (
    process.env.ADMIN_APP_HOST?.trim() || DEFAULT_ADMIN_HOST
  ).toLowerCase();
  if (requestHost(request) !== adminHost) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return NextResponse.next();
  }

  const destination = request.nextUrl.clone();
  destination.pathname = `/admin${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|site.webmanifest|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|map|txt|woff2?)$).*)",
  ],
};
