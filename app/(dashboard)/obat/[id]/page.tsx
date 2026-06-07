// app/(dashboard)/obat/[id]/page.tsx — Detail & Edit Obat
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { ArrowLeft, Save, Loader2, Trash2, Package } from "lucide-react";
import Link from "next/link";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function DetailObatPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());

  const { data: obat, isLoading } = useQuery({
    queryKey: ["obat", id],
    queryFn: async () => {
      const res = await fetch(`/api/obat/${id}`);
      if (!res.ok) throw new Error("Gagal memuat data");
      return res.json();
    },
  });

  const [form, setForm] = useState<Record<string, string>>({});

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch(`/api/obat/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Gagal menyimpan");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["obat", id] });
      setEditing(false);
      setError("");
    },
    onError: (err: Error) => setError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/obat/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus");
    },
    onSuccess: () => router.push("/obat"),
  });

  if (isLoading) {
    return (
      <div>
        <div className="skeleton" style={{ height: "24px", width: "200px", marginBottom: "20px" }} />
        <div className="skeleton" style={{ height: "400px", borderRadius: "16px" }} />
      </div>
    );
  }

  if (!obat) {
    return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Obat tidak ditemukan</div>;
  }

  const startEdit = () => {
    setForm({
      nama: obat.nama,
      kategori: obat.kategori,
      satuan: obat.satuan,
      hargaBeli: String(obat.hargaBeli),
      stokMinimum: String(obat.stokMinimum),
      leadTimeDays: String(obat.leadTimeDays),
    });
    setEditing(true);
  };

  const handleSave = () => {
    updateMutation.mutate({
      nama: form.nama,
      kategori: form.kategori,
      satuan: form.satuan,
      hargaBeli: Number(form.hargaBeli),
      stokMinimum: Number(form.stokMinimum),
      leadTimeDays: Number(form.leadTimeDays),
    });
  };

  return (
    <div style={{ maxWidth: "800px" }}>
      <Link href="/obat" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali
      </Link>

      {error && (
        <div style={{ background: "var(--status-danger-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "16px" }}>
          ⚠️ {error}
        </div>
      )}

      {/* Info Card */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header">
          <div>
            <h2 style={{ fontSize: "18px", fontWeight: 700 }}>{obat.nama}</h2>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "monospace" }}>{obat.kode}</p>
          </div>
          {isAdmin && (
            <div style={{ display: "flex", gap: "8px" }}>
              {editing ? (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Batal</button>
                  <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Simpan
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={startEdit}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => { if (confirm("Yakin ingin menonaktifkan obat ini?")) deleteMutation.mutate(); }}>
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <div className="card-body">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            {[
              { label: "Nama", field: "nama", type: "text" },
              { label: "Kategori", field: "kategori", type: "text" },
              { label: "Satuan", field: "satuan", type: "text" },
              { label: "Harga Beli", field: "hargaBeli", type: "number" },
              { label: "Stok Minimum", field: "stokMinimum", type: "number" },
              { label: "Lead Time (hari)", field: "leadTimeDays", type: "number" },
            ].map(({ label, field, type }) => (
              <div key={field}>
                <label className="form-label">{label}</label>
                {editing ? (
                  <input className="form-input" type={type} value={form[field] || ""} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
                ) : (
                  <p style={{ fontSize: "15px", fontWeight: 600 }}>
                    {field === "hargaBeli" ? formatCurrency(Number(obat[field])) : obat[field]}
                  </p>
                )}
              </div>
            ))}
            <div>
              <label className="form-label">Stok Saat Ini</label>
              <p style={{ fontSize: "24px", fontWeight: 800, color: obat.stokSaatIni <= obat.stokMinimum ? "var(--status-danger)" : "var(--status-success)" }}>
                {obat.stokSaatIni}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Batches */}
      {obat.batches && obat.batches.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: "16px", fontWeight: 700 }}>
              <Package size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
              Batch Aktif ({obat.batches.length})
            </h3>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>No. Batch</th>
                  <th>Kadaluarsa</th>
                  <th>Jumlah Awal</th>
                  <th>Sisa</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {obat.batches.map((batch: { id: string; noBatch: string; tanggalKadaluarsa: string; jumlahAwal: number; jumlahSisa: number }) => {
                  const daysLeft = Math.ceil((new Date(batch.tanggalKadaluarsa).getTime() - now) / 86400000);
                  return (
                    <tr key={batch.id}>
                      <td style={{ fontFamily: "monospace", fontWeight: 600 }}>{batch.noBatch}</td>
                      <td>{formatDate(batch.tanggalKadaluarsa)}</td>
                      <td>{batch.jumlahAwal}</td>
                      <td style={{ fontWeight: 700 }}>{batch.jumlahSisa}</td>
                      <td>
                        <span className={`badge ${daysLeft <= 30 ? "badge-danger" : daysLeft <= 90 ? "badge-warning" : "badge-success"}`}>
                          {daysLeft <= 0 ? "Kadaluarsa" : daysLeft <= 30 ? `${daysLeft} hari lagi` : "Aman"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
