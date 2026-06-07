// components/layout/Navbar.tsx
"use client";

import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Bell, LogOut, User, ChevronDown } from "lucide-react";
import { useState, useEffect, useRef } from "react";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/obat": "Data Obat",
  "/obat/tambah": "Tambah Obat",
  "/supplier": "Data Supplier",
  "/supplier/tambah": "Tambah Supplier",
  "/stok": "Monitoring Stok",
  "/stok/masuk": "Input Stok Masuk",
  "/stok/masuk/riwayat": "Riwayat Stok Masuk",
  "/stok/adjustment": "Adjustment Stok",
  "/pemesanan": "Pemesanan",
  "/pemesanan/buat": "Buat Pemesanan",
  "/transaksi/riwayat": "Riwayat Transaksi",
  "/notifikasi": "Notifikasi",
  "/laporan": "Laporan & Analisis",
  "/settings/users": "Manajemen User",
  "/settings/profil": "Profil Saya",
};

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const res = await fetch("/api/notifikasi");
        if (res.ok) {
          const data = await res.json();
          setUnreadCount(data.unreadCount || 0);
        }
      } catch (err) {
        console.error("Failed to fetch unread count:", err);
      }
    }

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const pageTitle =
    pageTitles[pathname] ||
    Object.entries(pageTitles).find(([key]) =>
      pathname.startsWith(key)
    )?.[1] ||
    "Dashboard";

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      style={{
        height: "72px",
        background: "var(--bg-card)",
        borderBottom: "1px solid var(--border-color)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 32px",
        position: "sticky",
        top: 0,
        zIndex: 40,
        boxShadow: "var(--shadow-sm)",
      }}
    >
      {/* Page Title */}
      <h1 style={{ fontSize: "20px", fontWeight: 700, color: "var(--text-primary)" }}>
        {pageTitle}
      </h1>

      {/* Right Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        {/* Notification Bell */}
        <Link
          href="/notifikasi"
          style={{
            position: "relative",
            padding: "10px",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--text-secondary)",
            textDecoration: "none",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--bg-secondary)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
          }}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span
              style={{
                position: "absolute",
                top: "8px",
                right: "8px",
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "var(--status-danger)",
                border: "2px solid var(--bg-card)",
              }}
            />
          )}
        </Link>

        {/* Profile Dropdown */}
        <div ref={dropdownRef} style={{ position: "relative" }}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "6px 12px 6px 6px",
              borderRadius: "10px",
              border: "1px solid var(--border-color)",
              background: "var(--bg-card)",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--bg-secondary)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "var(--bg-card)";
            }}
          >
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #2563EB, #3B82F6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <User size={18} color="white" />
            </div>
            <div style={{ textAlign: "left" }}>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  lineHeight: 1.2,
                }}
              >
                {session?.user?.name || "User"}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {session?.user?.role || "—"}
              </div>
            </div>
            <ChevronDown
              size={14}
              color="var(--text-muted)"
              style={{
                transition: "transform 0.2s ease",
                transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
              }}
            />
          </button>

          {dropdownOpen && (
            <div
              className="animate-fade-in"
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 8px)",
                width: "200px",
                background: "var(--bg-card)",
                borderRadius: "12px",
                border: "1px solid var(--border-color)",
                boxShadow: "var(--shadow-lg)",
                overflow: "hidden",
                zIndex: 100,
              }}
            >
              <Link
                href="/settings/profil"
                onClick={() => setDropdownOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 16px",
                  fontSize: "13px",
                  color: "var(--text-primary)",
                  textDecoration: "none",
                  transition: "background 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--bg-secondary)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <User size={16} /> Profil Saya
              </Link>
              <div
                style={{
                  height: "1px",
                  background: "var(--border-color)",
                }}
              />
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 16px",
                  fontSize: "13px",
                  color: "var(--status-danger)",
                  background: "transparent",
                  border: "none",
                  width: "100%",
                  cursor: "pointer",
                  transition: "background 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--status-danger-bg)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <LogOut size={16} /> Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
