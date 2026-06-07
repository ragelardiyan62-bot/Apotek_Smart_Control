// lib/validations/stok.ts — Zod schemas for Stok
import { z } from "zod";

export const stokMasukSchema = z.object({
  obatId: z.string().min(1, "Obat wajib dipilih"),
  supplierId: z.string().min(1, "Supplier wajib dipilih"),
  noBatch: z.string().min(1, "Nomor batch wajib diisi"),
  tanggalKadaluarsa: z.string()
    .min(1, "Tanggal kadaluarsa wajib diisi")
    .refine((val) => {
      const date = new Date(val);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return !isNaN(date.getTime()) && date > today;
    }, "Tanggal kadaluarsa harus di masa depan"),
  jumlah: z.number().int().positive("Jumlah harus lebih dari 0"),
  hargaBeli: z.number().positive("Harga beli harus lebih dari 0"),
  tanggal: z.string().optional(),
  keterangan: z.string().optional(),
});

export const stokAdjustmentSchema = z.object({
  obatId: z.string().min(1, "Obat wajib dipilih"),
  batchId: z.string().min(1, "Batch wajib dipilih"),
  tipe: z.enum(["KELUAR", "ADJUSTMENT"]),
  jumlah: z.number().int().positive("Jumlah harus lebih dari 0"),
  keterangan: z.string().optional(),
});

export type StokMasukInput = z.infer<typeof stokMasukSchema>;
export type StokAdjustmentInput = z.infer<typeof stokAdjustmentSchema>;
