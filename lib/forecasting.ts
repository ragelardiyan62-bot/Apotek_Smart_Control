// lib/forecasting.ts — Logika kalkulasi ROP, Safety Stock
import { prisma } from "./prisma";

const DEFAULT_PERIOD_DAYS = 90; // 1 kuartal

interface ForecastResult {
  avgDemand: number;
  safetyStock: number;
  reorderPoint: number;
  rekomendasiOrder: number;
}

/**
 * Menghitung prediksi stok untuk satu obat berdasarkan data 90 hari terakhir
 */
export async function calculateForecast(
  obatId: string,
  periodDays: number = DEFAULT_PERIOD_DAYS
): Promise<ForecastResult> {
  const obat = await prisma.obat.findUnique({
    where: { id: obatId },
    select: { leadTimeDays: true, stokSaatIni: true },
  });

  if (!obat) throw new Error("Obat tidak ditemukan");

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - periodDays);

  // Get all KELUAR movements in the period
  const keluarData = await prisma.riwayatStok.findMany({
    where: {
      obatId,
      tipe: "KELUAR",
      tanggal: { gte: startDate },
    },
    select: { jumlah: true, tanggal: true },
  });

  const totalKeluar = keluarData.reduce((sum, r) => sum + r.jumlah, 0);

  // 1. Rata-rata permintaan harian
  const avgDemand = periodDays > 0 ? totalKeluar / periodDays : 0;

  // 2. Safety Stock
  let safetyStock: number;

  if (keluarData.length > 1) {
    // Hitung max demand harian
    const dailyDemands: Record<string, number> = {};
    keluarData.forEach((r) => {
      const dateKey = new Date(r.tanggal).toISOString().split("T")[0];
      dailyDemands[dateKey] = (dailyDemands[dateKey] || 0) + r.jumlah;
    });

    const demands = Object.values(dailyDemands);
    const maxDemandHarian = Math.max(...demands, 0);

    // safetyStock = (maxDemand - avgDemand) * leadTime
    safetyStock = Math.ceil(
      (maxDemandHarian - avgDemand) * obat.leadTimeDays
    );

    // Minimum safety stock: 50% buffer
    if (safetyStock <= 0) {
      safetyStock = Math.ceil(avgDemand * obat.leadTimeDays * 0.5);
    }
  } else {
    // Fallback: 50% buffer
    safetyStock = Math.ceil(avgDemand * obat.leadTimeDays * 0.5);
  }

  // 3. Reorder Point (ROP)
  const reorderPoint = Math.ceil(avgDemand * obat.leadTimeDays) + safetyStock;

  // 4. Rekomendasi Order — Order-Up-To Level
  // Formula: avg × (Lead Time + Review Period) + Safety Stock − Stok Saat Ini
  // Review period = 7 hari (siklus review mingguan, standar apotek)
  const REVIEW_PERIOD = 7;
  const orderUpToLevel = Math.ceil(
    avgDemand * (obat.leadTimeDays + REVIEW_PERIOD)
  ) + safetyStock;
  const rekomendasiOrder = Math.max(0, orderUpToLevel - obat.stokSaatIni);

  return {
    avgDemand: Number(avgDemand.toFixed(4)),
    safetyStock: Math.max(safetyStock, 0),
    reorderPoint: Math.max(reorderPoint, 0),
    rekomendasiOrder: Math.max(rekomendasiOrder, 0),
  };
}

/**
 * Recalculate dan simpan prediksi untuk satu obat
 */
export async function recalculateForObat(obatId: string) {
  const result = await calculateForecast(obatId);

  await prisma.prediksiStok.create({
    data: {
      obatId,
      periodeHariHitung: DEFAULT_PERIOD_DAYS,
      rataPermintaanHarian: result.avgDemand,
      safetyStock: result.safetyStock,
      reorderPoint: result.reorderPoint,
      rekomendasiOrder: result.rekomendasiOrder,
    },
  });

  return result;
}

/**
 * Recalculate prediksi untuk SEMUA obat aktif
 */
export async function recalculateAll() {
  const obatList = await prisma.obat.findMany({
    where: { aktif: true },
    select: { id: true },
  });

  const results = [];
  for (const obat of obatList) {
    const result = await recalculateForObat(obat.id);
    results.push({ obatId: obat.id, ...result });
  }

  return results;
}
