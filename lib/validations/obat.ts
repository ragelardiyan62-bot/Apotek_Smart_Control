// lib/validations/obat.ts — Zod schemas for Obat
import { z } from "zod";

export const createObatSchema = z.object({
  kode: z.string().min(1, "Kode obat wajib diisi"),
  nama: z.string().min(1, "Nama obat wajib diisi"),
  kategori: z.string().min(1, "Kategori wajib diisi"),
  satuan: z.string().min(1, "Satuan wajib diisi"),
  hargaBeli: z.number().positive("Harga beli harus lebih dari 0"),
  stokMinimum: z.number().int().min(0, "Stok minimum tidak boleh negatif"),
  leadTimeDays: z.number().int().min(1, "Lead time minimal 1 hari"),
});

export const updateObatSchema = createObatSchema.partial();

export type CreateObatInput = z.infer<typeof createObatSchema>;
export type UpdateObatInput = z.infer<typeof updateObatSchema>;
