import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || "ansellapor_secret_key_123456",
);

const PUBLIC_FILE_RE =
  /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|map)$/i;

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  const { pathname } = request.nextUrl;

  const isPublicAsset =
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    PUBLIC_FILE_RE.test(pathname);

  if (isPublicAsset) {
    return NextResponse.next();
  }

  const isLoginRoute = pathname.startsWith("/login");

  // 1. Jika mencoba akses /login saat sudah punya session token yang valid
  if (isLoginRoute && token) {
    try {
      const { payload } = await jwtVerify(token, SECRET_KEY);

      const userRole = (
        typeof payload.role === "string" ? payload.role : ""
      ).toUpperCase();
      const redirectTarget = userRole === "ADMIN" ? "/admin" : "/dashboard";
      return NextResponse.redirect(new URL(redirectTarget, request.url));
    } catch {
      const response = NextResponse.next();
      response.cookies.delete("session");
      return response;
    }
  }

  // 2. Proteksi halaman selain /login
  if (!isLoginRoute) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    try {
      const { payload } = await jwtVerify(token, SECRET_KEY);

      const userRole = (
        typeof payload.role === "string" ? payload.role : ""
      ).toUpperCase();

      if (pathname.startsWith("/admin") && userRole !== "ADMIN") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }

      return NextResponse.next();
    } catch {
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete("session");
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|map)$).*)",
  ],
};
