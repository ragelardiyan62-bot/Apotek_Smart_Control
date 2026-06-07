// app/api/stok/riwayat/route.ts — Riwayat pergerakan stok
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const obatId = searchParams.get("obatId");
  const tipe = searchParams.get("tipe");
  const dari = searchParams.get("dari");
  const sampai = searchParams.get("sampai");

  const where: Record<string, unknown> = {};
  if (obatId) where.obatId = obatId;
  if (tipe) where.tipe = tipe;
  if (dari || sampai) {
    where.tanggal = {};
    if (dari) (where.tanggal as Record<string, unknown>).gte = new Date(dari);
    if (sampai) (where.tanggal as Record<string, unknown>).lte = new Date(sampai);
  }

  const riwayat = await prisma.riwayatStok.findMany({
    where,
    include: {
      obat: { select: { nama: true, kode: true, satuan: true } },
      batch: { select: { noBatch: true } },
    },
    orderBy: { tanggal: "desc" },
    take: 100,
  });

  return NextResponse.json(riwayat);
}
