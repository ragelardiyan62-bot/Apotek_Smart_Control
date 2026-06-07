// app/api/dashboard/route.ts — Dashboard API
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Total obat aktif
    const totalObat = await prisma.obat.count({ where: { aktif: true } });

    // Use raw query for stok kritis count (comparing two columns)
    const stokKritisResult = await prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*) as count FROM "Obat" WHERE aktif = true AND "stokSaatIni" <= "stokMinimum"
    `;
    const stokKritisNum = Number(stokKritisResult[0]?.count || 0);

    // Near expiry batches (within 30 days)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const nearExpiryCount = await prisma.batchObat.count({
      where: {
        tanggalKadaluarsa: { lte: thirtyDaysFromNow },
        jumlahSisa: { gt: 0 },
      },
    });

    // Safety stock coverage
    const allObat = await prisma.obat.findMany({
      where: { aktif: true },
      select: { stokSaatIni: true, stokMinimum: true },
    });
    const safeObat = allObat.filter((o) => o.stokSaatIni > o.stokMinimum).length;
    const safetyPercentage =
      allObat.length > 0 ? Math.round((safeObat / allObat.length) * 100) : 100;

    // Chart data — last 7 days stock movement
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const riwayat = await prisma.riwayatStok.findMany({
      where: { tanggal: { gte: sevenDaysAgo } },
      select: { tipe: true, jumlah: true, tanggal: true },
    });

    const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const dayRiwayat = riwayat.filter((r) => {
        const rDate = new Date(r.tanggal);
        return rDate >= dayStart && rDate <= dayEnd;
      });

      chartData.push({
        name: dayNames[dayStart.getDay()],
        masuk: dayRiwayat
          .filter((r) => r.tipe === "MASUK")
          .reduce((sum, r) => sum + r.jumlah, 0),
        keluar: dayRiwayat
          .filter((r) => r.tipe === "KELUAR" || r.tipe === "ADJUSTMENT")
          .reduce((sum, r) => sum + r.jumlah, 0),
      });
    }

    // Recent notifications
    const notifikasi = await prisma.notifikasi.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { obat: { select: { nama: true } } },
    });

    // Critical stock list
    const stokKritis = await prisma.$queryRaw<
      Array<{
        id: string;
        kode: string;
        nama: string;
        kategori: string;
        stokSaatIni: number;
        stokMinimum: number;
      }>
    >`
      SELECT id, kode, nama, kategori, "stokSaatIni", "stokMinimum"
      FROM "Obat"
      WHERE aktif = true AND "stokSaatIni" <= "stokMinimum"
      ORDER BY "stokSaatIni" ASC
      LIMIT 10
    `;
    const stokKritisWithStatus = stokKritis.map((obat) => ({
      ...obat,
      status: "KRITIS",
    }));

    return NextResponse.json({
      stats: {
        totalObat,
        stokKritis: stokKritisNum,
        nearExpiry: nearExpiryCount,
        safetyPercentage,
      },
      chartData,
      notifikasi,
      stokKritis: stokKritisWithStatus,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
