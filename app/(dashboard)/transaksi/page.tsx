// app/(dashboard)/transaksi/page.tsx — Simulasi Kasir / Transaksi Penjualan
"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Receipt,
  Package,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  X,
  Loader2,
  History,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface CartItem {
  obatId: string;
  obatNama: string;
  obatKode: string;
  batchId: string;
  noBatch: string;
  jumlahSisa: number;
  tanggalKadaluarsa: string;
  jumlah: number;
  hargaJual: number;
}

type ObatItem = {
  id: string;
  kode: string;
  nama: string;
  satuan: string;
  stokSaatIni: number;
  hargaBeli: number;
  stokMinimum: number;
};

type BatchItem = {
  id: string;
  noBatch: string;
  jumlahSisa: number;
  tanggalKadaluarsa: string;
};

export default function TransaksiPage() {
  const queryClient = useQueryClient();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedObatId, setSelectedObatId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [jumlah, setJumlah] = useState("1");
  const [hargaJual, setHargaJual] = useState("0");
  const [namaPasien, setNamaPasien] = useState("");
  const [catatan, setCatatan] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const { data: obatList } = useQuery<ObatItem[]>({
    queryKey: ["obat-transaksi"],
    queryFn: async () => {
      const res = await fetch("/api/obat");
      return res.json();
    },
  });

  const { data: batches } = useQuery<BatchItem[]>({
    queryKey: ["batches-transaksi", selectedObatId],
    queryFn: async () => {
      if (!selectedObatId) return [];
      const res = await fetch(`/api/stok/batch/${selectedObatId}`);
      return res.json();
    },
    enabled: !!selectedObatId,
  });

  const selectedObat = obatList?.find((o) => o.id === selectedObatId);
  const selectedBatch = batches?.find((b) => b.id === selectedBatchId);

  const handleObatChange = (obatId: string) => {
    setSelectedObatId(obatId);
    setSelectedBatchId("");
    setJumlah("1");
    if (obatId) {
      const obat = obatList?.find((o) => o.id === obatId);
      if (obat) setHargaJual(String(Number(obat.hargaBeli)));
    }
  };

  const handleAddToCart = () => {
    if (!selectedObatId || !selectedBatchId || !jumlah) return;
    if (!selectedObat || !selectedBatch) return;
    const qty = Number(jumlah);
    if (qty <= 0 || qty > selectedBatch.jumlahSisa) return;

    // Cek jika sudah ada kombinasi obat+batch yang sama di cart
    const existingIdx = cart.findIndex(
      (c) => c.obatId === selectedObatId && c.batchId === selectedBatchId
    );

    if (existingIdx >= 0) {
      const newCart = [...cart];
      const newQty = newCart[existingIdx].jumlah + qty;
      if (newQty > selectedBatch.jumlahSisa) return;
      newCart[existingIdx].jumlah = newQty;
      setCart(newCart);
    } else {
      setCart([
        ...cart,
        {
          obatId: selectedObatId,
          obatNama: selectedObat.nama,
          obatKode: selectedObat.kode,
          batchId: selectedBatchId,
          noBatch: selectedBatch.noBatch,
          jumlahSisa: selectedBatch.jumlahSisa,
          tanggalKadaluarsa: selectedBatch.tanggalKadaluarsa,
          jumlah: qty,
          hargaJual: Number(hargaJual),
        },
      ]);
    }

    // Reset form
    setSelectedObatId("");
    setSelectedBatchId("");
    setJumlah("1");
    setHargaJual("0");
  };

  const removeFromCart = (idx: number) => {
    setCart(cart.filter((_, i) => i !== idx));
  };

  const totalTransaksi = cart.reduce((sum, item) => sum + item.jumlah * item.hargaJual, 0);

  const transaksiMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/transaksi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaPasien: namaPasien || "Umum",
          catatan,
          items: cart.map((c) => ({
            obatId: c.obatId,
            batchId: c.batchId,
            jumlah: c.jumlah,
            hargaJual: c.hargaJual,
          })),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Transaksi gagal");
      }
      return res.json();
    },
    onSuccess: () => {
      setSuccessMsg(
        `Transaksi berhasil! ${cart.length} item terjual. Stok telah diperbarui.`
      );
      setCart([]);
      setNamaPasien("");
      setCatatan("");
      setErrorMsg("");
      // Invalidate stok dan prediksi agar data terbaru
      queryClient.invalidateQueries({ queryKey: ["stok"] });
      queryClient.invalidateQueries({ queryKey: ["prediksi"] });
      queryClient.invalidateQueries({ queryKey: ["notifikasi"] });
      queryClient.invalidateQueries({ queryKey: ["obat-transaksi"] });
      setTimeout(() => setSuccessMsg(""), 8000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
    },
  });

  return (
    <div>
      {/* Success / Error Alert */}
      {successMsg && (
        <div
          className="animate-fade-in"
          style={{
            background: "var(--status-success-bg)",
            border: "1px solid #BBF7D0",
            borderRadius: "12px",
            padding: "16px 20px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            color: "#15803D",
            fontWeight: 500,
          }}
        >
          <CheckCircle2 size={20} />
          {successMsg}
          <button
            onClick={() => setSuccessMsg("")}
            style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#15803D" }}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {errorMsg && (
        <div
          className="animate-fade-in"
          style={{
            background: "var(--status-danger-bg)",
            border: "1px solid #FECACA",
            borderRadius: "12px",
            padding: "16px 20px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            color: "#DC2626",
            fontWeight: 500,
          }}
        >
          <AlertCircle size={20} />
          {errorMsg}
          <button
            onClick={() => setErrorMsg("")}
            style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#DC2626" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
          Simulasi pencatatan penjualan obat ke pasien dan pengurangan stok otomatis.
        </p>
        <Link href="/transaksi/riwayat" className="btn btn-secondary btn-sm" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <History size={14} /> Riwayat Transaksi
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "24px", alignItems: "start" }}>
        {/* ─── Panel Kiri: Form Pilih Obat ─── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Info Pasien */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "36px", height: "36px", borderRadius: "10px",
                    background: "linear-gradient(135deg, #2563EB, #3B82F6)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Receipt size={18} color="white" />
                </div>
                <div>
                  <h2 style={{ fontSize: "16px", fontWeight: 700 }}>Info Transaksi</h2>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Isi data pembeli (opsional)</p>
                </div>
              </div>
            </div>
            <div className="card-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <label className="form-label">Nama Pasien / Pembeli</label>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="Contoh: Budi Santoso"
                    value={namaPasien}
                    onChange={(e) => setNamaPasien(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Catatan</label>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="Opsional..."
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Form Tambah Item */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "36px", height: "36px", borderRadius: "10px",
                    background: "linear-gradient(135deg, #059669, #10B981)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Package size={18} color="white" />
                </div>
                <div>
                  <h2 style={{ fontSize: "16px", fontWeight: 700 }}>Tambah Obat</h2>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Pilih obat dan batch yang akan dijual</p>
                </div>
              </div>
            </div>
            <div className="card-body">
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {/* Pilih Obat */}
                <div>
                  <label className="form-label">Obat *</label>
                  <select
                    className="form-input"
                    value={selectedObatId}
                    onChange={(e) => handleObatChange(e.target.value)}
                  >
                    <option value="">-- Pilih Obat --</option>
                    {obatList?.map((o) => (
                      <option key={o.id} value={o.id} disabled={o.stokSaatIni <= 0}>
                        {o.kode} — {o.nama} {o.stokSaatIni <= 0 ? "(Stok Habis)" : `(Stok: ${o.stokSaatIni} ${o.satuan})`}
                      </option>
                    ))}
                  </select>
                  {selectedObat && (
                    <div
                      style={{
                        marginTop: "8px", padding: "10px 14px", background: "var(--bg-secondary)",
                        borderRadius: "8px", display: "flex", gap: "20px", fontSize: "12px",
                      }}
                    >
                      <span>Stok: <strong>{selectedObat.stokSaatIni} {selectedObat.satuan}</strong></span>
                      <span>Min: <strong>{selectedObat.stokMinimum}</strong></span>
                      <span
                        style={{
                          color: selectedObat.stokSaatIni <= selectedObat.stokMinimum ? "var(--status-danger)" : "var(--status-success)",
                          fontWeight: 600,
                        }}
                      >
                        {selectedObat.stokSaatIni <= selectedObat.stokMinimum ? "⚠ Stok Kritis" : "✓ Stok Aman"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Pilih Batch */}
                {selectedObatId && batches && (
                  <div>
                    <label className="form-label">Batch *</label>
                    <select
                      className="form-input"
                      value={selectedBatchId}
                      onChange={(e) => setSelectedBatchId(e.target.value)}
                    >
                      <option value="">-- Pilih Batch --</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id} disabled={b.jumlahSisa <= 0}>
                          {b.noBatch} — Sisa: {b.jumlahSisa} — Exp: {formatDate(b.tanggalKadaluarsa)}
                        </option>
                      ))}
                    </select>
                    {selectedBatch && (
                      <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "6px" }}>
                        Sisa batch ini: <strong style={{ color: "var(--text-primary)" }}>{selectedBatch.jumlahSisa} unit</strong>
                      </p>
                    )}
                  </div>
                )}

                {/* Jumlah & Harga */}
                {selectedBatchId && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label className="form-label">Jumlah *</label>
                      <input
                        className="form-input"
                        type="number"
                        min="1"
                        max={selectedBatch?.jumlahSisa || 1}
                        value={jumlah}
                        onChange={(e) => setJumlah(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Harga Jual / Unit</label>
                      <input
                        className="form-input"
                        type="number"
                        min="0"
                        value={hargaJual}
                        onChange={(e) => setHargaJual(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* Tombol Tambah */}
                <button
                  className="btn btn-primary"
                  onClick={handleAddToCart}
                  disabled={!selectedObatId || !selectedBatchId || !jumlah || Number(jumlah) <= 0}
                  style={{ width: "100%", marginTop: "4px" }}
                >
                  <Plus size={16} />
                  Tambah ke Keranjang
                </button>
              </div>
            </div>
          </div>

          {/* Daftar Obat dengan Stok Kritis */}
          {obatList && obatList.filter((o) => o.stokSaatIni <= o.stokMinimum && o.stokSaatIni > 0).length > 0 && (
            <div
              className="card"
              style={{ border: "1px solid #FECACA" }}
            >
              <div className="card-header" style={{ background: "var(--status-danger-bg)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#DC2626" }}>
                  <AlertCircle size={18} />
                  <span style={{ fontSize: "14px", fontWeight: 700 }}>Perhatian — Obat Stok Kritis</span>
                </div>
              </div>
              <div style={{ padding: "12px 16px" }}>
                {obatList
                  .filter((o) => o.stokSaatIni <= o.stokMinimum && o.stokSaatIni > 0)
                  .map((o) => (
                    <div
                      key={o.id}
                      style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        padding: "8px 0", borderBottom: "1px solid var(--border-color)", fontSize: "13px",
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{o.nama}</span>
                      <span style={{ color: "var(--status-danger)", fontWeight: 700 }}>
                        Sisa: {o.stokSaatIni} {o.satuan}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* ─── Panel Kanan: Keranjang & Struk ─── */}
        <div style={{ position: "sticky", top: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="card">
            <div className="card-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "36px", height: "36px", borderRadius: "10px",
                    background: "linear-gradient(135deg, #7C3AED, #8B5CF6)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <ShoppingCart size={18} color="white" />
                </div>
                <div>
                  <h2 style={{ fontSize: "16px", fontWeight: 700 }}>Keranjang</h2>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{cart.length} item</p>
                </div>
              </div>
            </div>

            {cart.length === 0 ? (
              <div
                style={{
                  padding: "48px 24px",
                  textAlign: "center",
                  color: "var(--text-muted)",
                }}
              >
                <ShoppingCart size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
                <p style={{ fontSize: "14px", fontWeight: 500 }}>Keranjang masih kosong</p>
                <p style={{ fontSize: "12px", marginTop: "4px" }}>Pilih obat dari form kiri</p>
              </div>
            ) : (
              <div>
                <div style={{ maxHeight: "360px", overflowY: "auto" }}>
                  {cart.map((item, idx) => (
                    <div
                      key={idx}
                      className="animate-fade-in"
                      style={{
                        padding: "14px 20px",
                        borderBottom: "1px solid var(--border-color)",
                        display: "flex",
                        gap: "10px",
                        alignItems: "flex-start",
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "2px" }}>
                          {item.obatNama}
                        </p>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>
                          Batch: {item.noBatch} · Exp: {formatDate(item.tanggalKadaluarsa)}
                        </p>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span className="badge badge-info" style={{ fontSize: "11px", padding: "2px 8px" }}>
                            ×{item.jumlah}
                          </span>
                          {item.hargaJual > 0 && (
                            <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                              {formatCurrency(item.hargaJual)}/unit
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        {item.hargaJual > 0 && (
                          <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--accent-primary)", marginBottom: "6px" }}>
                            {formatCurrency(item.jumlah * item.hargaJual)}
                          </p>
                        )}
                        <button
                          onClick={() => removeFromCart(idx)}
                          style={{
                            background: "none", border: "none", cursor: "pointer",
                            color: "var(--status-danger)", padding: "2px",
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total & Info Pasien */}
                <div style={{ padding: "16px 20px", background: "var(--bg-secondary)" }}>
                  {namaPasien && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px", color: "var(--text-secondary)" }}>
                      <span>Pasien</span>
                      <span style={{ fontWeight: 600 }}>{namaPasien}</span>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "14px", color: "var(--text-secondary)", fontWeight: 600 }}>Total</span>
                    <span style={{ fontSize: "20px", fontWeight: 800, color: "var(--text-primary)" }}>
                      {totalTransaksi > 0 ? formatCurrency(totalTransaksi) : "—"}
                    </span>
                  </div>
                </div>

                {/* Tombol Proses */}
                <div style={{ padding: "16px 20px" }}>
                  <button
                    className="btn btn-primary"
                    style={{ width: "100%", padding: "14px", fontSize: "15px" }}
                    onClick={() => {
                      if (confirm(`Proses transaksi untuk ${cart.length} item?`)) {
                        transaksiMutation.mutate();
                      }
                    }}
                    disabled={transaksiMutation.isPending}
                  >
                    {transaksiMutation.isPending ? (
                      <><Loader2 size={18} className="animate-spin" /> Memproses...</>
                    ) : (
                      <><ChevronRight size={18} /> Proses Transaksi</>
                    )}
                  </button>
                  <button
                    className="btn btn-secondary"
                    style={{ width: "100%", marginTop: "8px" }}
                    onClick={() => setCart([])}
                    disabled={transaksiMutation.isPending}
                  >
                    Kosongkan Keranjang
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
