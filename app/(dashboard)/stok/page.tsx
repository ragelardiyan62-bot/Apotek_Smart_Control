// app/(dashboard)/stok/page.tsx — Monitoring Stok + Prediksi + Info Kadaluarsa
"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, Fragment } from "react";
import { Package, PackagePlus, ArrowDownUp, Search, Clock } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

interface BatchInfo {
  id: string;
  noBatch: string;
  jumlahSisa: number;
  tanggalKadaluarsa: string;
}

interface StokItem {
  id: string;
  kode: string;
  nama: string;
  stokSaatIni: number;
  stokMinimum: number;
  safetyStock: number;
  reorderPoint: number;
  avgDemand: number;
  rekomendasiOrder: number;
  status: string;
  batches: BatchInfo[];
}

export default function StokPage() {
  const [filter, setFilter] = useState("");
  const [showOnlyAttention, setShowOnlyAttention] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: stokList, isLoading } = useQuery({
    queryKey: ["stok"],
    queryFn: async () => {
      const res = await fetch("/api/stok");
      if (!res.ok) throw new Error("Gagal memuat");
      return res.json();
    },
  });

  const filtered = stokList?.filter((s: StokItem) => {
    const matchSearch = !filter || s.nama.toLowerCase().includes(filter.toLowerCase()) || s.kode.toLowerCase().includes(filter.toLowerCase());
    const matchAttention = !showOnlyAttention || s.status !== "AMAN";
    return matchSearch && matchAttention;
  }) || [];

  const [now] = useState(() => Date.now());
  const getDaysLeft = (dateStr: string) => Math.ceil((new Date(dateStr).getTime() - now) / 86400000);

  const getNearestExpiry = (batches: BatchInfo[]) => {
    if (!batches || batches.length === 0) return null;
    const sorted = [...batches].sort((a, b) => new Date(a.tanggalKadaluarsa).getTime() - new Date(b.tanggalKadaluarsa).getTime());
    return sorted[0];
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>Monitoring stok real-time dan prediksi kebutuhan restock</p>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link href="/stok/adjustment" className="btn btn-secondary btn-sm"><ArrowDownUp size={14} /> Adjustment</Link>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "20px" }}>
        <div style={{ padding: "16px 24px", display: "flex", gap: "12px", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: "250px" }}>
            <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <input className="form-input" placeholder="Cari obat..." value={filter} onChange={(e) => setFilter(e.target.value)} style={{ paddingLeft: "36px" }} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-secondary)", cursor: "pointer", whiteSpace: "nowrap" }}>
            <input type="checkbox" checked={showOnlyAttention} onChange={(e) => setShowOnlyAttention(e.target.checked)} style={{ width: "16px", height: "16px", accentColor: "var(--accent-primary)" }} />
            Hanya perlu perhatian
          </label>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div style={{ padding: "24px" }}>{[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: "48px", margin: "8px 0", borderRadius: "8px" }} />)}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "60px", textAlign: "center", color: "var(--text-muted)" }}>
            <Package size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
            <p style={{ fontWeight: 600 }}>Tidak ada data stok</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Obat</th>
                  <th>Stok Saat Ini</th>
                  <th>Stok Min</th>
                  <th>Safety Stock</th>
                  <th>ROP</th>
                  <th>Avg/Hari</th>
                  <th>Kadaluarsa Terdekat</th>
                  <th>Rekomendasi Order</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s: StokItem) => {
                  const nearest = getNearestExpiry(s.batches);
                  const daysLeft = nearest ? getDaysLeft(nearest.tanggalKadaluarsa) : null;
                  const isExpanded = expandedId === s.id;

                  return (
                    <Fragment key={s.id}>
                      <tr style={{ cursor: s.batches.length > 0 ? "pointer" : "default" }} onClick={() => setExpandedId(isExpanded ? null : s.id)}>
                        <td>
                          <Link href={`/obat/${s.id}`} style={{ fontWeight: 600, color: "var(--text-primary)", textDecoration: "none" }} onClick={(e) => e.stopPropagation()}>
                            {s.nama}
                            <br /><span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 400 }}>{s.kode}</span>
                          </Link>
                        </td>
                        <td style={{ fontWeight: 700, color: s.status === "KRITIS" ? "var(--status-danger)" : s.status === "ROP" ? "var(--status-warning)" : "var(--text-primary)" }}>
                          {s.stokSaatIni}
                        </td>
                        <td>{s.stokMinimum}</td>
                        <td>{s.safetyStock}</td>
                        <td>{s.reorderPoint}</td>
                        <td>{s.avgDemand.toFixed(1)}</td>
                        <td>
                          {nearest ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <Clock size={14} color={daysLeft! <= 30 ? "var(--status-danger)" : daysLeft! <= 90 ? "var(--status-warning)" : "var(--text-muted)"} />
                              <div>
                                <span style={{
                                  fontSize: "13px",
                                  fontWeight: 600,
                                  color: daysLeft! <= 30 ? "var(--status-danger)" : daysLeft! <= 90 ? "var(--status-warning)" : "var(--text-primary)"
                                }}>
                                  {daysLeft! <= 0 ? "Kadaluarsa!" : `${daysLeft} hari`}
                                </span>
                                <br />
                                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                  {formatDate(nearest.tanggalKadaluarsa)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>—</span>
                          )}
                        </td>
                        <td style={{ fontWeight: 600, color: "var(--accent-primary)" }}>
                          {s.rekomendasiOrder > 0 ? s.rekomendasiOrder : "—"}
                        </td>
                        <td>
                          <span className={`badge ${s.status === "AMAN" ? "badge-success" : s.status === "ROP" ? "badge-warning" : "badge-danger"}`}>
                            {s.status === "AMAN" ? "✅ Aman" : s.status === "ROP" ? "⚡ ROP" : "⚠️ Kritis"}
                          </span>
                        </td>
                      </tr>

                      {/* Expanded batch detail */}
                      {isExpanded && s.batches.length > 0 && (
                        <tr>
                          <td colSpan={9} style={{ padding: 0, background: "var(--bg-secondary)" }}>
                            <div style={{ padding: "12px 24px 16px" }}>
                              <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                                Detail Batch — {s.nama}
                              </p>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "8px" }}>
                                {s.batches.map((b) => {
                                  const bDays = getDaysLeft(b.tanggalKadaluarsa);
                                  return (
                                    <div key={b.id} style={{
                                      background: "var(--bg-card)",
                                      border: `1.5px solid ${bDays <= 30 ? "var(--status-danger)" : bDays <= 90 ? "var(--status-warning)" : "var(--border-color)"}`,
                                      borderRadius: "10px",
                                      padding: "12px 16px",
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}>
                                      <div>
                                        <p style={{ fontFamily: "monospace", fontSize: "13px", fontWeight: 700 }}>{b.noBatch}</p>
                                        <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                                          Exp: {formatDate(b.tanggalKadaluarsa)}
                                        </p>
                                      </div>
                                      <div style={{ textAlign: "right" }}>
                                        <p style={{ fontSize: "18px", fontWeight: 800 }}>{b.jumlahSisa}</p>
                                        <span className={`badge ${bDays <= 0 ? "badge-danger" : bDays <= 30 ? "badge-danger" : bDays <= 90 ? "badge-warning" : "badge-success"}`} style={{ fontSize: "10px", padding: "2px 8px" }}>
                                          {bDays <= 0 ? "Kadaluarsa" : bDays <= 30 ? `${bDays} hari lagi` : bDays <= 90 ? `${bDays} hari` : "Aman"}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
