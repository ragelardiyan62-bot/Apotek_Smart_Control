// app/api/notifikasi/route.ts — List & generate notifikasi
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDailyNotifications } from "@/lib/notifikasi";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Generate daily notifications (polling saat halaman dibuka)
  try { await generateDailyNotifications(); } catch (e) { console.error("Notif gen error:", e); }

  const notifikasi = await prisma.notifikasi.findMany({
    include: { obat: { select: { nama: true, kode: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const unreadCount = await prisma.notifikasi.count({ where: { isRead: false } });

  return NextResponse.json({ notifikasi, unreadCount });
}
