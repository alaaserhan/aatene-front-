import { NextRequest, NextResponse } from "next/server";

/**
 * Same-origin download for backend media. The R2 bucket that stores user photos
 * sends no CORS headers, so the browser cannot fetch the bytes itself, and image
 * optimisation is off, so `/_next/image` is not available either.
 *
 * Only https URLs on the media hosts below are fetched, only images are passed
 * through, and the size is capped, so this cannot serve as an open proxy.
 */
const ALLOWED_HOSTS = [/\.r2\.dev$/, /^res\.cloudinary\.com$/, /^backend\.aatene\.com$/, /^test\.aatene\.com$/];
const MAX_BYTES = 15 * 1024 * 1024;

function apiHost(): string | null {
  try {
    return process.env.NEXT_PUBLIC_BASE_URL ? new URL(process.env.NEXT_PUBLIC_BASE_URL).host : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url");
  let target: URL;
  try {
    target = new URL(raw ?? "");
  } catch {
    return NextResponse.json({ message: "Invalid url" }, { status: 400 });
  }
  const allowed = target.protocol === "https:" && !target.username && !target.password
    && (ALLOWED_HOSTS.some((host) => host.test(target.hostname)) || target.host === apiHost());
  if (!allowed) return NextResponse.json({ message: "Host not allowed" }, { status: 400 });

  const upstream = await fetch(target, { redirect: "error", cache: "no-store" }).catch(() => null);
  const type = upstream?.headers.get("content-type") ?? "";
  if (!upstream?.ok || !type.startsWith("image/")) return NextResponse.json({ message: "Image not available" }, { status: 502 });
  if (Number(upstream.headers.get("content-length") ?? 0) > MAX_BYTES) return NextResponse.json({ message: "Image too large" }, { status: 413 });

  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return NextResponse.json({ message: "Image too large" }, { status: 413 });
  return new NextResponse(body, {
    headers: { "Content-Type": type, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}
