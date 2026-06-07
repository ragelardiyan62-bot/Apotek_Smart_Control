// app/(dashboard)/settings/users/page.tsx — Manajemen User
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Users, Shield, ShieldCheck, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function ManajemenUserPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nama: "", email: "", password: "", role: "APOTEKER" });
  const [error, setError] = useState("");

  const { data: users, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => { const res = await fetch("/api/users"); return res.json(); },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setShowForm(false);
      setForm({ nama: "", email: "", password: "", role: "APOTEKER" });
    },
    onError: (err: Error) => setError(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/users/${id}/toggle`, { method: "POST" });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>Kelola akun pengguna sistem</p>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={16} /> Tambah User
        </button>
      </div>

      {/* Add User Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: "20px" }}>
          <div className="card-header"><h3 style={{ fontSize: "16px", fontWeight: 700 }}>Tambah User Baru</h3></div>
          <div className="card-body">
            {error && <div style={{ background: "var(--status-danger-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#DC2626", marginBottom: "16px" }}>⚠️ {error}</div>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div><label className="form-label">Nama *</label><input className="form-input" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></div>
              <div><label className="form-label">Email *</label><input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className="form-label">Password *</label><input className="form-input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min. 6 karakter" /></div>
              <div>
                <label className="form-label">Role *</label>
                <select className="form-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="APOTEKER">Apoteker</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "16px" }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>Batal</button>
              <button className="btn btn-primary btn-sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null} Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users List */}
      <div className="card">
        {isLoading ? (
          <div style={{ padding: "24px" }}>{[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: "56px", margin: "8px 0", borderRadius: "8px" }} />)}</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr><th>Nama</th><th>Email</th><th>Role</th><th>Dibuat</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {users?.map((u: { id: string; nama: string; email: string; role: string; aktif: boolean; createdAt: string }) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.nama}</td>
                    <td>{u.email}</td>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        {u.role === "ADMIN" ? <ShieldCheck size={14} color="var(--accent-primary)" /> : <Shield size={14} color="var(--text-muted)" />}
                        {u.role}
                      </span>
                    </td>
                    <td style={{ fontSize: "13px" }}>{formatDate(u.createdAt)}</td>
                    <td><span className={`badge ${u.aktif ? "badge-success" : "badge-danger"}`}>{u.aktif ? "Aktif" : "Nonaktif"}</span></td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => toggleMutation.mutate(u.id)} disabled={toggleMutation.isPending}>
                        {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
