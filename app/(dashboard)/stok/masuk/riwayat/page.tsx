// app/(dashboard)/stok/masuk/riwayat/page.tsx — Riwayat Stok Masuk
"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Package } from "lucide-react";
import Link from "next/link";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function RiwayatStokMasukPage() {
  const { data: riwayat, isLoading } = useQuery({
    queryKey: ["riwayat-masuk"],
    queryFn: async () => {
      const res = await fetch("/api/stok/riwayat?tipe=MASUK");
      return res.json();
    },
  });

  return (
    <div>
      <Link href="/stok" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali
      </Link>

      <div className="card">
        <div className="card-header">
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Riwayat Stok Masuk</h2>
        </div>
        {isLoading ? (
          <div style={{ padding: "24px" }}>{[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: "48px", margin: "8px 0", borderRadius: "8px" }} />)}</div>
        ) : !riwayat || riwayat.length === 0 ? (
          <div style={{ padding: "60px", textAlign: "center", color: "var(--text-muted)" }}>
            <Package size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
            <p style={{ fontWeight: 600 }}>Belum ada riwayat stok masuk</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Obat</th>
                  <th>Batch</th>
                  <th>Jumlah</th>
                  <th>Stok Sebelum</th>
                  <th>Stok Sesudah</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {riwayat.map((r: { id: string; tanggal: string; obat: { nama: string; kode: string }; batch?: { noBatch: string }; jumlah: number; stokSebelum: number; stokSesudah: number; keterangan?: string }) => (
                  <tr key={r.id}>
                    <td style={{ fontSize: "13px" }}>{formatDate(r.tanggal)}</td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{r.obat.nama}</span>
                      <br /><span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{r.obat.kode}</span>
                    </td>
                    <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{r.batch?.noBatch || "—"}</td>
                    <td style={{ fontWeight: 700, color: "var(--status-success)" }}>+{r.jumlah}</td>
                    <td>{r.stokSebelum}</td>
                    <td style={{ fontWeight: 600 }}>{r.stokSesudah}</td>
                    <td style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{r.keterangan || "—"}</td>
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
