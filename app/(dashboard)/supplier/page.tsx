// app/(dashboard)/supplier/page.tsx — Daftar Supplier
"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Plus, Truck, Phone, Mail, MapPin } from "lucide-react";
import Link from "next/link";

export default function SupplierPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const { data: suppliers, isLoading } = useQuery({
    queryKey: ["supplier"],
    queryFn: async () => {
      const res = await fetch("/api/supplier");
      if (!res.ok) throw new Error("Gagal memuat data");
      return res.json();
    },
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>Kelola data supplier dan distributor obat</p>
        {isAdmin && (
          <Link href="/supplier/tambah" className="btn btn-primary">
            <Plus size={16} /> Tambah Supplier
          </Link>
        )}
      </div>

      {isLoading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: "180px", borderRadius: "16px" }} />)}
        </div>
      ) : !suppliers || suppliers.length === 0 ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "var(--text-muted)" }}>
          <Truck size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
          <p style={{ fontWeight: 600, fontSize: "16px" }}>Belum ada data supplier</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
          {suppliers.map((s: { id: string; nama: string; kontak: string; email: string | null; alamat: string; leadTimeDefault: number }) => (
            <div key={s.id} className="card" style={{ cursor: "pointer", transition: "all 0.2s ease" }} onClick={() => router.push(`/supplier/${s.id}`)}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "var(--shadow-md)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "var(--shadow-card)"; e.currentTarget.style.transform = "translateY(0)"; }}
            >
              <div className="card-body">
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "var(--accent-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Truck size={22} color="var(--accent-primary)" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: 700 }}>{s.nama}</h3>
                    <span className="badge badge-info">Lead Time: {s.leadTimeDefault} hari</span>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", color: "var(--text-secondary)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Phone size={14} /> {s.kontak}
                  </div>
                  {s.email && (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Mail size={14} /> {s.email}
                    </div>
                  )}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <MapPin size={14} style={{ marginTop: "2px", flexShrink: 0 }} /> {s.alamat}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
