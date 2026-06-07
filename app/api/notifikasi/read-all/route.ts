// app/api/notifikasi/read-all/route.ts — Mark all as read
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.notifikasi.updateMany({
    where: { isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ message: "Semua notifikasi ditandai dibaca" });
}
