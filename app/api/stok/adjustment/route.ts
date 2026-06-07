// app/api/stok/adjustment/route.ts — Stock Adjustment (Keluar/Koreksi)
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stokAdjustmentSchema } from "@/lib/validations/stok";
import { recalculateForObat } from "@/lib/forecasting";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const validated = stokAdjustmentSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Check batch has enough stock
      const batch = await tx.batchObat.findUnique({
        where: { id: validated.batchId },
      });

      if (!batch) {
        throw new Error("Batch tidak ditemukan");
      }

      if (batch.jumlahSisa < validated.jumlah) {
        throw new Error(
          `Stok batch tidak mencukupi. Sisa: ${batch.jumlahSisa}, diminta: ${validated.jumlah}`
        );
      }

      // 2. Update batch jumlahSisa
      await tx.batchObat.update({
        where: { id: validated.batchId },
        data: { jumlahSisa: { decrement: validated.jumlah } },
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
        data: { stokSaatIni: { decrement: validated.jumlah } },
      });

      // 5. Create RiwayatStok
      const riwayat = await tx.riwayatStok.create({
        data: {
          obatId: validated.obatId,
          batchId: validated.batchId,
          tipe: validated.tipe,
          jumlah: validated.jumlah,
          stokSebelum,
          stokSesudah: stokSebelum - validated.jumlah,
          keterangan: validated.keterangan,
        },
      });

      return riwayat;
    });

    // Recalculate prediction
    try {
      await recalculateForObat(validated.obatId);
    } catch (e) {
      console.error("Recalculate error:", e);
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === "ZodError") {
        return NextResponse.json({ error: "Validasi gagal" }, { status: 400 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
