// prisma/seed.ts — Data awal
import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ─── Users ──────────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin123", 10);
  const apotekerPassword = await bcrypt.hash("apoteker123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@apotek.com" },
    update: {},
    create: {
      nama: "Administrator",
      email: "admin@apotek.com",
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  const apoteker = await prisma.user.upsert({
    where: { email: "apoteker@apotek.com" },
    update: {},
    create: {
      nama: "Siti Rahmawati",
      email: "apoteker@apotek.com",
      password: apotekerPassword,
      role: Role.APOTEKER,
    },
  });

  console.log("✅ Users created:", admin.email, apoteker.email);

  // ─── Suppliers ──────────────────────────────────────────
  const supplier1 = await prisma.supplier.create({
    data: {
      nama: "PT Kimia Farma Tbk",
      kontak: "021-4287-1234",
      email: "order@kimiafarma.co.id",
      alamat: "Jl. Veteran No. 9, Jakarta Pusat",
      leadTimeDefault: 3,
    },
  });

  const supplier2 = await prisma.supplier.create({
    data: {
      nama: "PT Kalbe Farma Tbk",
      kontak: "021-4287-5678",
      email: "supply@kalbe.co.id",
      alamat: "Jl. Let. Jend. Suprapto Kav. 4, Jakarta",
      leadTimeDefault: 5,
    },
  });

  console.log("✅ Suppliers created:", supplier1.nama, supplier2.nama);

  // ─── Obat ───────────────────────────────────────────────
  const obatList = [
    {
      kode: "AMX-001",
      nama: "Amoxicillin 500mg",
      kategori: "Antibiotik",
      satuan: "Kapsul",
      hargaBeli: 1500,
      stokMinimum: 50,
      leadTimeDays: 3,
    },
    {
      kode: "PCT-002",
      nama: "Paracetamol 500mg",
      kategori: "Analgesik",
      satuan: "Tablet",
      hargaBeli: 800,
      stokMinimum: 100,
      leadTimeDays: 2,
    },
    {
      kode: "CTZ-003",
      nama: "Cetirizine 10mg",
      kategori: "Antihistamin",
      satuan: "Tablet",
      hargaBeli: 2000,
      stokMinimum: 30,
      leadTimeDays: 4,
    },
    {
      kode: "MET-004",
      nama: "Metformin 500mg",
      kategori: "Antidiabetes",
      satuan: "Tablet",
      hargaBeli: 1200,
      stokMinimum: 60,
      leadTimeDays: 5,
    },
    {
      kode: "OBH-005",
      nama: "OBH Combi Batuk Plus",
      kategori: "Obat Batuk",
      satuan: "Botol",
      hargaBeli: 15000,
      stokMinimum: 20,
      leadTimeDays: 3,
    },
  ];

  const createdObat = [];

  for (const obat of obatList) {
    const created = await prisma.obat.create({
      data: obat,
    });
    createdObat.push(created);
  }

  console.log("✅ Obat created:", createdObat.map((o) => o.nama).join(", "));

  // ─── Batch Obat + Stok Masuk + Riwayat ─────────────────
  const now = new Date();
  const threeMonthsLater = new Date(now);
  threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);
  const sixMonthsLater = new Date(now);
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
  const oneYearLater = new Date(now);
  oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
  const twentyDaysLater = new Date(now);
  twentyDaysLater.setDate(twentyDaysLater.getDate() + 20);

  const batchData = [
    { obatIdx: 0, noBatch: "BT-AMX-2026A", expiry: oneYearLater, qty: 8, suppIdx: 0 },
    { obatIdx: 1, noBatch: "BT-PCT-2026A", expiry: sixMonthsLater, qty: 200, suppIdx: 0 },
    { obatIdx: 1, noBatch: "BT-PCT-2026B", expiry: twentyDaysLater, qty: 30, suppIdx: 1 },
    { obatIdx: 2, noBatch: "BT-CTZ-2026A", expiry: threeMonthsLater, qty: 15, suppIdx: 1 },
    { obatIdx: 3, noBatch: "BT-MET-2026A", expiry: oneYearLater, qty: 150, suppIdx: 0 },
    { obatIdx: 4, noBatch: "BT-OBH-2026A", expiry: sixMonthsLater, qty: 5, suppIdx: 1 },
  ];

  const suppliers = [supplier1, supplier2];

  for (const bd of batchData) {
    const obat = createdObat[bd.obatIdx];
    const supplier = suppliers[bd.suppIdx];

    // Create batch
    const batch = await prisma.batchObat.create({
      data: {
        obatId: obat.id,
        noBatch: bd.noBatch,
        tanggalKadaluarsa: bd.expiry,
        jumlahAwal: bd.qty,
        jumlahSisa: bd.qty,
      },
    });

    // Create stok masuk
    await prisma.stokMasuk.create({
      data: {
        obatId: obat.id,
        supplierId: supplier.id,
        userId: admin.id,
        batchId: batch.id,
        jumlah: bd.qty,
        hargaBeli: obat.hargaBeli,
      },
    });

    // Update stok obat
    await prisma.obat.update({
      where: { id: obat.id },
      data: { stokSaatIni: { increment: bd.qty } },
    });

    // Create riwayat
    const currentStok = await prisma.obat.findUnique({
      where: { id: obat.id },
      select: { stokSaatIni: true },
    });

    await prisma.riwayatStok.create({
      data: {
        obatId: obat.id,
        batchId: batch.id,
        tipe: "MASUK",
        jumlah: bd.qty,
        stokSebelum: (currentStok?.stokSaatIni || 0) - bd.qty,
        stokSesudah: currentStok?.stokSaatIni || 0,
      },
    });
  }

  // Simulate some keluar riwayat for chart data
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    // Random keluar for Paracetamol
    const qty = Math.floor(Math.random() * 15) + 3;
    await prisma.riwayatStok.create({
      data: {
        obatId: createdObat[1].id,
        tipe: "KELUAR",
        jumlah: qty,
        stokSebelum: 230,
        stokSesudah: 230 - qty,
        keterangan: "Penjualan harian",
        tanggal: date,
      },
    });
  }

  console.log("✅ Batches, StokMasuk, and RiwayatStok created");

  // ─── Notifikasi Contoh ──────────────────────────────────
  await prisma.notifikasi.createMany({
    data: [
      {
        obatId: createdObat[0].id,
        tipe: "STOK_KRITIS",
        pesan: `Stok Kritis: ${createdObat[0].nama} — stok tersisa 8 unit (minimum: 50)`,
      },
      {
        obatId: createdObat[3].id,
        tipe: "ROP_TERCAPAI",
        pesan: `Reorder Point: ${createdObat[3].nama} telah mencapai batas ROP`,
      },
      {
        obatId: createdObat[1].id,
        tipe: "MENDEKATI_KADALUARSA",
        pesan: `Batch BT-PCT-2026B akan kadaluarsa dalam 20 hari`,
      },
    ],
  });

  console.log("✅ Notifikasi contoh created");
  console.log("\n🎉 Seeding selesai!");
  console.log("📧 Admin: admin@apotek.com / admin123");
  console.log("📧 Apoteker: apoteker@apotek.com / apoteker123");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
