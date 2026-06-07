// app/api/pemesanan/[id]/route.ts — Detail & Update Status Pemesanan
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateStatusSchema } from "@/lib/validations/pemesanan";
import { recalculateForObat } from "@/lib/forecasting";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const pemesanan = await prisma.pemesanan.findUnique({
    where: { id },
    include: {
      supplier: true,
      user: { select: { nama: true, email: true } },
      detail: { include: { obat: { select: { nama: true, kode: true, satuan: true } } } },
    },
  });

  if (!pemesanan) return NextResponse.json({ error: "Pemesanan tidak ditemukan" }, { status: 404 });
  return NextResponse.json(pemesanan);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN" && session.user.role !== "APOTEKER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const validated = updateStatusSchema.parse(body);

    const currentPO = await prisma.pemesanan.findUnique({
      where: { id },
      include: {
        detail: { include: { obat: true } },
        supplier: true,
      },
    });

    if (!currentPO) {
      return NextResponse.json({ error: "Pemesanan tidak ditemukan" }, { status: 404 });
    }

    // Role-based restrictions
    if (session.user.role === "APOTEKER") {
      if (currentPO.status !== "MENUNGGU_ACC") {
        return NextResponse.json({ error: "Apoteker hanya dapat memproses pemesanan yang menunggu persetujuan" }, { status: 403 });
      }
      if (validated.status !== "MENUNGGU" && validated.status !== "DIBATALKAN") {
        return NextResponse.json({ error: "Apoteker hanya dapat menyetujui atau membatalkan pemesanan" }, { status: 400 });
      }
    } else if (session.user.role === "ADMIN") {
      if (currentPO.status === "MENUNGGU_ACC" && validated.status === "MENUNGGU") {
        return NextResponse.json({ error: "Persetujuan (ACC) pemesanan harus disetujui oleh Apoteker" }, { status: 403 });
      }
    }

    // ─── DITERIMA: auto-create BatchObat + StokMasuk + update stok ───
    if (validated.status === "DITERIMA") {
      if (!validated.items || validated.items.length === 0) {
        return NextResponse.json(
          { error: "Data batch (nomor batch & tanggal kadaluarsa) wajib diisi untuk setiap item" },
          { status: 400 }
        );
      }

      // Validate all detail IDs exist
      const detailIds = currentPO.detail.map((d) => d.id);
      for (const item of validated.items) {
        if (!detailIds.includes(item.detailId)) {
          return NextResponse.json(
            { error: `Detail pemesanan ${item.detailId} tidak ditemukan` },
            { status: 400 }
          );
        }
      }

      // Check all details have batch info
      if (validated.items.length !== currentPO.detail.length) {
        return NextResponse.json(
          { error: `Semua item (${currentPO.detail.length}) harus memiliki data batch` },
          { status: 400 }
        );
      }

      // Run all updates in a transaction
      const obatIds: string[] = [];

      await prisma.$transaction(async (tx) => {
        // Update pemesanan status
        await tx.pemesanan.update({
          where: { id },
          data: {
            status: "DITERIMA",
            tanggalDiterima: new Date(),
          },
        });

        for (const item of validated.items!) {
          const detail = currentPO.detail.find((d) => d.id === item.detailId);
          if (!detail) continue;

          // 1. Create BatchObat
          const batch = await tx.batchObat.create({
            data: {
              obatId: detail.obatId,
              noBatch: item.noBatch,
              tanggalKadaluarsa: new Date(item.tanggalKadaluarsa),
              jumlahAwal: detail.jumlahPesan,
              jumlahSisa: detail.jumlahPesan,
            },
          });

          // 2. Get current stok
          const obat = await tx.obat.findUnique({
            where: { id: detail.obatId },
            select: { stokSaatIni: true },
          });
          const stokSebelum = obat?.stokSaatIni || 0;

          // 3. Update stokSaatIni
          await tx.obat.update({
            where: { id: detail.obatId },
            data: { stokSaatIni: { increment: detail.jumlahPesan } },
          });

          // 4. Create StokMasuk
          await tx.stokMasuk.create({
            data: {
              obatId: detail.obatId,
              supplierId: currentPO.supplierId,
              userId: session.user.id,
              batchId: batch.id,
              pemesananId: id,
              jumlah: detail.jumlahPesan,
              hargaBeli: detail.hargaSatuan,
            },
          });

          // 5. Create RiwayatStok
          await tx.riwayatStok.create({
            data: {
              obatId: detail.obatId,
              batchId: batch.id,
              tipe: "MASUK",
              jumlah: detail.jumlahPesan,
              stokSebelum,
              stokSesudah: stokSebelum + detail.jumlahPesan,
              referensiId: id,
              keterangan: `Penerimaan dari pemesanan PO-${id.slice(0, 8)}`,
            },
          });

          obatIds.push(detail.obatId);
        }
      });

      // Recalculate predictions (outside transaction)
      const uniqueObatIds = [...new Set(obatIds)];
      for (const obatId of uniqueObatIds) {
        try {
          await recalculateForObat(obatId);
        } catch (e) {
          console.error("Recalculate error:", e);
        }
      }

      const updatedPO = await prisma.pemesanan.findUnique({
        where: { id },
        include: {
          supplier: true,
          user: { select: { nama: true, email: true } },
          detail: { include: { obat: { select: { nama: true, kode: true, satuan: true } } } },
        },
      });

      return NextResponse.json(updatedPO);
    }

    // ─── Other status updates (non-DITERIMA) ───
    const pemesanan = await prisma.pemesanan.update({
      where: { id },
      data: {
        status: validated.status,
      },
    });

    return NextResponse.json(pemesanan);
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Validasi gagal", details: error }, { status: 400 });
    }
    console.error("Update pemesanan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
