// app/api/obat/route.ts — List & Create Obat
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createObatSchema } from "@/lib/validations/obat";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const kategori = searchParams.get("kategori") || "";
  const status = searchParams.get("status") || "";

  const where: Record<string, unknown> = { aktif: true };

  if (search) {
    where.OR = [
      { nama: { contains: search, mode: "insensitive" } },
      { kode: { contains: search, mode: "insensitive" } },
    ];
  }

  if (kategori) {
    where.kategori = kategori;
  }

  const obat = await prisma.obat.findMany({
    where,
    include: {
      prediksiStok: {
        orderBy: { tanggalHitung: "desc" },
        take: 1,
      },
    },
    orderBy: { nama: "asc" },
  });

  // Add status based on stok and prediction
  const result = obat.map((o) => {
    const prediksi = o.prediksiStok[0];
    let stokStatus = "AMAN";
    if (o.stokSaatIni <= o.stokMinimum) stokStatus = "KRITIS";
    else if (prediksi && o.stokSaatIni <= prediksi.reorderPoint) stokStatus = "ROP";

    return { ...o, status: stokStatus };
  });

  // Filter by status if specified
  const filtered = status ? result.filter((o) => o.status === status) : result;

  return NextResponse.json(filtered);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = createObatSchema.parse(body);

    const existing = await prisma.obat.findUnique({
      where: { kode: validated.kode },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Kode obat sudah digunakan" },
        { status: 409 }
      );
    }

    const obat = await prisma.obat.create({ data: validated });
    return NextResponse.json(obat, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Validasi gagal", details: error }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
