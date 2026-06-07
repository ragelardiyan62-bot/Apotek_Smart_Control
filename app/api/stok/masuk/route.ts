// app/api/stok/masuk/route.ts — Input Stok Masuk
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stokMasukSchema } from "@/lib/validations/stok";
import { recalculateForObat } from "@/lib/forecasting";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const validated = stokMasukSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create or find batch
      const batch = await tx.batchObat.create({
        data: {
          obatId: validated.obatId,
          noBatch: validated.noBatch,
          tanggalKadaluarsa: new Date(validated.tanggalKadaluarsa),
          jumlahAwal: validated.jumlah,
          jumlahSisa: validated.jumlah,
        },
      });

      // 2. Create StokMasuk record
      const stokMasuk = await tx.stokMasuk.create({
        data: {
          obatId: validated.obatId,
          supplierId: validated.supplierId,
          userId: session.user.id,
          batchId: batch.id,
          jumlah: validated.jumlah,
          hargaBeli: validated.hargaBeli,
          tanggal: validated.tanggal ? new Date(validated.tanggal) : new Date(),
          keterangan: validated.keterangan,
        },
      });

      // 3. Get current stok
      const obat = await tx.obat.findUnique({
        where: { id: validated.obatId },
        select: { stokSaatIni: true },
      });
      const stokSebelum = obat?.stokSaatIni || 0;

      // 4. Update stokSaatIni
      await tx.obat.update({
        where: { id: validated.obatId },
        data: { stokSaatIni: { increment: validated.jumlah } },
      });

      // 5. Create RiwayatStok
      await tx.riwayatStok.create({
        data: {
          obatId: validated.obatId,
          batchId: batch.id,
          tipe: "MASUK",
          jumlah: validated.jumlah,
          stokSebelum,
          stokSesudah: stokSebelum + validated.jumlah,
          referensiId: stokMasuk.id,
          keterangan: validated.keterangan,
        },
      });

      return stokMasuk;
    });

    // 6. Recalculate prediction (outside transaction)
    try {
      await recalculateForObat(validated.obatId);
    } catch (e) {
      console.error("Recalculate error:", e);
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Validasi gagal", details: error }, { status: 400 });
    }
    console.error("Stok masuk error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
