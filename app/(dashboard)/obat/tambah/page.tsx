// app/(dashboard)/obat/tambah/page.tsx — Form Tambah Obat
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import Link from "next/link";

export default function TambahObatPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    kode: "",
    nama: "",
    kategori: "",
    satuan: "",
    hargaBeli: "",
    stokMinimum: "",
    leadTimeDays: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/obat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          hargaBeli: Number(form.hargaBeli),
          stokMinimum: Number(form.stokMinimum),
          leadTimeDays: Number(form.leadTimeDays),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal menyimpan obat");
      }

      router.push("/obat");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  const kategoriList = [
    "Antibiotik", "Analgesik", "Antihistamin", "Antidiabetes",
    "Obat Batuk", "Vitamin", "Antasida", "Antihipertensi",
  ];

  const satuanList = ["Tablet", "Kapsul", "Botol", "Ampul", "Tube", "Sachet", "Strip"];

  return (
    <div style={{ maxWidth: "680px" }}>
      <Link href="/obat" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali ke Daftar Obat
      </Link>

      <div className="card">
        <div className="card-header">
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Tambah Obat Baru</h2>
        </div>
        <div className="card-body">
          {error && (
            <div style={{ background: "var(--status-danger-bg)", border: "1px solid #FCA5A5", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "20px" }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div>
                <label className="form-label">Kode Obat *</label>
                <input className="form-input" placeholder="Contoh: AMX-001" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Nama Obat *</label>
                <input className="form-input" placeholder="Contoh: Amoxicillin 500mg" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Kategori *</label>
                <select className="form-input" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} required>
                  <option value="">Pilih kategori</option>
                  {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Satuan *</label>
                <select className="form-input" value={form.satuan} onChange={(e) => setForm({ ...form, satuan: e.target.value })} required>
                  <option value="">Pilih satuan</option>
                  {satuanList.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Harga Beli (Rp) *</label>
                <input className="form-input" type="number" min="0" placeholder="0" value={form.hargaBeli} onChange={(e) => setForm({ ...form, hargaBeli: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Stok Minimum *</label>
                <input className="form-input" type="number" min="0" placeholder="0" value={form.stokMinimum} onChange={(e) => setForm({ ...form, stokMinimum: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">Lead Time (hari) *</label>
                <input className="form-input" type="number" min="1" placeholder="1" value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })} required />
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "28px", paddingTop: "20px", borderTop: "1px solid var(--border-color)" }}>
              <Link href="/obat" className="btn btn-secondary">Batal</Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Save size={16} /> Simpan</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
