// prisma/seed-history.ts — Generate 1 bulan riwayat transaksi untuk demo
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("📊 Generating 1 bulan riwayat transaksi...\n");

  // Get all obat + their batches
  const obatList = await prisma.obat.findMany({
    include: { batches: { where: { jumlahSisa: { gt: 0 } } } },
  });

  if (obatList.length === 0) {
    console.log("❌ Tidak ada data obat. Jalankan seed utama dulu.");
    return;
  }

  // Get suppliers
  const suppliers = await prisma.supplier.findMany();
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) {
    console.log("❌ Tidak ada user admin.");
    return;
  }

  // Clear old riwayat & stok masuk (except seed data)
  await prisma.riwayatStok.deleteMany({});
  await prisma.stokMasuk.deleteMany({});
  await prisma.notifikasi.deleteMany({});
  console.log("🗑️  Cleared old riwayat, stok masuk, notifikasi");

  // Daily demand patterns per obat (realistic pharmacy patterns)
  const demandPatterns: Record<string, { min: number; max: number; weekendMultiplier: number }> = {
    "Paracetamol 500mg": { min: 8, max: 25, weekendMultiplier: 1.3 },
    "Amoxicillin 500mg": { min: 3, max: 12, weekendMultiplier: 0.8 },
    "Cetirizine 10mg": { min: 2, max: 8, weekendMultiplier: 1.1 },
    "Metformin 500mg": { min: 5, max: 15, weekendMultiplier: 0.7 },
    "OBH Combi Batuk Plus": { min: 1, max: 6, weekendMultiplier: 1.2 },
  };

  const defaultPattern = { min: 2, max: 10, weekendMultiplier: 1.0 };

  // Generate 30 days of history
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
    const date = new Date(today);
    date.setDate(date.getDate() - dayOffset);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const dayLabel = date.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });

    for (const obat of obatList) {
      const pattern = demandPatterns[obat.nama] || defaultPattern;
      const multiplier = isWeekend ? pattern.weekendMultiplier : 1;

      // --- KELUAR (Penjualan) ---
      // Random between min-max, adjusted for weekend
      const keluarQty = Math.max(1, Math.floor(
        (pattern.min + Math.random() * (pattern.max - pattern.min)) * multiplier
      ));

      // Simulate 1-3 transaksi keluar per hari
      const numTransactions = Math.floor(Math.random() * 3) + 1;
      let remainingKeluar = keluarQty;

      for (let t = 0; t < numTransactions && remainingKeluar > 0; t++) {
        const qty = t === numTransactions - 1
          ? remainingKeluar
          : Math.max(1, Math.floor(remainingKeluar * (0.3 + Math.random() * 0.5)));
        remainingKeluar -= qty;

        const txTime = new Date(date);
        txTime.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));

        const keteranganList = [
          "Penjualan langsung",
          "Resep dokter",
          "Pembelian rutin pelanggan",
          "Walk-in customer",
          "Resep klinik mitra",
        ];

        await prisma.riwayatStok.create({
          data: {
            obatId: obat.id,
            batchId: obat.batches.length > 0 ? obat.batches[0].id : null,
            tipe: "KELUAR",
            jumlah: qty,
            stokSebelum: obat.stokSaatIni + qty,
            stokSesudah: obat.stokSaatIni,
            keterangan: keteranganList[Math.floor(Math.random() * keteranganList.length)],
            tanggal: txTime,
          },
        });
      }

      // --- MASUK (Restocking) --- 
      // Simulate restocking every ~7-10 days
      if (dayOffset % (7 + Math.floor(Math.random() * 4)) === 0 && dayOffset > 0) {
        const restockQty = Math.floor((pattern.max * 7) + Math.random() * 50);
        const supplier = suppliers[Math.floor(Math.random() * suppliers.length)];
        const restockTime = new Date(date);
        restockTime.setHours(9, Math.floor(Math.random() * 30));

        // Create batch for restock
        const expDate = new Date(date);
        expDate.setMonth(expDate.getMonth() + 6 + Math.floor(Math.random() * 18)); // 6-24 months from now
        const batchNo = `BT-${obat.kode.split("-")[0]}-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;

        const batch = await prisma.batchObat.create({
          data: {
            obatId: obat.id,
            noBatch: `${batchNo}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
            tanggalKadaluarsa: expDate,
            jumlahAwal: restockQty,
            jumlahSisa: restockQty,
          },
        });

        // Stok masuk record
        await prisma.stokMasuk.create({
          data: {
            obatId: obat.id,
            supplierId: supplier.id,
            userId: admin.id,
            batchId: batch.id,
            jumlah: restockQty,
            hargaBeli: obat.hargaBeli,
            tanggal: restockTime,
          },
        });

        // Riwayat masuk
        await prisma.riwayatStok.create({
          data: {
            obatId: obat.id,
            batchId: batch.id,
            tipe: "MASUK",
            jumlah: restockQty,
            stokSebelum: obat.stokSaatIni,
            stokSesudah: obat.stokSaatIni + restockQty,
            keterangan: `Restok dari ${supplier.nama}`,
            tanggal: restockTime,
          },
        });
      }

      // --- ADJUSTMENT (occasional) ---
      // ~5% chance per day per obat
      if (Math.random() < 0.05) {
        const adjQty = Math.floor(Math.random() * 5) + 1;
        const adjTime = new Date(date);
        adjTime.setHours(17, Math.floor(Math.random() * 60));

        const adjReasons = [
          "Koreksi stok fisik",
          "Obat rusak/pecah",
          "Retur expired",
          "Stock opname",
          "Sampel untuk klinik",
        ];

        await prisma.riwayatStok.create({
          data: {
            obatId: obat.id,
            tipe: "ADJUSTMENT",
            jumlah: adjQty,
            stokSebelum: obat.stokSaatIni + adjQty,
            stokSesudah: obat.stokSaatIni,
            keterangan: adjReasons[Math.floor(Math.random() * adjReasons.length)],
            tanggal: adjTime,
          },
        });
      }
    }

    if (dayOffset % 5 === 0) {
      console.log(`  📅 ${dayLabel} — riwayat created`);
    }
  }

  // Update actual stok based on all riwayat
  console.log("\n📦 Recalculating actual stock levels...");
  for (const obat of obatList) {
    const totalMasuk = await prisma.riwayatStok.aggregate({
      where: { obatId: obat.id, tipe: "MASUK" },
      _sum: { jumlah: true },
    });
    const totalKeluar = await prisma.riwayatStok.aggregate({
      where: { obatId: obat.id, tipe: { in: ["KELUAR", "ADJUSTMENT"] } },
      _sum: { jumlah: true },
    });

    const finalStok = Math.max(0, (totalMasuk._sum.jumlah || 0) - (totalKeluar._sum.jumlah || 0));

    await prisma.obat.update({
      where: { id: obat.id },
      data: { stokSaatIni: finalStok },
    });

    console.log(`  💊 ${obat.nama}: ${finalStok} unit`);
  }

  // Generate notifikasi
  console.log("\n🔔 Generating notifications...");
  const updatedObat = await prisma.obat.findMany({
    include: { batches: { where: { jumlahSisa: { gt: 0 } } } },
  });

  for (const obat of updatedObat) {
    if (obat.stokSaatIni <= obat.stokMinimum) {
      await prisma.notifikasi.create({
        data: {
          obatId: obat.id,
          tipe: "STOK_KRITIS",
          pesan: `Stok Kritis: ${obat.nama} — tersisa ${obat.stokSaatIni} unit (minimum: ${obat.stokMinimum})`,
        },
      });
    }

    for (const batch of obat.batches) {
      const daysLeft = Math.ceil((batch.tanggalKadaluarsa.getTime() - Date.now()) / 86400000);
      if (daysLeft <= 30 && daysLeft > 0) {
        await prisma.notifikasi.create({
          data: {
            obatId: obat.id,
            tipe: "MENDEKATI_KADALUARSA",
            pesan: `Batch ${batch.noBatch} (${obat.nama}) akan kadaluarsa dalam ${daysLeft} hari`,
          },
        });
      }
    }
  }

  // Create sample pemesanan
  console.log("\n📋 Creating sample pemesanan...");
  const kritisObat = updatedObat.filter(o => o.stokSaatIni <= o.stokMinimum);
  if (kritisObat.length > 0 && suppliers.length > 0) {
    // PO 1 - Diterima (2 minggu lalu)
    const po1Date = new Date();
    po1Date.setDate(po1Date.getDate() - 14);
    await prisma.pemesanan.create({
      data: {
        supplierId: suppliers[0].id,
        userId: admin.id,
        status: "DITERIMA",
        tanggalPesan: po1Date,
        tanggalDiterima: new Date(po1Date.getTime() + 3 * 86400000),
        keterangan: "Restok rutin bulanan",
        detail: {
          create: kritisObat.slice(0, 2).map(o => ({
            obatId: o.id,
            jumlahPesan: o.stokMinimum * 2,
            hargaSatuan: o.hargaBeli,
          })),
        },
      },
    });

    // PO 2 - Dikirim (3 hari lalu)
    const po2Date = new Date();
    po2Date.setDate(po2Date.getDate() - 3);
    await prisma.pemesanan.create({
      data: {
        supplierId: suppliers.length > 1 ? suppliers[1].id : suppliers[0].id,
        userId: admin.id,
        status: "DIKIRIM",
        tanggalPesan: po2Date,
        keterangan: "Pemesanan darurat stok kritis",
        detail: {
          create: kritisObat.slice(0, 3).map(o => ({
            obatId: o.id,
            jumlahPesan: Math.max(50, o.stokMinimum),
            hargaSatuan: o.hargaBeli,
          })),
        },
      },
    });

    // PO 3 - Menunggu (hari ini)
    await prisma.pemesanan.create({
      data: {
        supplierId: suppliers[0].id,
        userId: admin.id,
        status: "MENUNGGU",
        keterangan: "Persiapan stok bulan depan",
        detail: {
          create: obatList.slice(0, 4).map(o => ({
            obatId: o.id,
            jumlahPesan: o.stokMinimum * 3,
            hargaSatuan: o.hargaBeli,
          })),
        },
      },
    });

    console.log("  ✅ 3 pemesanan contoh created (DITERIMA, DIKIRIM, MENUNGGU)");
  }

  console.log("\n🎉 Data dummy 1 bulan berhasil di-generate!");
  console.log("📊 Dashboard, chart, dan laporan sekarang lebih real.");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
