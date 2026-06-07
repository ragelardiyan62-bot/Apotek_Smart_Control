// app/api/users/[id]/toggle/route.ts — Toggle user aktif/nonaktif
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });

  // Prevent disabling self
  if (user.id === session.user.id) return NextResponse.json({ error: "Tidak bisa menonaktifkan akun sendiri" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id },
    data: { aktif: !user.aktif },
    select: { id: true, aktif: true },
  });

  return NextResponse.json(updated);
}
