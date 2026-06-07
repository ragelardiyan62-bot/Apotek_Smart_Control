// app/(dashboard)/pemesanan/page.tsx — Daftar Pemesanan
"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Plus, ClipboardList } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { formatDateShort, formatCurrency } from "@/lib/utils";

const statusMap: Record<string, { label: string; className: string }> = {
  MENUNGGU_ACC: { label: "Menunggu ACC", className: "badge-warning" },
  MENUNGGU: { label: "Menunggu", className: "badge-warning" },
  DIKIRIM: { label: "Dikirim", className: "badge-info" },
  DITERIMA: { label: "Diterima", className: "badge-success" },
  DIBATALKAN: { label: "Dibatalkan", className: "badge-danger" },
};

export default function PemesananPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const { data: pemesananList, isLoading } = useQuery({
    queryKey: ["pemesanan"],
    queryFn: async () => { const res = await fetch("/api/pemesanan"); return res.json(); },
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>Kelola pemesanan obat ke supplier</p>
        {isAdmin && (
          <Link href="/pemesanan/buat" className="btn btn-primary">
            <Plus size={16} /> Buat Pemesanan
          </Link>
        )}
      </div>

      <div className="card">
        {isLoading ? (
          <div style={{ padding: "24px" }}>{[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: "56px", margin: "8px 0", borderRadius: "8px" }} />)}</div>
        ) : !pemesananList || pemesananList.length === 0 ? (
          <div style={{ padding: "60px", textAlign: "center", color: "var(--text-muted)" }}>
            <ClipboardList size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
            <p style={{ fontWeight: 600 }}>Belum ada pemesanan</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID Pesanan</th>
                  <th>Tanggal</th>
                  <th>Supplier</th>
                  <th>Jumlah Item</th>
                  <th>Total</th>
                  <th>Dibuat Oleh</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pemesananList.map((p: { id: string; tanggalPesan: string; supplier: { nama: string }; user: { nama: string }; detail: { jumlahPesan: number; hargaSatuan: number | string }[]; status: string }) => {
                  const total = p.detail.reduce((sum, d) => sum + d.jumlahPesan * Number(d.hargaSatuan), 0);
                  const st = statusMap[p.status] || statusMap.MENUNGGU;
                  return (
                    <tr key={p.id} onClick={() => router.push(`/pemesanan/${p.id}`)} style={{ cursor: "pointer" }}>
                      <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{p.id.slice(0, 8)}...</td>
                      <td>{formatDateShort(p.tanggalPesan)}</td>
                      <td style={{ fontWeight: 600 }}>{p.supplier.nama}</td>
                      <td>{p.detail.length} item</td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(total)}</td>
                      <td>{p.user.nama}</td>
                      <td><span className={`badge ${st.className}`}>{st.label}</span></td>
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
