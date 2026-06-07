// app/api/transaksi/route.ts — Simulasi Transaksi Penjualan Obat
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { recalculateForObat } from "@/lib/forecasting";

const transaksiItemSchema = z.object({
  obatId: z.string().min(1, "Obat wajib dipilih"),
  batchId: z.string().min(1, "Batch wajib dipilih"),
  jumlah: z.number().int().positive("Jumlah harus lebih dari 0"),
  hargaJual: z.number().nonnegative("Harga jual tidak boleh negatif").optional().default(0),
});

const transaksiSchema = z.object({
  namaPasien: z.string().optional().default("Umum"),
  catatan: z.string().optional(),
  items: z.array(transaksiItemSchema).min(1, "Minimal 1 item"),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const validated = transaksiSchema.parse(body);

    const obatIds: string[] = [];

    const result = await prisma.$transaction(async (tx) => {
      const riwayatList = [];

      for (const item of validated.items) {
        // 1. Cek batch masih ada dan cukup stok
        const batch = await tx.batchObat.findUnique({ where: { id: item.batchId } });
        if (!batch) throw new Error(`Batch tidak ditemukan`);
        if (batch.jumlahSisa < item.jumlah) {
          throw new Error(`Stok batch tidak mencukupi. Sisa: ${batch.jumlahSisa}, diminta: ${item.jumlah}`);
        }

        // 2. Kurangi stok batch
        await tx.batchObat.update({
          where: { id: item.batchId },
          data: { jumlahSisa: { decrement: item.jumlah } },
        });

        // 3. Ambil stok obat saat ini
        const obat = await tx.obat.findUnique({
          where: { id: item.obatId },
          select: { stokSaatIni: true },
        });
        const stokSebelum = obat?.stokSaatIni || 0;

        // 4. Kurangi stokSaatIni obat
        await tx.obat.update({
          where: { id: item.obatId },
          data: { stokSaatIni: { decrement: item.jumlah } },
        });

        // 5. Catat RiwayatStok (tipe: KELUAR)
        const riwayat = await tx.riwayatStok.create({
          data: {
            obatId: item.obatId,
            batchId: item.batchId,
            tipe: "KELUAR",
            jumlah: item.jumlah,
            stokSebelum,
            stokSesudah: stokSebelum - item.jumlah,
            keterangan: `Penjualan${validated.namaPasien ? ` - ${validated.namaPasien}` : ""}${validated.catatan ? ` | ${validated.catatan}` : ""}`,
          },
        });

        riwayatList.push(riwayat);
        obatIds.push(item.obatId);
      }

      return riwayatList;
    });

    // Recalculate prediksi untuk setiap obat yang terlibat (di luar transaksi)
    const uniqueObatIds = [...new Set(obatIds)];
    for (const obatId of uniqueObatIds) {
      try {
        await recalculateForObat(obatId);
      } catch (e) {
        console.error("Recalculate error:", e);
      }
    }

    return NextResponse.json({ success: true, riwayat: result }, { status: 201 });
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

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const riwayat = await prisma.riwayatStok.findMany({
      where: {
        tipe: "KELUAR",
      },
      include: {
        obat: {
          select: {
            nama: true,
            kode: true,
            satuan: true,
            hargaBeli: true,
            kategori: true,
          },
        },
        batch: {
          select: {
            noBatch: true,
          },
        },
      },
      orderBy: {
        tanggal: "desc",
      },
    });

    return NextResponse.json(riwayat);
  } catch (error) {
    console.error("Fetch riwayat transaksi error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

