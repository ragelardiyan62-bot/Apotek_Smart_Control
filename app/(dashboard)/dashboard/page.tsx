// app/(dashboard)/dashboard/page.tsx — Dashboard Utama
"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Pill,
  AlertTriangle,
  Clock,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  Package,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { formatRelativeTime } from "@/lib/utils";
import Link from "next/link";

// Fetch dashboard data
async function fetchDashboardData() {
  const res = await fetch("/api/dashboard");
  if (!res.ok) throw new Error("Failed to fetch dashboard");
  return res.json();
}

function StatsCard({
  icon: Icon,
  iconBg,
  label,
  value,
  subtitle,
  accent,
  href,
}: {
  icon: React.ElementType;
  iconBg: string;
  label: string;
  value: string | number;
  subtitle?: string;
  accent: string;
  href?: string;
}) {
  const content = (
    <div className={`stat-card accent-${accent}`} style={{ cursor: href ? "pointer" : "default" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        <div>
          <p
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--text-secondary)",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              marginBottom: "8px",
            }}
          >
            {label}
          </p>
          <p
            style={{
              fontSize: "32px",
              fontWeight: 800,
              color: "var(--text-primary)",
              lineHeight: 1,
            }}
          >
            {value}
          </p>
          {subtitle && (
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-muted)",
                marginTop: "6px",
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            background: iconBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon size={24} color={accent === "blue" ? "#2563EB" : accent === "red" ? "#EF4444" : accent === "yellow" ? "#F59E0B" : "#22C55E"} />
        </div>
      </div>
      {href && (
        <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--border-color)", display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", fontWeight: 600, color: "var(--accent-primary)" }}>
          Lihat Detail <ArrowUpRight size={14} />
        </div>
      )}
    </div>
  );

  if (href) {
    return <Link href={href} style={{ textDecoration: "none", color: "inherit" }}>{content}</Link>;
  }
  return content;
}

