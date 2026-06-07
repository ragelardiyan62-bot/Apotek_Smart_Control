// app/(dashboard)/obat/page.tsx — Daftar Obat
"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { Plus, Search, Pill } from "lucide-react";
import Link from "next/link";

export default function ObatPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data: obatList, isLoading } = useQuery({
    queryKey: ["obat", search, kategori, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (kategori) params.set("kategori", kategori);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/obat?${params}`);
      if (!res.ok) throw new Error("Gagal memuat data obat");
      return res.json();
    },
  });

  const kategoriList = [
    "Antibiotik", "Analgesik", "Antihistamin", "Antidiabetes",
    "Obat Batuk", "Vitamin", "Antasida", "Antihipertensi",
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h2 style={{ fontSize: "14px", color: "var(--text-muted)", fontWeight: 500 }}>
            Kelola semua data obat yang terdaftar
          </h2>
        </div>
        {isAdmin && (
          <Link href="/obat/tambah" className="btn btn-primary">
            <Plus size={16} /> Tambah Obat
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div style={{ padding: "16px 24px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: "250px" }}>
            <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <input
              className="form-input"
              placeholder="Cari nama atau kode obat..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: "36px" }}
            />
          </div>
          <select className="form-input" style={{ width: "180px" }} value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option value="">Semua Kategori</option>
            {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <select className="form-input" style={{ width: "160px" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="AMAN">✅ Aman</option>
            <option value="ROP">⚡ ROP</option>
            <option value="KRITIS">⚠️ Kritis</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {isLoading ? (
          <div style={{ padding: "40px", textAlign: "center" }}>
            <div className="skeleton" style={{ height: "20px", width: "200px", margin: "0 auto 12px" }} />
            {[1,2,3,4,5].map(i => (
              <div key={i} className="skeleton" style={{ height: "48px", margin: "8px 24px", borderRadius: "8px" }} />
            ))}
          </div>
        ) : !obatList || obatList.length === 0 ? (
          <div style={{ padding: "60px", textAlign: "center", color: "var(--text-muted)" }}>
            <Pill size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
            <p style={{ fontWeight: 600, fontSize: "16px", marginBottom: "4px" }}>Belum ada data obat</p>
            <p style={{ fontSize: "13px" }}>Tambahkan obat pertama untuk memulai</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Obat</th>
                  <th>Kategori</th>
                  <th>Satuan</th>
                  <th>Stok Saat Ini</th>
                  <th>Stok Minimum</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {obatList.map((obat: { id: string; kode: string; nama: string; kategori: string; satuan: string; stokSaatIni: number; stokMinimum: number; status: string }) => (
                  <tr
                    key={obat.id}
                    onClick={() => router.push(`/obat/${obat.id}`)}
                    style={{ cursor: "pointer" }}
                  >
                    <td style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--text-muted)" }}>
                      {obat.kode}
                    </td>
                    <td style={{ fontWeight: 600 }}>{obat.nama}</td>
                    <td>{obat.kategori}</td>
                    <td>{obat.satuan}</td>
                    <td style={{
                      fontWeight: 700,
                      color: obat.status === "KRITIS" ? "var(--status-danger)" : obat.status === "ROP" ? "var(--status-warning)" : "var(--text-primary)"
                    }}>
                      {obat.stokSaatIni}
                    </td>
                    <td>{obat.stokMinimum}</td>
                    <td>
                      <span className={`badge ${obat.status === "AMAN" ? "badge-success" : obat.status === "ROP" ? "badge-warning" : "badge-danger"}`}>
                        {obat.status === "AMAN" ? "Aman" : obat.status === "ROP" ? "ROP" : "Kritis"}
                      </span>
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
