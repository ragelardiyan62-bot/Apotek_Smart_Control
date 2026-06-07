// app/api/obat/[id]/route.ts — Detail, Update, Delete Obat
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateObatSchema } from "@/lib/validations/obat";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const obat = await prisma.obat.findUnique({
    where: { id },
    include: {
      batches: {
        where: { jumlahSisa: { gt: 0 } },
        orderBy: { tanggalKadaluarsa: "asc" },
      },
      prediksiStok: {
        orderBy: { tanggalHitung: "desc" },
        take: 5,
      },
    },
  });

  if (!obat) {
    return NextResponse.json({ error: "Obat tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json(obat);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const validated = updateObatSchema.parse(body);

    const obat = await prisma.obat.update({
      where: { id },
      data: validated,
    });

    return NextResponse.json(obat);
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Validasi gagal" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  // Soft delete
  await prisma.obat.update({
    where: { id },
    data: { aktif: false },
  });

  return NextResponse.json({ message: "Obat berhasil dinonaktifkan" });
}
