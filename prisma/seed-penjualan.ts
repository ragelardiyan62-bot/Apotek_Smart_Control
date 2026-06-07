// prisma/seed-penjualan.ts — Data dummy penjualan 7 hari terakhir
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🛒 Seeding data penjualan 7 hari terakhir...\n");

  // Ambil semua obat yang aktif
  const obatList = await prisma.obat.findMany({
    where: { aktif: true },
    include: {
      batches: {
        where: { jumlahSisa: { gt: 0 } },
        orderBy: { tanggalKadaluarsa: "asc" }, // FEFO: First Expired, First Out
      },
    },
  });

  if (obatList.length === 0) {
    console.log("❌ Tidak ada data obat. Jalankan seed utama dulu: npm run db:seed");
    return;
  }

  console.log(`📦 Ditemukan ${obatList.length} obat aktif\n`);

  // Pola penjualan per obat (jumlah min-max per hari)
  const polaPenjualan: Record<string, { min: number; max: number; frekuensi: number }> = {
    Antibiotik: { min: 3, max: 12, frekuensi: 0.85 },
    Analgesik: { min: 8, max: 25, frekuensi: 0.95 },
    Antihistamin: { min: 2, max: 8, frekuensi: 0.7 },
    Antidiabetes: { min: 5, max: 15, frekuensi: 0.8 },
    "Obat Batuk": { min: 1, max: 5, frekuensi: 0.6 },
  };

  const defaultPola = { min: 2, max: 10, frekuensi: 0.75 };

  let totalTransaksi = 0;

  for (const obat of obatList) {
    const pola = polaPenjualan[obat.kategori] || defaultPola;
    let stokAwal = obat.stokSaatIni;

    console.log(`💊 ${obat.nama} (stok: ${stokAwal})`);

    for (let hari = 6; hari >= 0; hari--) {
      // Random: apakah ada penjualan hari ini?
      if (Math.random() > pola.frekuensi) continue;

      // Jumlah penjualan random
      const jumlah = Math.floor(Math.random() * (pola.max - pola.min + 1)) + pola.min;

      // Pastikan stok cukup
      if (stokAwal < jumlah) continue;

      // Tanggal penjualan
      const tanggal = new Date();
      tanggal.setDate(tanggal.getDate() - hari);
      // Jam random antara 08:00 - 21:00
      tanggal.setHours(8 + Math.floor(Math.random() * 13), Math.floor(Math.random() * 60), 0, 0);

      const stokSebelum = stokAwal;
      const stokSesudah = stokAwal - jumlah;

      // Ambil batch pertama yang tersedia (FEFO)
      const batch = obat.batches.length > 0 ? obat.batches[0] : null;

      await prisma.riwayatStok.create({
        data: {
          obatId: obat.id,
          batchId: batch?.id || null,
          tipe: "KELUAR",
          jumlah,
          stokSebelum,
          stokSesudah,
          keterangan: `Penjualan harian`,
          tanggal,
        },
      });

      // Update stok obat
      stokAwal = stokSesudah;

      // Update batch jika ada
      if (batch) {
        const newSisa = Math.max(0, batch.jumlahSisa - jumlah);
        await prisma.batchObat.update({
          where: { id: batch.id },
          data: { jumlahSisa: newSisa },
        });
        batch.jumlahSisa = newSisa;
      }

      totalTransaksi++;

      const hariLabel = hari === 0 ? "Hari ini" : `${hari} hari lalu`;
      console.log(`   📤 ${hariLabel}: ${jumlah} ${obat.satuan} (sisa: ${stokSesudah})`);
    }

    // Update stok akhir di tabel obat
    await prisma.obat.update({
      where: { id: obat.id },
      data: { stokSaatIni: stokAwal },
    });

    console.log(`   ✅ Stok akhir: ${stokAwal}\n`);
  }

  console.log(`\n🎉 Selesai! Total ${totalTransaksi} transaksi penjualan ditambahkan.`);
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
