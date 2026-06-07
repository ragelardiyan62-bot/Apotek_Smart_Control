// app/(dashboard)/settings/profil/page.tsx — Profil Saya
"use client";

import { useSession } from "next-auth/react";
import { User, Mail, Shield, Key, Save, Loader2 } from "lucide-react";
import { useState } from "react";

export default function ProfilPage() {
  const { data: session } = useSession();
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: "", new: "", confirm: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (passwordForm.new !== passwordForm.confirm) {
      setMessage("Password baru tidak cocok");
      return;
    }
    if (passwordForm.new.length < 6) {
      setMessage("Password minimal 6 karakter");
      return;
    }

    setLoading(true);
    // NOTE: Implementasi API /api/users/change-password bisa ditambahkan nanti
    setTimeout(() => {
      setMessage("Fitur ganti password akan diimplementasikan");
      setLoading(false);
    }, 500);
  };

  return (
    <div style={{ maxWidth: "600px" }}>
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header">
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Informasi Akun</h2>
        </div>
        <div className="card-body">
          <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "28px" }}>
            <div style={{
              width: "72px", height: "72px", borderRadius: "16px",
              background: "linear-gradient(135deg, #2563EB, #3B82F6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 8px 24px rgba(37,99,235,0.3)",
            }}>
              <User size={32} color="white" />
            </div>
            <div>
              <h3 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "4px" }}>{session?.user?.name}</h3>
              <span className="badge badge-info" style={{ fontSize: "12px" }}>
                <Shield size={12} /> {session?.user?.role}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <label className="form-label">Nama Lengkap</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <User size={16} color="var(--text-muted)" />
                <p style={{ fontSize: "15px", fontWeight: 500 }}>{session?.user?.name}</p>
              </div>
            </div>
            <div>
              <label className="form-label">Email</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Mail size={16} color="var(--text-muted)" />
                <p style={{ fontSize: "15px", fontWeight: 500 }}>{session?.user?.email}</p>
              </div>
            </div>
            <div>
              <label className="form-label">Role</label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Shield size={16} color="var(--text-muted)" />
                <p style={{ fontSize: "15px", fontWeight: 500 }}>{session?.user?.role === "ADMIN" ? "Administrator" : "Apoteker"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Change Password */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize: "16px", fontWeight: 700 }}>
            <Key size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
            Ganti Password
          </h3>
          {!changingPassword && (
            <button className="btn btn-secondary btn-sm" onClick={() => setChangingPassword(true)}>Ubah</button>
          )}
        </div>
        {changingPassword && (
          <div className="card-body">
            {message && (
              <div style={{ background: "var(--status-warning-bg)", borderRadius: "10px", padding: "12px 16px", fontSize: "13px", color: "#B45309", marginBottom: "16px" }}>
                {message}
              </div>
            )}
            <form onSubmit={handleChangePassword}>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div><label className="form-label">Password Saat Ini</label><input className="form-input" type="password" value={passwordForm.current} onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })} required /></div>
                <div><label className="form-label">Password Baru</label><input className="form-input" type="password" value={passwordForm.new} onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })} required placeholder="Min. 6 karakter" /></div>
                <div><label className="form-label">Konfirmasi Password Baru</label><input className="form-input" type="password" value={passwordForm.confirm} onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })} required /></div>
              </div>
              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "20px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setChangingPassword(false)}>Batal</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Simpan
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
