// app/(dashboard)/supplier/tambah/page.tsx — Form Tambah Supplier
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import Link from "next/link";

export default function TambahSupplierPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ nama: "", kontak: "", email: "", alamat: "", leadTimeDefault: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/supplier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, leadTimeDefault: Number(form.leadTimeDefault) }),
      });
      if (!res.ok) { const data = await res.json(); throw new Error(data.error || "Gagal menyimpan"); }
      router.push("/supplier");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "680px" }}>
      <Link href="/supplier" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali
      </Link>
      <div className="card">
        <div className="card-header"><h2 style={{ fontSize: "18px", fontWeight: 700 }}>Tambah Supplier Baru</h2></div>
        <div className="card-body">
          {error && <div style={{ background: "var(--status-danger-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "20px" }}>⚠️ {error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div><label className="form-label">Nama Supplier *</label><input className="form-input" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div><label className="form-label">Kontak / Telepon *</label><input className="form-input" value={form.kontak} onChange={(e) => setForm({ ...form, kontak: e.target.value })} required /></div>
                <div><label className="form-label">Email</label><input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div><label className="form-label">Alamat *</label><textarea className="form-input" rows={3} value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} required style={{ resize: "vertical" }} /></div>
              <div style={{ maxWidth: "200px" }}><label className="form-label">Lead Time Default (hari) *</label><input className="form-input" type="number" min="1" value={form.leadTimeDefault} onChange={(e) => setForm({ ...form, leadTimeDefault: e.target.value })} required /></div>
            </div>
            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "28px", paddingTop: "20px", borderTop: "1px solid var(--border-color)" }}>
              <Link href="/supplier" className="btn btn-secondary">Batal</Link>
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
