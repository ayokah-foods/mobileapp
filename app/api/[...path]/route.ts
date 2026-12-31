import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2"
).replace(/\/+$/, "");

function rewriteSetCookie(cookie: string, request: NextRequest): string {
  const isLocalhost =
    request.nextUrl.hostname === "localhost" ||
    request.nextUrl.hostname === "127.0.0.1";

  let rewritten = cookie
    .replace(/;\s*Domain=[^;]+/gi, "")
    .replace(
      /;\s*Path=\/v2\/auth\/refresh-token/gi,
      "; Path=/api/auth/refresh-token",
    )
    .replace(/;\s*Path=\/v2(?:\/[^;]*)?/gi, "; Path=/api")
    .replace(/;\s*SameSite=None/gi, "; SameSite=Lax");

  if (isLocalhost) {
    rewritten = rewritten.replace(/;\s*Secure/gi, "");
  }

  return rewritten;
}

async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/^\/api\/?/, "");
  const targetUrl = new URL(`${API_BASE_URL}/${path}`);
  targetUrl.search = request.nextUrl.search;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body:
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await request.arrayBuffer(),
    redirect: "manual",
  });

  const responseHeaders = new Headers(response.headers);
  if (
    request.nextUrl.pathname.startsWith("/api/listings/bulk-upload/")
  ) {
    responseHeaders.set("Cache-Control", "no-store");
  }
  responseHeaders.delete("set-cookie");
  const cookies = response.headers.getSetCookie?.() ?? [];
  for (const cookie of cookies) {
    responseHeaders.append(
      "set-cookie",
      rewriteSetCookie(cookie, request),
    );
  }

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
