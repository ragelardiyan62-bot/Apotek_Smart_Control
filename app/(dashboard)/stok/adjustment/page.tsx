// app/(dashboard)/stok/adjustment/page.tsx — Form Adjustment Stok
"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

export default function AdjustmentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ obatId: "", batchId: "", tipe: "KELUAR", jumlah: "", keterangan: "" });

  const { data: obatList } = useQuery({
    queryKey: ["obat-list"],
    queryFn: async () => { const res = await fetch("/api/obat"); return res.json(); },
  });

  const { data: batches } = useQuery({
    queryKey: ["batches", form.obatId],
    queryFn: async () => {
      if (!form.obatId) return [];
      const res = await fetch(`/api/stok/batch/${form.obatId}`);
      return res.json();
    },
    enabled: !!form.obatId,
  });

  const selectedBatch = batches?.find((b: { id: string }) => b.id === form.batchId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/stok/adjustment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, jumlah: Number(form.jumlah) }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal menyimpan");
      }

      setSuccess("Adjustment stok berhasil dicatat!");
      setForm({ obatId: "", batchId: "", tipe: "KELUAR", jumlah: "", keterangan: "" });
      setTimeout(() => router.push("/stok"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "680px" }}>
      <Link href="/stok" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali ke Monitoring Stok
      </Link>

      <div className="card">
        <div className="card-header">
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Adjustment Stok</h2>
        </div>
        <div className="card-body">
          {error && <div style={{ background: "var(--status-danger-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "20px" }}>⚠️ {error}</div>}
          {success && <div style={{ background: "var(--status-success-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#15803D", marginBottom: "20px" }}>✅ {success}</div>}

          <form onSubmit={handleSubmit}>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label className="form-label">Pilih Obat *</label>
                <select className="form-input" value={form.obatId} onChange={(e) => setForm({ ...form, obatId: e.target.value, batchId: "" })} required>
                  <option value="">-- Pilih Obat --</option>
                  {obatList?.map((o: { id: string; kode: string; nama: string; stokSaatIni: number }) => (
                    <option key={o.id} value={o.id}>{o.kode} — {o.nama} (stok: {o.stokSaatIni})</option>
                  ))}
                </select>
              </div>

              {form.obatId && batches && (
                <div>
                  <label className="form-label">Pilih Batch *</label>
                  <select className="form-input" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} required>
                    <option value="">-- Pilih Batch --</option>
                    {batches.map((b: { id: string; noBatch: string; jumlahSisa: number; tanggalKadaluarsa: string }) => (
                      <option key={b.id} value={b.id}>
                        {b.noBatch} — Sisa: {b.jumlahSisa} — Exp: {formatDate(b.tanggalKadaluarsa)}
                      </option>
                    ))}
                  </select>
                  {selectedBatch && (
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "6px" }}>
                      Sisa batch: <strong>{selectedBatch.jumlahSisa}</strong> unit
                    </p>
                  )}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <label className="form-label">Tipe *</label>
                  <select className="form-input" value={form.tipe} onChange={(e) => setForm({ ...form, tipe: e.target.value })}>
                    <option value="KELUAR">Keluar (Penjualan/Penggunaan)</option>
                    <option value="ADJUSTMENT">Adjustment (Koreksi)</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Jumlah *</label>
                  <input className="form-input" type="number" min="1" max={selectedBatch?.jumlahSisa || 9999} value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} required />
                </div>
              </div>

              <div>
                <label className="form-label">Keterangan</label>
                <textarea className="form-input" rows={2} placeholder="Alasan adjustment..." value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} style={{ resize: "vertical" }} />
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "28px", paddingTop: "20px", borderTop: "1px solid var(--border-color)" }}>
              <Link href="/stok" className="btn btn-secondary">Batal</Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Save size={16} /> Simpan Adjustment</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
