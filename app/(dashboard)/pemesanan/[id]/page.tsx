// app/(dashboard)/pemesanan/[id]/page.tsx — Detail Pemesanan + Konfirmasi Terima
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Loader2, PackageCheck, CheckCircle2, X } from "lucide-react";
import Link from "next/link";
import { formatDate, formatCurrency } from "@/lib/utils";
import { useState } from "react";

const statusFlow = ["MENUNGGU_ACC", "MENUNGGU", "DIKIRIM", "DITERIMA"];
const statusMap: Record<string, { label: string; className: string }> = {
  MENUNGGU_ACC: { label: "Menunggu ACC", className: "badge-warning" },
  MENUNGGU: { label: "Menunggu", className: "badge-warning" },
  DIKIRIM: { label: "Dikirim", className: "badge-info" },
  DITERIMA: { label: "Diterima", className: "badge-success" },
  DIBATALKAN: { label: "Dibatalkan", className: "badge-danger" },
};

interface DetailItem {
  id: string;
  obat: { kode: string; nama: string; satuan: string };
  jumlahPesan: number;
  hargaSatuan: number | string;
}

interface BatchInput {
  detailId: string;
  noBatch: string;
  tanggalKadaluarsa: string;
}

export default function DetailPemesananPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const isApoteker = session?.user?.role === "APOTEKER";

  const [showTerimaForm, setShowTerimaForm] = useState(false);
  const [batchInputs, setBatchInputs] = useState<BatchInput[]>([]);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const { data: po, isLoading } = useQuery({
    queryKey: ["pemesanan", id],
    queryFn: async () => { const res = await fetch(`/api/pemesanan/${id}`); if (!res.ok) throw new Error("Not found"); return res.json(); },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ status, items }: { status: string; items?: BatchInput[] }) => {
      const res = await fetch(`/api/pemesanan/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, items }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal update");
      }
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["pemesanan", id] });
      queryClient.invalidateQueries({ queryKey: ["pemesanan"] });
      queryClient.invalidateQueries({ queryKey: ["stok"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["notifikasi"] });
      if (vars.status === "DITERIMA") {
        setSuccessMsg("Pesanan berhasil diterima! Stok obat telah diperbarui.");
        setShowTerimaForm(false);
        setTimeout(() => setSuccessMsg(""), 8000);
      }
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(""), 8000);
    },
  });

  // Initialize batch inputs when opening the form
  const openTerimaForm = () => {
    if (!po) return;
    setBatchInputs(
      po.detail.map((d: DetailItem) => ({
        detailId: d.id,
        noBatch: "",
        tanggalKadaluarsa: "",
      }))
    );
    setShowTerimaForm(true);
    setErrorMsg("");
  };

  const updateBatchInput = (index: number, field: "noBatch" | "tanggalKadaluarsa", value: string) => {
    const updated = [...batchInputs];
    updated[index] = { ...updated[index], [field]: value };
    setBatchInputs(updated);
  };

  const handleTerima = () => {
    // Validate all fields filled
    for (let i = 0; i < batchInputs.length; i++) {
      if (!batchInputs[i].noBatch.trim()) {
        setErrorMsg(`Nomor batch untuk item ${i + 1} wajib diisi`);
        return;
      }
      if (!batchInputs[i].tanggalKadaluarsa) {
        setErrorMsg(`Tanggal kadaluarsa untuk item ${i + 1} wajib diisi`);
        return;
      }
    }
    setErrorMsg("");
    if (confirm("Konfirmasi penerimaan barang? Stok akan otomatis diperbarui.")) {
      updateStatus.mutate({ status: "DITERIMA", items: batchInputs });
    }
  };

  if (isLoading) return <div className="skeleton" style={{ height: "400px", borderRadius: "16px" }} />;
  if (!po) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Pemesanan tidak ditemukan</div>;

  const currentIdx = statusFlow.indexOf(po.status);
  const nextStatus = currentIdx >= 0 && currentIdx < statusFlow.length - 1 ? statusFlow[currentIdx + 1] : null;
  const total = po.detail.reduce((sum: number, d: DetailItem) => sum + d.jumlahPesan * Number(d.hargaSatuan), 0);
  const st = statusMap[po.status] || statusMap.MENUNGGU;

  // Can show "Konfirmasi Diterima" when status is DIKIRIM
  const canConfirmReceive = po.status === "DIKIRIM" && isAdmin;

  return (
    <div style={{ maxWidth: "800px" }}>
      <Link href="/pemesanan" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "20px" }}>
        <ArrowLeft size={16} /> Kembali
      </Link>

      {/* Success / Error Messages */}
      {successMsg && (
        <div className="animate-fade-in" style={{ background: "var(--status-success-bg)", border: "1px solid #BBF7D0", borderRadius: "12px", padding: "16px 20px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "12px", color: "#15803D", fontWeight: 500 }}>
          <CheckCircle2 size={20} /> {successMsg}
          <button onClick={() => setSuccessMsg("")} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#15803D" }}><X size={16} /></button>
        </div>
      )}
      {errorMsg && (
        <div className="animate-fade-in" style={{ background: "var(--status-danger-bg)", border: "1px solid #FECACA", borderRadius: "12px", padding: "16px 20px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "12px", color: "#DC2626", fontWeight: 500 }}>
          {errorMsg}
          <button onClick={() => setErrorMsg("")} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#DC2626" }}><X size={16} /></button>
        </div>
      )}

      {/* Status Progress Bar */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-body" style={{ padding: "20px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {statusFlow.map((s, i) => {
              const reached = statusFlow.indexOf(po.status) >= i;
              const isCurrent = po.status === s;
              const isCancelled = po.status === "DIBATALKAN";
              return (
                <div key={s} style={{ display: "flex", alignItems: "center", flex: i < statusFlow.length - 1 ? 1 : "none" }}>
                  <div style={{
                    width: "32px", height: "32px", borderRadius: "50%",
                    background: isCancelled ? "#FEE2E2" : reached ? "var(--accent-primary)" : "var(--bg-secondary)",
                    color: isCancelled ? "var(--status-danger)" : reached ? "white" : "var(--text-muted)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "12px", fontWeight: 700,
                    border: isCurrent && !isCancelled ? "3px solid var(--accent-light)" : "none",
                  }}>
                    {i + 1}
                  </div>
                  <span style={{
                    fontSize: "11px", fontWeight: isCurrent ? 700 : 500, marginLeft: "8px",
                    color: isCancelled ? "var(--status-danger)" : reached ? "var(--text-primary)" : "var(--text-muted)",
                  }}>
                    {statusMap[s].label}
                  </span>
                  {i < statusFlow.length - 1 && (
                    <div style={{
                      flex: 1, height: "2px", margin: "0 12px",
                      background: statusFlow.indexOf(po.status) > i ? "var(--accent-primary)" : "var(--border-color)",
                    }} />
                  )}
                </div>
              );
            })}
          </div>
          {po.status === "DIBATALKAN" && (
            <p style={{ fontSize: "13px", color: "var(--status-danger)", fontWeight: 600, marginTop: "12px", textAlign: "center" }}>
              Pemesanan ini telah dibatalkan
            </p>
          )}
        </div>
      </div>

      {/* Detail Info */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <div className="card-header">
          <div>
            <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Detail Pemesanan</h2>
            <p style={{ fontSize: "12px", fontFamily: "monospace", color: "var(--text-muted)" }}>ID: {po.id}</p>
          </div>
          <span className={`badge ${st.className}`}>{st.label}</span>
        </div>
        <div className="card-body">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "24px" }}>
            <div><label className="form-label">Supplier</label><p style={{ fontSize: "15px", fontWeight: 600 }}>{po.supplier.nama}</p></div>
            <div><label className="form-label">Dibuat Oleh</label><p style={{ fontSize: "15px", fontWeight: 500 }}>{po.user.nama}</p></div>
            <div><label className="form-label">Tanggal Pesan</label><p style={{ fontSize: "15px" }}>{formatDate(po.tanggalPesan)}</p></div>
            <div><label className="form-label">Tanggal Diterima</label><p style={{ fontSize: "15px" }}>{po.tanggalDiterima ? formatDate(po.tanggalDiterima) : "—"}</p></div>
            {po.keterangan && <div style={{ gridColumn: "1 / -1" }}><label className="form-label">Keterangan</label><p style={{ fontSize: "14px" }}>{po.keterangan}</p></div>}
          </div>

          {/* Status actions */}
          {(isAdmin || isApoteker) && po.status !== "DIBATALKAN" && po.status !== "DITERIMA" && (
            <div style={{ display: "flex", gap: "8px", paddingTop: "16px", borderTop: "1px solid var(--border-color)" }}>
              {po.status === "MENUNGGU_ACC" && isApoteker && (
                <>
                  <button className="btn btn-primary btn-sm" style={{ background: "var(--status-success)", borderColor: "var(--status-success)" }} onClick={() => updateStatus.mutate({ status: "MENUNGGU" })} disabled={updateStatus.isPending}>
                    {updateStatus.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
                    Setujui Pemesanan (ACC)
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => { if (confirm("Tolak pemesanan ini?")) updateStatus.mutate({ status: "DIBATALKAN" }); }} disabled={updateStatus.isPending}>
                    Tolak
                  </button>
                </>
              )}
              {po.status === "MENUNGGU_ACC" && isAdmin && (
                <button className="btn btn-danger btn-sm" onClick={() => { if (confirm("Batalkan pemesanan ini?")) updateStatus.mutate({ status: "DIBATALKAN" }); }} disabled={updateStatus.isPending}>
                  Batalkan
                </button>
              )}
              {po.status !== "MENUNGGU_ACC" && isAdmin && (
                <>
                  {/* For DIKIRIM → DITERIMA, show the batch form instead */}
                  {canConfirmReceive ? (
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ background: "var(--status-success)" }}
                      onClick={openTerimaForm}
                      disabled={showTerimaForm}
                    >
                      <PackageCheck size={14} /> Konfirmasi Barang Diterima
                    </button>
                  ) : nextStatus && nextStatus !== "DITERIMA" ? (
                    <button className="btn btn-primary btn-sm" onClick={() => updateStatus.mutate({ status: nextStatus })} disabled={updateStatus.isPending}>
                      {updateStatus.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
                      Ubah ke {statusMap[nextStatus]?.label}
                    </button>
                  ) : null}
                  <button className="btn btn-danger btn-sm" onClick={() => { if (confirm("Batalkan pemesanan ini?")) updateStatus.mutate({ status: "DIBATALKAN" }); }}>
                    Batalkan
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── Form Konfirmasi Penerimaan (Batch Input) ─── */}
      {showTerimaForm && (
        <div className="card animate-fade-in" style={{ marginBottom: "20px", border: "2px solid var(--status-success)" }}>
          <div className="card-header" style={{ background: "var(--status-success-bg)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{
                width: "36px", height: "36px", borderRadius: "10px",
                background: "linear-gradient(135deg, #059669, #10B981)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <PackageCheck size={18} color="white" />
              </div>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#15803D" }}>Konfirmasi Penerimaan Barang</h3>
                <p style={{ fontSize: "12px", color: "#15803D", opacity: 0.8 }}>Isi nomor batch dan tanggal kadaluarsa untuk setiap item</p>
              </div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowTerimaForm(false)}
              style={{ color: "#15803D" }}
            >
              <X size={16} />
            </button>
          </div>
          <div className="card-body">
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {po.detail.map((d: DetailItem, idx: number) => (
                <div
                  key={d.id}
                  style={{
                    background: "var(--bg-secondary)",
                    borderRadius: "12px",
                    padding: "16px 20px",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  {/* Item header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <div>
                      <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
                        {d.obat.nama}
                      </p>
                      <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        {d.obat.kode} · {d.jumlahPesan} {d.obat.satuan}
                      </p>
                    </div>
                    <span className="badge badge-info" style={{ fontSize: "13px", padding: "4px 14px" }}>
                      {d.jumlahPesan} unit
                    </span>
                  </div>
                  {/* Batch inputs */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label className="form-label">Nomor Batch *</label>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="Contoh: BT-AMX-2026A"
                        value={batchInputs[idx]?.noBatch || ""}
                        onChange={(e) => updateBatchInput(idx, "noBatch", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Tanggal Kadaluarsa *</label>
                      <input
                        className="form-input"
                        type="date"
                        value={batchInputs[idx]?.tanggalKadaluarsa || ""}
                        onChange={(e) => updateBatchInput(idx, "tanggalKadaluarsa", e.target.value)}
                        min={new Date().toISOString().split("T")[0]}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Submit button */}
            <div style={{ display: "flex", gap: "8px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid var(--border-color)" }}>
              <button
                className="btn btn-primary"
                style={{ background: "var(--status-success)", flex: 1, padding: "14px" }}
                onClick={handleTerima}
                disabled={updateStatus.isPending}
              >
                {updateStatus.isPending ? (
                  <><Loader2 size={16} className="animate-spin" /> Memproses...</>
                ) : (
                  <><PackageCheck size={16} /> Konfirmasi & Update Stok</>
                )}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setShowTerimaForm(false)}
                disabled={updateStatus.isPending}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Items */}
      <div className="card">
        <div className="card-header"><h3 style={{ fontSize: "16px", fontWeight: 700 }}>Item Pesanan ({po.detail.length})</h3></div>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr><th>Kode</th><th>Nama Obat</th><th>Jumlah</th><th>Harga Satuan</th><th>Subtotal</th></tr>
            </thead>
            <tbody>
              {po.detail.map((d: DetailItem) => (
                <tr key={d.id}>
                  <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{d.obat.kode}</td>
                  <td style={{ fontWeight: 600 }}>{d.obat.nama}</td>
                  <td>{d.jumlahPesan}</td>
                  <td>{formatCurrency(Number(d.hargaSatuan))}</td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(d.jumlahPesan * Number(d.hargaSatuan))}</td>
                </tr>
              ))}
              <tr style={{ background: "var(--bg-secondary)" }}>
                <td colSpan={4} style={{ textAlign: "right", fontWeight: 700 }}>Total</td>
                <td style={{ fontWeight: 800, fontSize: "16px", color: "var(--accent-primary)" }}>{formatCurrency(total)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
