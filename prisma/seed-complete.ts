// prisma/seed-complete.ts — Tambah obat baru + riwayat 30 hari + prediksi
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Seed lengkap: Obat baru + riwayat + prediksi\n");
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  const suppliers = await prisma.supplier.findMany();
  if (!admin || suppliers.length === 0) { console.log("❌ Jalankan seed utama dulu"); return; }

  // ─── Tambah Obat Baru ────────────────────────────────
  const newObat = [
    { kode: "OMZ-006", nama: "Omeprazole 20mg", kategori: "Antasida", satuan: "Kapsul", hargaBeli: 3500, stokMinimum: 40, leadTimeDays: 4 },
    { kode: "LOP-007", nama: "Loperamide 2mg", kategori: "Antidiare", satuan: "Tablet", hargaBeli: 2500, stokMinimum: 30, leadTimeDays: 3 },
    { kode: "AML-008", nama: "Amlodipine 5mg", kategori: "Antihipertensi", satuan: "Tablet", hargaBeli: 1800, stokMinimum: 50, leadTimeDays: 5 },
    { kode: "DXM-009", nama: "Dexamethasone 0.5mg", kategori: "Kortikosteroid", satuan: "Tablet", hargaBeli: 1000, stokMinimum: 25, leadTimeDays: 3 },
    { kode: "VTC-010", nama: "Vitamin C 500mg", kategori: "Vitamin", satuan: "Tablet", hargaBeli: 500, stokMinimum: 80, leadTimeDays: 2 },
    { kode: "IBP-011", nama: "Ibuprofen 400mg", kategori: "Analgesik", satuan: "Tablet", hargaBeli: 1200, stokMinimum: 60, leadTimeDays: 3 },
    { kode: "CPX-012", nama: "Ciprofloxacin 500mg", kategori: "Antibiotik", satuan: "Tablet", hargaBeli: 4000, stokMinimum: 35, leadTimeDays: 5 },
    { kode: "SBT-013", nama: "Salbutamol Inhaler", kategori: "Bronkodilator", satuan: "Botol", hargaBeli: 35000, stokMinimum: 10, leadTimeDays: 7 },
    { kode: "RNT-014", nama: "Ranitidine 150mg", kategori: "Antasida", satuan: "Tablet", hargaBeli: 1500, stokMinimum: 45, leadTimeDays: 4 },
    { kode: "ACV-015", nama: "Acyclovir 400mg", kategori: "Antivirus", satuan: "Tablet", hargaBeli: 5000, stokMinimum: 20, leadTimeDays: 6 },
  ];
  for (const o of newObat) {
    const exists = await prisma.obat.findFirst({ where: { kode: o.kode } });
    if (!exists) await prisma.obat.create({ data: o });
  }
  console.log("✅ Obat baru checked/created");

  // ─── Clear old transaction data ──────────────────────
  await prisma.riwayatStok.deleteMany({});
  await prisma.stokMasuk.deleteMany({});
  await prisma.notifikasi.deleteMany({});
  await prisma.prediksiStok.deleteMany({});
  await prisma.batchObat.deleteMany({});
  console.log("🗑️  Old data cleared\n");

  const allObat = await prisma.obat.findMany();
  const today = new Date(); today.setHours(12, 0, 0, 0);

  // Demand + target scenario per obat
  const config: Record<string, { min: number; max: number; scenario: "AMAN" | "ROP" | "KRITIS" }> = {
    "Paracetamol 500mg":     { min: 10, max: 28, scenario: "KRITIS" },
    "Amoxicillin 500mg":     { min: 5,  max: 14, scenario: "ROP" },
    "Cetirizine 10mg":       { min: 3,  max: 9,  scenario: "KRITIS" },
    "Metformin 500mg":       { min: 6,  max: 16, scenario: "AMAN" },
    "OBH Combi Batuk Plus":  { min: 2,  max: 6,  scenario: "AMAN" },
    "Omeprazole 20mg":       { min: 4,  max: 11, scenario: "ROP" },
    "Loperamide 2mg":        { min: 2,  max: 7,  scenario: "AMAN" },
    "Amlodipine 5mg":        { min: 5,  max: 13, scenario: "KRITIS" },
    "Dexamethasone 0.5mg":   { min: 2,  max: 5,  scenario: "AMAN" },
    "Vitamin C 500mg":       { min: 8,  max: 22, scenario: "ROP" },
    "Ibuprofen 400mg":       { min: 5,  max: 14, scenario: "AMAN" },
    "Ciprofloxacin 500mg":   { min: 3,  max: 8,  scenario: "ROP" },
    "Salbutamol Inhaler":    { min: 1,  max: 3,  scenario: "KRITIS" },
    "Ranitidine 150mg":      { min: 4,  max: 10, scenario: "AMAN" },
    "Acyclovir 400mg":       { min: 1,  max: 4,  scenario: "AMAN" },
  };
  const defCfg = { min: 3, max: 8, scenario: "AMAN" as const };

  for (const obat of allObat) {
    const c = config[obat.nama] || defCfg;
    const avgDemand = (c.min + c.max) / 2;

    // Target final stock based on scenario
    let targetFinal: number;
    if (c.scenario === "KRITIS") targetFinal = Math.max(3, Math.floor(obat.stokMinimum * 0.25));
    else if (c.scenario === "ROP") targetFinal = obat.stokMinimum + Math.floor(avgDemand * 2);
    else targetFinal = obat.stokMinimum * 2 + Math.floor(avgDemand * 15);

    // Generate daily demand amounts for 30 days
    const dailyDemand: number[] = [];
    for (let d = 0; d < 30; d++) {
      const date = new Date(today); date.setDate(date.getDate() - (29 - d));
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      dailyDemand.push(Math.max(1, Math.floor((c.min + Math.random() * (c.max - c.min)) * (isWeekend ? 1.15 : 1))));
    }
    const totalKeluar = dailyDemand.reduce((a, b) => a + b, 0);
    const totalMasuk = totalKeluar + targetFinal;

    // Create 2 batches of incoming stock
    const batch1Qty = Math.ceil(totalMasuk * 0.55);
    const batch2Qty = totalMasuk - batch1Qty;

    // Near-expiry batch for some obat
    const isNearExp = ["Paracetamol 500mg", "Cetirizine 10mg", "Vitamin C 500mg", "Salbutamol Inhaler"].includes(obat.nama);
    const exp1 = new Date(today); exp1.setMonth(exp1.getMonth() + 12);
    const exp2 = new Date(today);
    if (isNearExp) exp2.setDate(exp2.getDate() + 22 + Math.floor(Math.random() * 8));
    else exp2.setMonth(exp2.getMonth() + 8 + Math.floor(Math.random() * 10));

    const d30 = new Date(today); d30.setDate(d30.getDate() - 30);
    const d15 = new Date(today); d15.setDate(d15.getDate() - 15);

    // Batch 1: day -30
    const b1 = await prisma.batchObat.create({ data: { obatId: obat.id, noBatch: `BT-${obat.kode}-A`, tanggalKadaluarsa: exp1, jumlahAwal: batch1Qty, jumlahSisa: Math.ceil(targetFinal * 0.6) } });
    await prisma.stokMasuk.create({ data: { obatId: obat.id, supplierId: suppliers[0].id, userId: admin.id, batchId: b1.id, jumlah: batch1Qty, hargaBeli: obat.hargaBeli, tanggal: d30 } });
    await prisma.riwayatStok.create({ data: { obatId: obat.id, batchId: b1.id, tipe: "MASUK", jumlah: batch1Qty, stokSebelum: 0, stokSesudah: batch1Qty, keterangan: "Stok awal bulan", tanggal: d30 } });

    // Batch 2: day -15
    const b2 = await prisma.batchObat.create({ data: { obatId: obat.id, noBatch: `BT-${obat.kode}-B`, tanggalKadaluarsa: exp2, jumlahAwal: batch2Qty, jumlahSisa: Math.ceil(targetFinal * 0.4) } });
    await prisma.stokMasuk.create({ data: { obatId: obat.id, supplierId: suppliers[Math.min(1, suppliers.length - 1)].id, userId: admin.id, batchId: b2.id, jumlah: batch2Qty, hargaBeli: obat.hargaBeli, tanggal: d15 } });
    await prisma.riwayatStok.create({ data: { obatId: obat.id, batchId: b2.id, tipe: "MASUK", jumlah: batch2Qty, stokSebelum: batch1Qty, stokSesudah: batch1Qty + batch2Qty, keterangan: `Restok mid-month`, tanggal: d15 } });

    // Daily KELUAR
    let runStok = totalMasuk;
    for (let d = 0; d < 30; d++) {
      const date = new Date(today); date.setDate(date.getDate() - (29 - d));
      const txTime = new Date(date); txTime.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));
      const qty = Math.min(dailyDemand[d], runStok);
      if (qty <= 0) continue;
      const reasons = ["Penjualan langsung", "Resep dokter", "Pembelian rutin", "Walk-in customer", "Resep klinik"];
      await prisma.riwayatStok.create({
        data: { obatId: obat.id, tipe: "KELUAR", jumlah: qty, stokSebelum: runStok, stokSesudah: runStok - qty, keterangan: reasons[Math.floor(Math.random() * reasons.length)], tanggal: txTime },
      });
      runStok -= qty;
    }

    // Update final stock
    await prisma.obat.update({ where: { id: obat.id }, data: { stokSaatIni: Math.max(0, runStok) } });
    console.log(`  📦 ${obat.nama}: final=${runStok}, target=${targetFinal} (${c.scenario})`);
  }

  // ─── Hitung Prediksi ─────────────────────────────────
  console.log("\n📊 Calculating Safety Stock & ROP...");
  const updatedObat = await prisma.obat.findMany();
  const thirtyAgo = new Date(today); thirtyAgo.setDate(thirtyAgo.getDate() - 30);

  for (const obat of updatedObat) {
    const keluar = await prisma.riwayatStok.findMany({ where: { obatId: obat.id, tipe: "KELUAR", tanggal: { gte: thirtyAgo } }, select: { jumlah: true } });
    const total = keluar.reduce((s, r) => s + r.jumlah, 0);
    const avg = total / 30;
    const maxD = keluar.length > 0 ? Math.max(...keluar.map(r => r.jumlah)) : 0;
    const lt = obat.leadTimeDays;
    const REVIEW_PERIOD = 7; // siklus review mingguan (standar apotek)
    const ss = Math.ceil((maxD - avg) * lt);
    const rop = Math.ceil(avg * lt) + ss;
    // Order-Up-To Level: avg × (Lead Time + Review Period) + Safety Stock
    const orderUpTo = Math.ceil(avg * (lt + REVIEW_PERIOD)) + ss;
    const order = Math.max(0, orderUpTo - obat.stokSaatIni);

    await prisma.prediksiStok.create({
      data: { obatId: obat.id, periodeHariHitung: 30, rataPermintaanHarian: avg, safetyStock: ss, reorderPoint: rop, rekomendasiOrder: order },
    });
    const st = obat.stokSaatIni <= obat.stokMinimum ? "⚠️ KRITIS" : obat.stokSaatIni <= rop ? "⚡ ROP" : "✅ AMAN";
    console.log(`  ${st} ${obat.nama}: stok=${obat.stokSaatIni}, SS=${ss}, ROP=${rop}, avg=${avg.toFixed(1)}/hari`);
  }

  // ─── Notifikasi ──────────────────────────────────────
  console.log("\n🔔 Generating notifications...");
  const final = await prisma.obat.findMany({ include: { batches: { where: { jumlahSisa: { gt: 0 } } }, prediksiStok: { take: 1, orderBy: { tanggalHitung: "desc" } } } });
  let nc = 0;
  for (const o of final) {
    const pr = o.prediksiStok[0];
    if (o.stokSaatIni <= o.stokMinimum) { await prisma.notifikasi.create({ data: { obatId: o.id, tipe: "STOK_KRITIS", pesan: `Stok Kritis: ${o.nama} — tersisa ${o.stokSaatIni} unit (minimum: ${o.stokMinimum})` } }); nc++; }
    if (pr && o.stokSaatIni <= pr.reorderPoint && o.stokSaatIni > o.stokMinimum) { await prisma.notifikasi.create({ data: { obatId: o.id, tipe: "ROP_TERCAPAI", pesan: `Reorder Point: ${o.nama} mencapai batas ROP (${pr.reorderPoint}). Stok: ${o.stokSaatIni}` } }); nc++; }
    for (const b of o.batches) {
      const days = Math.ceil((b.tanggalKadaluarsa.getTime() - Date.now()) / 86400000);
      if (days > 0 && days <= 30) { await prisma.notifikasi.create({ data: { obatId: o.id, tipe: "MENDEKATI_KADALUARSA", pesan: `Batch ${b.noBatch} (${o.nama}) kadaluarsa dalam ${days} hari` } }); nc++; }
    }
  }
  console.log(`  ✅ ${nc} notifikasi created`);

  // ─── Sample Pemesanan ────────────────────────────────
  await prisma.detailPemesanan.deleteMany({});
  await prisma.pemesanan.deleteMany({});
  const kritisList = final.filter(o => o.stokSaatIni <= o.stokMinimum).slice(0, 3);
  if (kritisList.length > 0) {
    const d14 = new Date(); d14.setDate(d14.getDate() - 14);
    await prisma.pemesanan.create({ data: { supplierId: suppliers[0].id, userId: admin.id, status: "DITERIMA", tanggalPesan: d14, tanggalDiterima: new Date(d14.getTime() + 3 * 86400000), keterangan: "Restok rutin", detail: { create: kritisList.map(o => ({ obatId: o.id, jumlahPesan: o.stokMinimum * 2, hargaSatuan: o.hargaBeli })) } } });
    const d3 = new Date(); d3.setDate(d3.getDate() - 3);
    await prisma.pemesanan.create({ data: { supplierId: suppliers[Math.min(1, suppliers.length - 1)].id, userId: admin.id, status: "DIKIRIM", tanggalPesan: d3, keterangan: "Pemesanan darurat", detail: { create: kritisList.map(o => ({ obatId: o.id, jumlahPesan: o.stokMinimum, hargaSatuan: o.hargaBeli })) } } });
    await prisma.pemesanan.create({ data: { supplierId: suppliers[0].id, userId: admin.id, status: "MENUNGGU", keterangan: "Persiapan bulan depan", detail: { create: final.slice(0, 5).map(o => ({ obatId: o.id, jumlahPesan: o.stokMinimum * 3, hargaSatuan: o.hargaBeli })) } } });
    console.log("\n📋 3 pemesanan contoh created");
  }

  console.log("\n🎉 Selesai! Refresh browser untuk melihat data baru.");
}
main().catch(e => { console.error("❌", e); process.exit(1); }).finally(() => prisma.$disconnect());
