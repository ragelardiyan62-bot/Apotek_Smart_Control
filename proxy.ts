// proxy.ts — Route protection (renamed from middleware.ts for Next.js 16)
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export const proxy = withAuth(
  function proxy(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Admin-only routes
    const adminRoutes = [
      "/settings/users",
      "/pemesanan/buat",
      "/api/users",
    ];

    const isAdminRoute = adminRoutes.some((route) =>
      pathname === route || pathname.startsWith(route + "/")
    );

    if (isAdminRoute && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export default proxy;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/obat/:path*",
    "/supplier/:path*",
    "/stok/:path*",
    "/transaksi/:path*",
    "/pemesanan/:path*",
    "/notifikasi/:path*",
    "/laporan/:path*",
    "/settings/:path*",
    "/api/obat/:path*",
    "/api/supplier/:path*",
    "/api/stok/:path*",
    "/api/transaksi/:path*",
    "/api/prediksi/:path*",
    "/api/notifikasi/:path*",
    "/api/pemesanan/:path*",
    "/api/laporan/:path*",
    "/api/users/:path*",
  ],
};
