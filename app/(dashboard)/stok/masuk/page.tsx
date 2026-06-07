// app/(dashboard)/stok/masuk/page.tsx — Form Input Stok Masuk
"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import Link from "next/link";

export default function StokMasukPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    obatId: "", supplierId: "", noBatch: "", tanggalKadaluarsa: "",
    jumlah: "", hargaBeli: "", tanggal: new Date().toISOString().split("T")[0], keterangan: "",
  });

  const { data: obatList } = useQuery({
    queryKey: ["obat-list"],
    queryFn: async () => { const res = await fetch("/api/obat"); return res.json(); },
  });

  const { data: supplierList } = useQuery({
    queryKey: ["supplier-list"],
    queryFn: async () => { const res = await fetch("/api/supplier"); return res.json(); },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/stok/masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          jumlah: Number(form.jumlah),
          hargaBeli: Number(form.hargaBeli),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal menyimpan");
      }

      setSuccess("Stok masuk berhasil dicatat!");
      setForm({ obatId: "", supplierId: "", noBatch: "", tanggalKadaluarsa: "", jumlah: "", hargaBeli: "", tanggal: new Date().toISOString().split("T")[0], keterangan: "" });

      setTimeout(() => router.push("/stok"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  // Auto-fill harga beli when obat is selected
  const handleObatChange = (obatId: string) => {
    setForm((prev) => ({ ...prev, obatId }));
    const obat = obatList?.find((o: { id: string }) => o.id === obatId);
    if (obat) {
      setForm((prev) => ({ ...prev, obatId, hargaBeli: String(Number(obat.hargaBeli)) }));
    }
  };

  return (
    <div style={{ maxWidth: "680px" }}>
      <Link href="/stok" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali ke Monitoring Stok
      </Link>

      <div className="card">
        <div className="card-header">
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Input Stok Masuk</h2>
        </div>
        <div className="card-body">
          {error && <div style={{ background: "var(--status-danger-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "20px" }}>⚠️ {error}</div>}
          {success && <div style={{ background: "var(--status-success-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#15803D", marginBottom: "20px" }}>✅ {success}</div>}

          <form onSubmit={handleSubmit}>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label className="form-label">Pilih Obat *</label>
                <select className="form-input" value={form.obatId} onChange={(e) => handleObatChange(e.target.value)} required>
                  <option value="">-- Pilih Obat --</option>
                  {obatList?.map((o: { id: string; kode: string; nama: string }) => (
                    <option key={o.id} value={o.id}>{o.kode} — {o.nama}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Pilih Supplier *</label>
                <select className="form-input" value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} required>
                  <option value="">-- Pilih Supplier --</option>
                  {supplierList?.map((s: { id: string; nama: string }) => (
                    <option key={s.id} value={s.id}>{s.nama}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <label className="form-label">Nomor Batch *</label>
                  <input className="form-input" placeholder="Contoh: BT-AMX-2026A" value={form.noBatch} onChange={(e) => setForm({ ...form, noBatch: e.target.value })} required />
                </div>
                <div>
                  <label className="form-label">Tanggal Kadaluarsa *</label>
                  <input className="form-input" type="date" value={form.tanggalKadaluarsa} onChange={(e) => setForm({ ...form, tanggalKadaluarsa: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
                <div>
                  <label className="form-label">Jumlah *</label>
                  <input className="form-input" type="number" min="1" value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} required />
                </div>
                <div>
                  <label className="form-label">Harga Beli (Rp) *</label>
                  <input className="form-input" type="number" min="0" value={form.hargaBeli} onChange={(e) => setForm({ ...form, hargaBeli: e.target.value })} required />
                </div>
                <div>
                  <label className="form-label">Tanggal Masuk</label>
                  <input className="form-input" type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="form-label">Keterangan</label>
                <textarea className="form-input" rows={2} placeholder="Opsional" value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} style={{ resize: "vertical" }} />
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "28px", paddingTop: "20px", borderTop: "1px solid var(--border-color)" }}>
              <Link href="/stok" className="btn btn-secondary">Batal</Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Save size={16} /> Simpan Stok Masuk</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
