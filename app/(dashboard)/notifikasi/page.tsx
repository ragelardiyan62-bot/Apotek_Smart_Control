// app/(dashboard)/notifikasi/page.tsx — Halaman Notifikasi
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, AlertTriangle, Clock, TrendingDown } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

export default function NotifikasiPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notifikasi"],
    queryFn: async () => { const res = await fetch("/api/notifikasi"); return res.json(); },
  });

  const readAllMutation = useMutation({
    mutationFn: async () => { await fetch("/api/notifikasi/read-all", { method: "POST" }); },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifikasi"] }),
  });

  const notifikasi = data?.notifikasi || [];
  const unreadCount = data?.unreadCount || 0;

  const getIcon = (tipe: string) => {
    switch (tipe) {
      case "STOK_KRITIS": return <AlertTriangle size={18} color="var(--status-danger)" />;
      case "MENDEKATI_KADALUARSA": return <Clock size={18} color="var(--status-warning)" />;
      case "ROP_TERCAPAI": return <TrendingDown size={18} color="var(--accent-primary)" />;
      default: return <Bell size={18} />;
    }
  };

  const getLabel = (tipe: string) => {
    switch (tipe) {
      case "STOK_KRITIS": return { text: "Stok Kritis", className: "badge-danger" };
      case "MENDEKATI_KADALUARSA": return { text: "Kadaluarsa", className: "badge-warning" };
      case "ROP_TERCAPAI": return { text: "Reorder Point", className: "badge-info" };
      default: return { text: tipe, className: "badge-info" };
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
            {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Semua notifikasi sudah dibaca"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-secondary btn-sm" onClick={() => readAllMutation.mutate()} disabled={readAllMutation.isPending}>
            <CheckCheck size={14} /> Tandai Semua Dibaca
          </button>
        )}
      </div>

      <div className="card">
        {isLoading ? (
          <div style={{ padding: "24px" }}>{[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: "64px", margin: "8px 0", borderRadius: "8px" }} />)}</div>
        ) : notifikasi.length === 0 ? (
          <div style={{ padding: "60px", textAlign: "center", color: "var(--text-muted)" }}>
            <Bell size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
            <p style={{ fontWeight: 600 }}>Tidak ada notifikasi</p>
          </div>
        ) : (
          <div>
            {notifikasi.map((n: { id: string; tipe: string; pesan: string; isRead: boolean; createdAt: string; obat: { nama: string; kode: string } }, i: number) => {
              const label = getLabel(n.tipe);
              return (
                <div key={n.id} style={{
                  padding: "16px 24px",
                  display: "flex",
                  gap: "14px",
                  alignItems: "flex-start",
                  borderBottom: i < notifikasi.length - 1 ? "1px solid var(--border-color)" : "none",
                  background: n.isRead ? "transparent" : "rgba(37, 99, 235, 0.03)",
                  transition: "background 0.2s ease",
                }}>
                  <div style={{ marginTop: "2px", flexShrink: 0 }}>{getIcon(n.tipe)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span className={`badge ${label.className}`}>{label.text}</span>
                      {!n.isRead && <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--accent-primary)" }} />}
                    </div>
                    <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)", lineHeight: 1.5 }}>{n.pesan}</p>
                    <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>{formatRelativeTime(n.createdAt)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
