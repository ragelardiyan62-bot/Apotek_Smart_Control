// lib/notifikasi.ts — Logika generate notifikasi
import { prisma } from "./prisma";

/**
 * Generate notifikasi harian — dipanggil saat halaman dibuka (polling)
 * Notifikasi dibuat setiap hari selama kondisi masih aktif
 */
export async function generateDailyNotifications() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Get all notifications generated today to prevent duplicates for specific conditions
  const existingToday = await prisma.notifikasi.findMany({
    where: {
      createdAt: { gte: today },
    },
    select: {
      tipe: true,
      obatId: true,
      batchId: true,
    },
  });

  const notifications = [];

  // 1. STOK_KRITIS: stokSaatIni <= stokMinimum
  const stokKritisObat = await prisma.$queryRaw<
    Array<{ id: string; nama: string; stokSaatIni: number; stokMinimum: number }>
  >`
    SELECT id, nama, "stokSaatIni", "stokMinimum" 
    FROM "Obat" 
    WHERE aktif = true AND "stokSaatIni" <= "stokMinimum"
  `;

  for (const obat of stokKritisObat) {
    notifications.push({
      obatId: obat.id,
      tipe: "STOK_KRITIS" as const,
      pesan: `Stok Kritis: ${obat.nama} — tersisa ${obat.stokSaatIni} unit (minimum: ${obat.stokMinimum})`,
    });
  }

  // 2. ROP_TERCAPAI: stokSaatIni <= ROP (from latest prediction)
  const obatWithPrediksi = await prisma.obat.findMany({
    where: { aktif: true },
    select: {
      id: true,
      nama: true,
      stokSaatIni: true,
      stokMinimum: true,
      prediksiStok: {
        orderBy: { tanggalHitung: "desc" },
        take: 1,
        select: { reorderPoint: true },
      },
    },
  });

  for (const obat of obatWithPrediksi) {
    const latestPrediksi = obat.prediksiStok[0];
    if (
      latestPrediksi &&
      obat.stokSaatIni <= latestPrediksi.reorderPoint &&
      obat.stokSaatIni > obat.stokMinimum // Don't duplicate with STOK_KRITIS
    ) {
      notifications.push({
        obatId: obat.id,
        tipe: "ROP_TERCAPAI" as const,
        pesan: `Reorder Point: ${obat.nama} mencapai batas ROP (stok: ${obat.stokSaatIni}, ROP: ${latestPrediksi.reorderPoint})`,
      });
    }
  }

  // 3. MENDEKATI_KADALUARSA: batch.tanggalKadaluarsa <= today + 30 hari
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const nearExpiryBatches = await prisma.batchObat.findMany({
    where: {
      tanggalKadaluarsa: { lte: thirtyDaysFromNow },
      jumlahSisa: { gt: 0 },
    },
    include: {
      obat: { select: { nama: true } },
    },
  });

  for (const batch of nearExpiryBatches) {
    const daysLeft = Math.ceil(
      (batch.tanggalKadaluarsa.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    notifications.push({
      obatId: batch.obatId,
      batchId: batch.id,
      tipe: "MENDEKATI_KADALUARSA" as const,
      pesan: `Batch ${batch.noBatch} (${batch.obat.nama}) akan kadaluarsa dalam ${daysLeft} hari — sisa ${batch.jumlahSisa} unit`,
    });
  }

  // Insert only notifications that have not been created today
  const newNotifications = notifications.filter(
    (n) =>
      !existingToday.some(
        (e) =>
          e.tipe === n.tipe &&
          e.obatId === n.obatId &&
          (e.batchId === null || e.batchId === undefined ? null : e.batchId) === (n.batchId || null)
      )
  );

  if (newNotifications.length > 0) {
    await prisma.notifikasi.createMany({
      data: newNotifications,
    });
  }

  return newNotifications.length;
}
