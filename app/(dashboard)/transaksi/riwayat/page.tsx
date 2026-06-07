"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, RefreshCw, ShoppingBag, ClipboardList } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

interface TransactionItem {
  id: string;
  obatId: string;
  batchId: string | null;
  tipe: string;
  jumlah: number;
  stokSebelum: number;
  stokSesudah: number;
  referensiId: string | null;
  keterangan: string | null;
  tanggal: string;
  createdAt: string;
  obat: {
    nama: string;
    kode: string;
    satuan: string;
    hargaBeli: string | number;
    kategori: string;
  };
  batch: {
    noBatch: string;
  } | null;
}

export default function RiwayatTransaksiPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: transactions, isLoading, refetch, isFetching } = useQuery<TransactionItem[]>({
    queryKey: ["riwayat-transaksi"],
    queryFn: async () => {
      const res = await fetch("/api/transaksi");
      if (!res.ok) throw new Error("Gagal mengambil riwayat transaksi");
      return res.json();
    },
  });

  // Helper parsing keterangan
  const parseKeterangan = (keterangan: string | null) => {
    if (!keterangan) return { pasien: "Umum", catatan: "—" };
    let pasien = "Umum";
    let catatan = "—";
    
    if (keterangan.startsWith("Penjualan")) {
      const parts = keterangan.split(" - ");
      if (parts.length > 1) {
        const remaining = parts[1];
        if (remaining.includes(" | ")) {
          const subParts = remaining.split(" | ");
          pasien = subParts[0].trim();
          catatan = subParts[1].trim();
        } else {
          pasien = remaining.trim();
        }
      }
    } else {
      catatan = keterangan;
    }
    return { pasien: pasien || "Umum", catatan: catatan || "—" };
  };

  // Filter transactions
  const filteredTransactions = transactions?.filter((tx) => {
    const { pasien, catatan } = parseKeterangan(tx.keterangan);
    const searchLower = searchQuery.toLowerCase();
    
    // Search filter
    const matchesSearch = 
      tx.obat.nama.toLowerCase().includes(searchLower) ||
      tx.obat.kode.toLowerCase().includes(searchLower) ||
      pasien.toLowerCase().includes(searchLower) ||
      catatan.toLowerCase().includes(searchLower);

    // Date filter
    let matchesDate = true;
    if (startDate || endDate) {
      const txDate = new Date(tx.tanggal);
      txDate.setHours(0, 0, 0, 0);

      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (txDate < start) matchesDate = false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (txDate > end) matchesDate = false;
      }
    }

    return matchesSearch && matchesDate;
  });

  return (
    <div style={{ maxWidth: "1200px" }}>
      {/* Header Back Button */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <Link href="/transaksi" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none" }}>
          <ArrowLeft size={16} /> Kembali ke Kasir
        </Link>
        <button 
          onClick={() => refetch()} 
          disabled={isLoading || isFetching} 
          className="btn btn-secondary btn-sm"
          style={{ display: "flex", alignItems: "center", gap: "6px" }}
        >
          <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Filter Card */}
      <div className="card" style={{ marginBottom: "24px" }}>
        <div className="card-body" style={{ padding: "20px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 200px 200px", gap: "16px" }}>
            {/* Search Input */}
            <div>
              <label className="form-label">Cari Transaksi</label>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Cari nama obat, kode, atau nama pasien..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: "36px" }}
                />
                <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              </div>
            </div>
            {/* Start Date */}
            <div>
              <label className="form-label">Tanggal Mulai</label>
              <input
                type="date"
                className="form-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            {/* End Date */}
            <div>
              <label className="form-label">Tanggal Selesai</label>
              <input
                type="date"
                className="form-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Table Card */}
      <div className="card">
        <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ClipboardList size={18} color="var(--accent-primary)" />
            <h2 style={{ fontSize: "16px", fontWeight: 700 }}>Daftar Riwayat Penjualan</h2>
          </div>
          <span className="badge badge-info">
            {filteredTransactions ? filteredTransactions.length : 0} Transaksi ditemukan
          </span>
        </div>

        {isLoading ? (
          <div style={{ padding: "40px" }}>
            <div className="skeleton" style={{ height: "40px", marginBottom: "12px", borderRadius: "8px" }} />
            <div className="skeleton" style={{ height: "40px", marginBottom: "12px", borderRadius: "8px" }} />
            <div className="skeleton" style={{ height: "40px", marginBottom: "12px", borderRadius: "8px" }} />
            <div className="skeleton" style={{ height: "40px", marginBottom: "12px", borderRadius: "8px" }} />
          </div>
        ) : !filteredTransactions || filteredTransactions.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center", color: "var(--text-muted)" }}>
            <ShoppingBag size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
            <p style={{ fontSize: "15px", fontWeight: 600 }}>Tidak ada riwayat transaksi</p>
            <p style={{ fontSize: "13px", marginTop: "4px" }}>Coba sesuaikan kata kunci pencarian atau filter tanggal Anda.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tanggal & Waktu</th>
                  <th>Pasien / Pembeli</th>
                  <th>Obat</th>
                  <th>No. Batch</th>
                  <th style={{ textAlign: "center" }}>Jumlah Keluar</th>
                  <th>Harga Dasar (Beli)</th>
                  <th>Total (Harga Dasar)</th>
                  <th>Catatan</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((item) => {
                  const { pasien, catatan } = parseKeterangan(item.keterangan);
                  const basePrice = Number(item.obat.hargaBeli);
                  const totalBase = item.jumlah * basePrice;
                  
                  return (
                    <tr key={item.id} className="animate-fade-in">
                      <td style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                        {formatDate(item.tanggal)}
                      </td>
                      <td style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                        {pasien}
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontWeight: 700, fontSize: "13px" }}>{item.obat.nama}</span>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "monospace" }}>
                            {item.obat.kode} · {item.obat.kategori}
                          </span>
                        </div>
                      </td>
                      <td style={{ fontFamily: "monospace", fontSize: "12px" }}>
                        {item.batch?.noBatch || "—"}
                      </td>
                      <td style={{ textAlign: "center", fontWeight: 700 }}>
                        {item.jumlah} {item.obat.satuan}
                      </td>
                      <td>
                        {formatCurrency(basePrice)}
                      </td>
                      <td style={{ fontWeight: 700, color: "var(--accent-primary)" }}>
                        {formatCurrency(totalBase)}
                      </td>
                      <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                        {catatan}
                      </td>
                    </tr>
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
