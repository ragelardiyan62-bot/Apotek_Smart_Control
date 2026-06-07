// app/(dashboard)/supplier/[id]/page.tsx — Detail & Edit Supplier
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { ArrowLeft, Save, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";

export default function DetailSupplierPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const { data: supplier, isLoading } = useQuery({
    queryKey: ["supplier", id],
    queryFn: async () => { const res = await fetch(`/api/supplier/${id}`); if (!res.ok) throw new Error("Not found"); return res.json(); },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch(`/api/supplier/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Gagal menyimpan");
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["supplier", id] }); setEditing(false); },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => { const res = await fetch(`/api/supplier/${id}`, { method: "DELETE" }); if (!res.ok) throw new Error("Gagal"); },
    onSuccess: () => router.push("/supplier"),
  });

  if (isLoading) return <div className="skeleton" style={{ height: "300px", borderRadius: "16px" }} />;
  if (!supplier) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Supplier tidak ditemukan</div>;

  const startEdit = () => { setForm({ nama: supplier.nama, kontak: supplier.kontak, email: supplier.email || "", alamat: supplier.alamat, leadTimeDefault: String(supplier.leadTimeDefault) }); setEditing(true); };

  return (
    <div style={{ maxWidth: "680px" }}>
      <Link href="/supplier" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali
      </Link>
      <div className="card">
        <div className="card-header">
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>{supplier.nama}</h2>
          {isAdmin && (
            <div style={{ display: "flex", gap: "8px" }}>
              {editing ? (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Batal</button>
                  <button className="btn btn-primary btn-sm" onClick={() => updateMutation.mutate({ ...form, leadTimeDefault: Number(form.leadTimeDefault) })} disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Simpan
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={startEdit}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => { if (confirm("Yakin?")) deleteMutation.mutate(); }}><Trash2 size={14} /></button>
                </>
              )}
            </div>
          )}
        </div>
        <div className="card-body">
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {[
              { label: "Nama", field: "nama" },
              { label: "Kontak", field: "kontak" },
              { label: "Email", field: "email" },
              { label: "Alamat", field: "alamat" },
              { label: "Lead Time Default (hari)", field: "leadTimeDefault" },
            ].map(({ label, field }) => (
              <div key={field}>
                <label className="form-label">{label}</label>
                {editing ? (
                  field === "alamat" ? (
                    <textarea className="form-input" rows={3} value={form[field] || ""} onChange={(e) => setForm({ ...form, [field]: e.target.value })} style={{ resize: "vertical" }} />
                  ) : (
                    <input className="form-input" type={field === "leadTimeDefault" ? "number" : field === "email" ? "email" : "text"} value={form[field] || ""} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
                  )
                ) : (
                  <p style={{ fontSize: "15px", fontWeight: 500 }}>{supplier[field] || "—"}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
