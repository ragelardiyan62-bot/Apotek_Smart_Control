// app/(dashboard)/pemesanan/buat/page.tsx — Form Buat Pemesanan
"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2, Save, Loader2 } from "lucide-react";
import Link from "next/link";

interface OrderItem {
  obatId: string;
  jumlahPesan: string;
  hargaSatuan: string;
}

export default function BuatPemesananPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [items, setItems] = useState<OrderItem[]>([{ obatId: "", jumlahPesan: "", hargaSatuan: "" }]);

  const { data: obatList } = useQuery({
    queryKey: ["obat-list"],
    queryFn: async () => { const res = await fetch("/api/obat"); return res.json(); },
  });

  const { data: supplierList } = useQuery({
    queryKey: ["supplier-list"],
    queryFn: async () => { const res = await fetch("/api/supplier"); return res.json(); },
  });

  const addItem = () => setItems([...items, { obatId: "", jumlahPesan: "", hargaSatuan: "" }]);
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));

  const updateItem = (index: number, field: keyof OrderItem, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    // Auto-fill hargaSatuan from obat data
    if (field === "obatId" && value) {
      const obat = obatList?.find((o: { id: string }) => o.id === value);
      if (obat) newItems[index].hargaSatuan = String(Number(obat.hargaBeli));
    }

    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/pemesanan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId, keterangan,
          detail: items.map((i) => ({ obatId: i.obatId, jumlahPesan: Number(i.jumlahPesan), hargaSatuan: Number(i.hargaSatuan) })),
        }),
      });

      if (!res.ok) { const data = await res.json(); throw new Error(data.error || "Gagal"); }
      router.push("/pemesanan");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "800px" }}>
      <Link href="/pemesanan" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali
      </Link>

      <div className="card">
        <div className="card-header"><h2 style={{ fontSize: "18px", fontWeight: 700 }}>Buat Pemesanan Baru</h2></div>
        <div className="card-body">
          {error && <div style={{ background: "var(--status-danger-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "20px" }}>⚠️ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div>
              <label className="form-label">Supplier *</label>
              <select className="form-input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                <option value="">-- Pilih Supplier --</option>
                {supplierList?.map((s: { id: string; nama: string }) => <option key={s.id} value={s.id}>{s.nama}</option>)}
              </select>
            </div>

            <div style={{ marginTop: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Item Pesanan *</label>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}><Plus size={14} /> Tambah Item</button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {items.map((item, index) => (
                  <div key={index} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "8px", alignItems: "end", padding: "12px", background: "var(--bg-secondary)", borderRadius: "10px" }}>
                    <div>
                      <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Obat</label>
                      <select className="form-input" value={item.obatId} onChange={(e) => updateItem(index, "obatId", e.target.value)} required>
                        <option value="">Pilih obat</option>
                        {obatList?.map((o: { id: string; kode: string; nama: string }) => <option key={o.id} value={o.id}>{o.kode} — {o.nama}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Jumlah</label>
                      <input className="form-input" type="number" min="1" value={item.jumlahPesan} onChange={(e) => updateItem(index, "jumlahPesan", e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>Harga/Unit</label>
                      <input className="form-input" type="number" min="0" value={item.hargaSatuan} onChange={(e) => updateItem(index, "hargaSatuan", e.target.value)} required />
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeItem(index)} disabled={items.length <= 1} style={{ marginBottom: "2px" }}>
                      <Trash2 size={14} color="var(--status-danger)" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: "16px" }}>
              <label className="form-label">Keterangan</label>
              <textarea className="form-input" rows={2} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Opsional" style={{ resize: "vertical" }} />
            </div>

            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "28px", paddingTop: "20px", borderTop: "1px solid var(--border-color)" }}>
              <Link href="/pemesanan" className="btn btn-secondary">Batal</Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><Loader2 size={16} className="animate-spin" /> Menyimpan...</> : <><Save size={16} /> Buat Pemesanan</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
