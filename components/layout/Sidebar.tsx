// components/layout/Sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Pill,
  Truck,
  Package,
  PackagePlus,
  ShoppingCart,
  ClipboardList,
  Bell,
  BarChart3,
  Users,
  UserCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const menuItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["ADMIN", "APOTEKER"] },
  { label: "Data Obat", href: "/obat", icon: Pill, roles: ["ADMIN", "APOTEKER"] },
  { label: "Data Supplier", href: "/supplier", icon: Truck, roles: ["ADMIN", "APOTEKER"] },
  { label: "Monitoring Stok", href: "/stok", icon: Package, roles: ["ADMIN", "APOTEKER"] },
  { label: "Transaksi", href: "/transaksi", icon: ShoppingCart, roles: ["ADMIN", "APOTEKER"] },
  { label: "Riwayat Transaksi", href: "/transaksi/riwayat", icon: ClipboardList, roles: ["ADMIN", "APOTEKER"] },
  { label: "Pemesanan", href: "/pemesanan", icon: PackagePlus, roles: ["ADMIN", "APOTEKER"] },
  { label: "Notifikasi", href: "/notifikasi", icon: Bell, roles: ["ADMIN", "APOTEKER"] },
  { label: "Laporan", href: "/laporan", icon: BarChart3, roles: ["ADMIN", "APOTEKER"] },
  { label: "Manajemen User", href: "/settings/users", icon: Users, roles: ["ADMIN"] },
  { label: "Profil", href: "/settings/profil", icon: UserCircle, roles: ["ADMIN", "APOTEKER"] },
];

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userRole = session?.user?.role || "APOTEKER";
  const filteredMenu = menuItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside
      style={{
        width: collapsed ? "72px" : "260px",
        minHeight: "100vh",
        background: "var(--sidebar-bg)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 50,
        borderRight: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      {/* Brand + Toggle Button */}
      <div
        style={{
          padding: collapsed ? "20px 12px" : "20px 20px 20px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          minHeight: "72px",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", overflow: "hidden" }}>
          <div
            style={{
              width: "36px", height: "36px", borderRadius: "10px",
              background: "linear-gradient(135deg, #2563EB, #3B82F6)",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}
          >
            <Pill size={20} color="white" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <div style={{ fontSize: "14px", fontWeight: 700, color: "white", lineHeight: 1.2 }}>Apotek Kampar</div>
              <div style={{ fontSize: "11px", color: "#64748B" }}>Medika Admin</div>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={onToggle}
            title="Tutup sidebar"
            style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              width: "28px", height: "28px", borderRadius: "8px",
              background: "rgba(255,255,255,0.08)", border: "none",
              color: "var(--sidebar-text)", cursor: "pointer",
              transition: "all 0.2s ease", flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--sidebar-hover)"; e.currentTarget.style.color = "white"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.color = "var(--sidebar-text)"; }}
          >
            <ChevronLeft size={16} />
          </button>
        )}
        {collapsed && (
          <button
            onClick={onToggle}
            title="Buka sidebar"
            style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              width: "36px", height: "36px", borderRadius: "10px",
              background: "transparent", border: "none",
              color: "var(--sidebar-text)", cursor: "pointer",
              transition: "all 0.2s ease", marginTop: "8px",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--sidebar-hover)"; e.currentTarget.style.color = "white"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--sidebar-text)"; }}
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        style={{
          flex: 1, padding: "12px 8px", paddingBottom: "60px",
          display: "flex", flexDirection: "column", gap: "2px", overflowY: "auto",
        }}
      >
        {filteredMenu.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(collapsed ? "" : "animate-fade-in")}
              style={{
                display: "flex", alignItems: "center", gap: "12px",
                padding: collapsed ? "12px 16px" : "10px 16px",
                borderRadius: "10px", fontSize: "13px",
                fontWeight: isActive ? 600 : 500,
                color: isActive ? "var(--sidebar-text-active)" : "var(--sidebar-text)",
                background: isActive ? "var(--sidebar-active)" : "transparent",
                transition: "all 0.2s ease", textDecoration: "none",
                justifyContent: collapsed ? "center" : "flex-start",
              }}
              onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.background = "var(--sidebar-hover)"; e.currentTarget.style.color = "var(--sidebar-text-active)"; } }}
              onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--sidebar-text)"; } }}
            >
              <Icon size={20} style={{ flexShrink: 0 }} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
