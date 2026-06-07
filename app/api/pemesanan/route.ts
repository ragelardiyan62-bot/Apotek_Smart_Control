// app/api/pemesanan/route.ts — List & Create Pemesanan
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPemesananSchema } from "@/lib/validations/pemesanan";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pemesanan = await prisma.pemesanan.findMany({
    include: {
      supplier: { select: { nama: true } },
      user: { select: { nama: true } },
      detail: { include: { obat: { select: { nama: true, kode: true } } } },
    },
    orderBy: { tanggalPesan: "desc" },
  });

  return NextResponse.json(pemesanan);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const validated = createPemesananSchema.parse(body);

    const pemesanan = await prisma.pemesanan.create({
      data: {
        supplierId: validated.supplierId,
        userId: session.user.id,
        keterangan: validated.keterangan,
        detail: {
          create: validated.detail.map((d) => ({
            obatId: d.obatId,
            jumlahPesan: d.jumlahPesan,
            hargaSatuan: d.hargaSatuan,
          })),
        },
      },
      include: { detail: true },
    });

    return NextResponse.json(pemesanan, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Validasi gagal" }, { status: 400 });
    }
    console.error("Pemesanan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