function StokKritisTable({
  data,
}: {
  data: Array<{
    id: string;
    kode: string;
    nama: string;
    kategori: string;
    stokSaatIni: number;
    stokMinimum: number;
    status: string;
  }>;
}) {
  if (!data || data.length === 0) {
    return (
      <div
        style={{
          padding: "40px",
          textAlign: "center",
          color: "var(--text-muted)",
        }}
      >
        <ShieldCheck size={40} style={{ margin: "0 auto 12px" }} />
        <p style={{ fontWeight: 600 }}>Semua stok dalam kondisi aman</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="data-table">
        <thead>
          <tr>
            <th>Nama Obat</th>
            <th>Kategori</th>
            <th>Stok Saat Ini</th>
            <th>Safety Min</th>
            <th>Level Stok</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {data.map((obat) => {
            const percentage = Math.min(
              (obat.stokSaatIni / obat.stokMinimum) * 100,
              100
            );
            return (
              <tr key={obat.id}>
                <td>
                  <Link
                    href={`/obat/${obat.id}`}
                    style={{
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      textDecoration: "none",
                    }}
                  >
                    {obat.nama}
                    <br />
                    <span
                      style={{
                        fontSize: "11px",
                        color: "var(--text-muted)",
                        fontWeight: 400,
                      }}
                    >
                      SKU: {obat.kode}
                    </span>
                  </Link>
                </td>
                <td>{obat.kategori}</td>
                <td
                  style={{
                    fontWeight: 700,
                    color: "var(--status-danger)",
                  }}
                >
                  {obat.stokSaatIni} {obat.kategori === "Tablet" ? "Tab" : ""}
                </td>
                <td>{obat.stokMinimum}</td>
                <td>
                  <div
                    style={{
                      width: "100px",
                      height: "8px",
                      background: "#E2E8F0",
                      borderRadius: "4px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${percentage}%`,
                        height: "100%",
                        background:
                          percentage < 30
                            ? "var(--status-danger)"
                            : percentage < 60
                            ? "var(--status-warning)"
                            : "var(--status-success)",
                        borderRadius: "4px",
                        transition: "width 0.5s ease",
                      }}
                    />
                  </div>
                </td>
                <td>
                  <span
                    className={`badge ${
                      obat.status === "KRITIS"
                        ? "badge-danger"
                        : "badge-warning"
                    }`}
                  >
                    {obat.status === "KRITIS" ? "⚠ Kritis" : "⚡ ROP"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: fetchDashboardData,
  });

  if (isLoading) {
    return (
      <div>
        {/* Skeleton Loading */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "20px",
            marginBottom: "28px",
          }}
        >
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: "120px", borderRadius: "16px" }}
            />
          ))}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: "20px",
          }}
        >
          <div
            className="skeleton"
            style={{ height: "300px", borderRadius: "16px" }}
          />
          <div
            className="skeleton"
            style={{ height: "300px", borderRadius: "16px" }}
          />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    totalObat: 0,
    stokKritis: 0,
    nearExpiry: 0,
    safetyPercentage: 0,
  };

  const chartData = data?.chartData || [];
  const notifikasi = data?.notifikasi || [];
  const stokKritis = data?.stokKritis || [];

  return (
    <div>
      {/* Stats Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
          marginBottom: "28px",
        }}
      >
        <StatsCard
          icon={Pill}
          iconBg="var(--accent-light)"
          label="Total Katalog Obat"
          value={stats.totalObat}
          subtitle="Jenis obat terdaftar"
          accent="blue"
          href="/obat"
        />
        <StatsCard
          icon={AlertTriangle}
          iconBg="var(--status-danger-bg)"
          label="Stok Kritis"
          value={stats.stokKritis}
          subtitle="Perlu restock segera"
          accent="red"
          href="/stok"
        />
        <StatsCard
          icon={Clock}
          iconBg="var(--status-warning-bg)"
          label="Mendekati Kadaluarsa"
          value={stats.nearExpiry}
          subtitle="Dalam 30 hari ke depan"
          accent="yellow"
          href="/stok"
        />
        <StatsCard
          icon={ShieldCheck}
          iconBg="var(--status-success-bg)"
          label="Safety Stock Coverage"
          value={`${stats.safetyPercentage}%`}
          subtitle="Kesehatan stok keseluruhan"
          accent="green"
          href="/laporan"
        />
      </div>

      {/* Chart + Notifications Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "20px",
          marginBottom: "28px",
        }}
      >
        {/* Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: 700,
                  color: "var(--text-primary)",
                }}
              >
                Volume Pergerakan Stok 7 Hari
              </h3>
              <p
                style={{
                  fontSize: "12px",
                  color: "var(--text-muted)",
                  marginTop: "2px",
                }}
              >
                Total unit yang masuk & keluar
              </p>
            </div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  fontSize={12}
                  tick={{ fill: "#94A3B8" }}
                />
                <YAxis fontSize={12} tick={{ fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="masuk"
                  fill="#3B82F6"
                  radius={[6, 6, 0, 0]}
                  name="Masuk"
                />
                <Bar
                  dataKey="keluar"
                  fill="#93C5FD"
                  radius={[6, 6, 0, 0]}
                  name="Keluar"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Notifications */}
        <div className="card">
          <div className="card-header">
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "var(--text-primary)",
              }}
            >
              Notifikasi Terbaru
            </h3>
            <Link
              href="/notifikasi"
              style={{
                fontSize: "12px",
                color: "var(--accent-primary)",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Lihat Semua
            </Link>
          </div>
          <div style={{ padding: "8px 0" }}>
            {notifikasi.length === 0 ? (
              <div
                style={{
                  padding: "32px",
                  textAlign: "center",
                  color: "var(--text-muted)",
                  fontSize: "13px",
                }}
              >
                Tidak ada notifikasi baru
              </div>
            ) : (
              notifikasi.map(
                (
                  notif: {
                    id: string;
                    tipe: string;
                    pesan: string;
                    createdAt: string;
                  },
                  index: number
                ) => (
                  <div
                    key={notif.id}
                    style={{
                      padding: "12px 24px",
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                      borderBottom:
                        index < notifikasi.length - 1
                          ? "1px solid var(--border-color)"
                          : "none",
                    }}
                  >
                    <div
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        marginTop: "6px",
                        flexShrink: 0,
                        background:
                          notif.tipe === "STOK_KRITIS"
                            ? "var(--status-danger)"
                            : notif.tipe === "MENDEKATI_KADALUARSA"
                            ? "var(--status-warning)"
                            : "var(--status-success)",
                      }}
                    />
                    <div>
                      <p
                        style={{
                          fontSize: "13px",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          lineHeight: 1.4,
                        }}
                      >
                        {notif.pesan}
                      </p>
                      <p
                        style={{
                          fontSize: "11px",
                          color: "var(--text-muted)",
                          marginTop: "2px",
                        }}
                      >
                        {formatRelativeTime(notif.createdAt)}
                      </p>
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </div>
      </div>

      {/* Critical Stock Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "var(--text-primary)",
              }}
            >
              Level Stok Kritis
            </h3>
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-muted)",
                marginTop: "2px",
              }}
            >
              Obat yang membutuhkan restock berdasarkan lead time dan konsumsi
            </p>
          </div>
          <Link href="/pemesanan/buat" className="btn btn-primary btn-sm">
            <Package size={14} /> Buat Pemesanan
          </Link>
        </div>
        <StokKritisTable data={stokKritis} />
      </div>
    </div>
  );
}
