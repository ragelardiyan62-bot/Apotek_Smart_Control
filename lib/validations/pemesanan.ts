// lib/validations/pemesanan.ts — Zod schemas for Pemesanan
import { z } from "zod";

export const createPemesananSchema = z.object({
  supplierId: z.string().min(1, "Supplier wajib dipilih"),
  keterangan: z.string().optional(),
  detail: z
    .array(
      z.object({
        obatId: z.string().min(1, "Obat wajib dipilih"),
        jumlahPesan: z.number().int().positive("Jumlah harus lebih dari 0"),
        hargaSatuan: z.number().positive("Harga satuan harus lebih dari 0"),
      })
    )
    .min(1, "Minimal 1 item pesanan"),
});

export const terimaItemSchema = z.object({
  detailId: z.string().min(1, "Detail ID wajib"),
  noBatch: z.string().min(1, "Nomor batch wajib diisi"),
  tanggalKadaluarsa: z.string().min(1, "Tanggal kadaluarsa wajib diisi"),
});

export const updateStatusSchema = z.object({
  status: z.enum(["MENUNGGU_ACC", "MENUNGGU", "DIKIRIM", "DITERIMA", "DIBATALKAN"]),
  // Required when status is DITERIMA — batch info per item
  items: z.array(terimaItemSchema).optional(),
});

export type CreatePemesananInput = z.infer<typeof createPemesananSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type TerimaItemInput = z.infer<typeof terimaItemSchema>;
