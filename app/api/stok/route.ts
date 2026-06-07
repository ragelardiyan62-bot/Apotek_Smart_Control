// app/api/stok/route.ts — List stok semua obat + prediksi terbaru
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const obat = await prisma.obat.findMany({
    where: { aktif: true },
    include: {
      prediksiStok: { orderBy: { tanggalHitung: "desc" }, take: 1 },
      batches: { where: { jumlahSisa: { gt: 0 } }, orderBy: { tanggalKadaluarsa: "asc" } },
    },
    orderBy: { nama: "asc" },
  });

  const result = obat.map((o) => {
    const p = o.prediksiStok[0];
    let status = "AMAN";
    if (o.stokSaatIni <= o.stokMinimum) status = "KRITIS";
    else if (p && o.stokSaatIni <= p.reorderPoint) status = "ROP";

    return {
      id: o.id, kode: o.kode, nama: o.nama, kategori: o.kategori, satuan: o.satuan,
      stokSaatIni: o.stokSaatIni, stokMinimum: o.stokMinimum,
      safetyStock: p?.safetyStock || 0, reorderPoint: p?.reorderPoint || 0,
      rekomendasiOrder: p?.rekomendasiOrder || 0,
      avgDemand: p ? Number(p.rataPermintaanHarian) : 0,
      status, batches: o.batches,
    };
  });

  return NextResponse.json(result);
}
