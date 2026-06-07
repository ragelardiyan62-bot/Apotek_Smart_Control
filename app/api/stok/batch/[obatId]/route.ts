// app/api/stok/batch/[obatId]/route.ts — List batch aktif per obat
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ obatId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { obatId } = await params;

  const batches = await prisma.batchObat.findMany({
    where: { obatId, jumlahSisa: { gt: 0 } },
    orderBy: { tanggalKadaluarsa: "asc" },
  });

  return NextResponse.json(batches);
}
