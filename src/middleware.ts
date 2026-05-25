import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Auth disabled for now — login skipped. Re-enable by restoring auth middleware below.
// import { auth } from "@/auth";
//
// export default auth((req) => {
//   const { pathname } = req.nextUrl;
//   const isLoggedIn = !!req.auth;
//   const isAuthRoute = pathname.startsWith("/api/auth");
//   const isLoginPage = pathname === "/login";
//   if (isAuthRoute) return NextResponse.next();
//   if (isLoginPage) {
//     if (isLoggedIn) return NextResponse.redirect(new URL("/", req.url));
//     return NextResponse.next();
//   }
//   if (!isLoggedIn) {
//     const loginUrl = new URL("/login", req.url);
//     loginUrl.searchParams.set("callbackUrl", pathname);
//     return NextResponse.redirect(loginUrl);
//   }
//   return NextResponse.next();
// });

export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
