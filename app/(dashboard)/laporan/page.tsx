// app/(dashboard)/laporan/page.tsx — Laporan & Analisis
"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { RefreshCw, Loader2, TrendingUp, Package, AlertTriangle } from "lucide-react";

export default function LaporanPage() {
  const [recalculating, setRecalculating] = useState(false);

  const { data: stokData } = useQuery({
    queryKey: ["stok-laporan"],
    queryFn: async () => { const res = await fetch("/api/stok"); return res.json(); },
  });

  const { data: riwayatData } = useQuery({
    queryKey: ["riwayat-laporan"],
    queryFn: async () => { const res = await fetch("/api/stok/riwayat"); return res.json(); },
  });

  const recalcMutation = useMutation({
    mutationFn: async () => {
      setRecalculating(true);
      const res = await fetch("/api/prediksi/recalculate", { method: "POST" });
      if (!res.ok) throw new Error("Gagal");
      return res.json();
    },
    onSettled: () => setRecalculating(false),
  });

  // Status distribution for pie chart
  const statusCounts = { AMAN: 0, ROP: 0, KRITIS: 0 };
  stokData?.forEach((s: { status: string }) => {
    if (s.status in statusCounts) statusCounts[s.status as keyof typeof statusCounts]++;
  });
  const pieData = [
    { name: "Aman", value: statusCounts.AMAN, color: "#22C55E" },
    { name: "ROP", value: statusCounts.ROP, color: "#F59E0B" },
    { name: "Kritis", value: statusCounts.KRITIS, color: "#EF4444" },
  ].filter(d => d.value > 0);

  // Movement summary by type
  const movementSummary = { MASUK: 0, KELUAR: 0, ADJUSTMENT: 0 };
  riwayatData?.forEach((r: { tipe: string; jumlah: number }) => {
    if (r.tipe in movementSummary) movementSummary[r.tipe as keyof typeof movementSummary] += r.jumlah;
  });
  const movementChart = [
    { name: "Masuk", value: movementSummary.MASUK },
    { name: "Keluar", value: movementSummary.KELUAR },
    { name: "Adjustment", value: movementSummary.ADJUSTMENT },
  ];

  // Top demand obat
  const topDemand = stokData?.sort((a: { avgDemand: number }, b: { avgDemand: number }) => b.avgDemand - a.avgDemand).slice(0, 5).map((s: { nama: string; avgDemand: number }) => ({
    nama: s.nama.length > 15 ? s.nama.slice(0, 15) + "..." : s.nama,
    demand: Number(s.avgDemand.toFixed(1)),
  })) || [];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>Analisis stok dan tren permintaan obat</p>
        <button className="btn btn-primary btn-sm" onClick={() => recalcMutation.mutate()} disabled={recalculating}>
          {recalculating ? <><Loader2 size={14} className="animate-spin" /> Menghitung...</> : <><RefreshCw size={14} /> Recalculate Prediksi</>}
        </button>
      </div>

      {/* Summary Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "24px" }}>
        <div className="stat-card accent-blue">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Package size={24} color="var(--accent-primary)" />
            <div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>Total Jenis Obat</p>
              <p style={{ fontSize: "28px", fontWeight: 800 }}>{stokData?.length || 0}</p>
            </div>
          </div>
        </div>
        <div className="stat-card accent-green">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <TrendingUp size={24} color="var(--status-success)" />
            <div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>Total Masuk</p>
              <p style={{ fontSize: "28px", fontWeight: 800 }}>{movementSummary.MASUK}</p>
            </div>
          </div>
        </div>
        <div className="stat-card accent-red">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <AlertTriangle size={24} color="var(--status-danger)" />
            <div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>Perlu Perhatian</p>
              <p style={{ fontSize: "28px", fontWeight: 800 }}>{statusCounts.KRITIS + statusCounts.ROP}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "24px" }}>
        {/* Status Pie */}
        <div className="card">
          <div className="card-header"><h3 style={{ fontSize: "16px", fontWeight: 700 }}>Distribusi Status Stok</h3></div>
          <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                    {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Tidak ada data</p>}
          </div>
        </div>

        {/* Movement Bar */}
        <div className="card">
          <div className="card-header"><h3 style={{ fontSize: "16px", fontWeight: 700 }}>Volume Pergerakan Stok</h3></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={movementChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" fontSize={12} tick={{ fill: "#94A3B8" }} />
                <YAxis fontSize={12} tick={{ fill: "#94A3B8" }} />
                <Tooltip />
                <Bar dataKey="value" fill="#3B82F6" radius={[6, 6, 0, 0]} name="Unit" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Demand */}
      <div className="card">
        <div className="card-header"><h3 style={{ fontSize: "16px", fontWeight: 700 }}>Top 5 Obat — Rata-rata Permintaan Harian</h3></div>
        <div className="card-body">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={topDemand}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="nama" fontSize={11} tick={{ fill: "#94A3B8" }} />
              <YAxis fontSize={12} tick={{ fill: "#94A3B8" }} />
              <Tooltip />
              <Line type="monotone" dataKey="demand" stroke="#2563EB" strokeWidth={3} dot={{ r: 5, fill: "#2563EB" }} name="Avg/Hari" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
