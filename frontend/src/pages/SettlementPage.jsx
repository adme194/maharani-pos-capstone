import { useState, useEffect, useCallback } from "react";
import { Download, CreditCard, RefreshCw, Loader2, X, CheckCircle2 } from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah, formatTanggal } from "../utils/formatters";

const TODAY_ISO = new Date().toISOString().slice(0, 10);

export default function SettlementPage() {
  const { showToast } = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSupplier, setSelectedSupplier] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modal Catat Pembayaran (Cicil / Lunas)
  const [payTarget, setPayTarget] = useState(null);
  const [nominalBayar, setNominalBayar] = useState("");
  const [metodeBayar, setMetodeBayar] = useState("Transfer Bank");
  const [tglBayar, setTglBayar] = useState(TODAY_ISO);
  const [paying, setPaying] = useState(false);

  const fetchSettlementData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedSupplier !== "ALL") params.id_supplier = selectedSupplier;
      if (statusFilter !== "ALL") params.status_tagihan = statusFilter;

      const [supRes, batchRes] = await Promise.all([
        axiosClient.get("/suppliers"),
        axiosClient.get("/consignments", { params }),
      ]);
      setSuppliers(supRes.data.data || []);
      setBatches(batchRes.data.data || []);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [selectedSupplier, statusFilter, showToast]);

  useEffect(() => {
    fetchSettlementData();
  }, [fetchSettlementData]);

  const totalTagihan = batches.reduce((sum, b) => sum + b.total_tagihan_supplier, 0);
  const totalTerbayar = batches.reduce((sum, b) => sum + b.tagihan_terbayar, 0);
  const totalSisaHutang = batches.reduce((sum, b) => sum + b.sisa_hutang_tagihan, 0);

  const handleOpenPayModal = (batch) => {
    setPayTarget(batch);
    setNominalBayar(batch.sisa_hutang_tagihan);
    setMetodeBayar("Transfer Bank");
    setTglBayar(TODAY_ISO);
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await axiosClient.patch(`/consignments/${payTarget.no_batch}/settlement`, {
        nominal_bayar: Number(nominalBayar),
        metode_pembayaran: metodeBayar,
        tgl_bayar_tagihan: tglBayar,
      });
      showToast(res.data.message, "success");
      setPayTarget(null);
      fetchSettlementData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setPaying(false);
    }
  };

  const handleExportCSV = () => {
    if (batches.length === 0) {
      showToast("Tidak ada data untuk diekspor.", "error");
      return;
    }
    const headers = [
      "no_batch,periode_rekon,id_supplier,nama_supplier,kode_sku,nama_produk,qty_terjual_pos,harga_setor_supplier,total_tagihan_supplier,tagihan_terbayar,sisa_hutang_tagihan,status_tagihan,metode_pembayaran",
    ];
    const rows = batches.map(
      (b) =>
        `${b.no_batch},"${b.periode_rekon}",${b.id_supplier},"${b.nama_supplier}",${b.kode_sku},"${b.nama_produk}",${b.qty_terjual_pos},${b.harga_setor_supplier},${b.total_tagihan_supplier},${b.tagihan_terbayar},${b.sisa_hutang_tagihan},"${b.status_tagihan}","${b.metode_pembayaran}"`
    );
    const blob = new Blob([[...headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekonsiliasi_Tagihan_${selectedSupplier}_${TODAY_ISO}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("File CSV rekonsiliasi tagihan berhasil diunduh.", "success");
  };

  return (
    <div className="space-y-6">
      {/* Bar Filter & Ekspor */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-3 justify-between lg:items-end">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Filter Mitra Supplier
            </label>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Mitra Supplier ({suppliers.length} UMKM)</option>
              {suppliers.map((s) => (
                <option key={s.id_supplier} value={s.id_supplier}>
                  {s.id_supplier} — {s.nama_supplier}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Filter Status Tagihan
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">Semua Status</option>
              <option value="Belum Dibayar">Belum Dibayar</option>
              <option value="Bayar Sebagian (Cicil)">Bayar Sebagian (Cicil)</option>
              <option value="Lunas">Lunas</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchSettlementData}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <RefreshCw size={14} /> Muat Ulang
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition"
          >
            <Download size={15} /> Ekspor Rekap CSV
          </button>
        </div>
      </div>

      {/* Ringkasan Keuangan Sesuai Filter */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Total Tagihan Pemasok</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatRupiah(totalTagihan)}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Sudah Terbayar</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {formatRupiah(totalTerbayar)}
          </p>
        </div>
        <div className="bg-rose-50 p-5 rounded-xl border border-rose-200 shadow-sm">
          <p className="text-xs font-semibold text-rose-800">Sisa Hutang Wajib Bayar</p>
          <p className="text-2xl font-bold text-rose-700 mt-1">
            {formatRupiah(totalSisaHutang)}
          </p>
        </div>
      </div>

      {/* Tabel Rekonsiliasi Tagihan */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center items-center gap-2 text-slate-500 text-sm">
            <Loader2 size={20} className="animate-spin text-amber-500" /> Memuat data tagihan pemasok...
          </div>
        ) : batches.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada tagihan yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Batch & Periode</th>
                  <th className="px-4 py-3">Supplier & Produk</th>
                  <th className="px-4 py-3 text-center">Terjual</th>
                  <th className="px-4 py-3 text-right">Total Tagihan</th>
                  <th className="px-4 py-3 text-right">Terbayar</th>
                  <th className="px-4 py-3 text-right">Sisa Hutang</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.no_batch} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-xs font-bold text-slate-900">{b.no_batch}</p>
                      <p className="text-[11px] text-slate-500">{b.periode_rekon}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{b.nama_produk}</p>
                      <p className="text-xs text-slate-500">{b.nama_supplier}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">{b.qty_terjual_pos}</td>
                    <td className="px-4 py-3 text-right text-xs">
                      {formatRupiah(b.total_tagihan_supplier)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-emerald-700 font-medium">
                      {formatRupiah(b.tagihan_terbayar)}
                      {b.tgl_bayar_tagihan && (
                        <span className="block text-[10px] text-slate-400">
                          {formatTanggal(b.tgl_bayar_tagihan)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-xs text-rose-600">
                      {formatRupiah(b.sisa_hutang_tagihan)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          b.status_tagihan === "Lunas"
                            ? "bg-emerald-100 text-emerald-700"
                            : b.status_tagihan === "Belum Dibayar"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {b.status_tagihan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {b.sisa_hutang_tagihan > 0 ? (
                        <button
                          onClick={() => handleOpenPayModal(b)}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg inline-flex items-center gap-1"
                        >
                          <CreditCard size={13} /> Bayar / Cicil
                        </button>
                      ) : b.total_tagihan_supplier > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold">
                          <CheckCircle2 size={14} /> Selesai
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Belum terjual</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Catat Pembayaran Tagihan */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitPayment}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Catat Pembayaran Tagihan Pemasok
                </h3>
                <p className="text-xs text-slate-500">
                  {payTarget.no_batch} • {payTarget.nama_supplier}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex justify-between items-center text-xs">
              <span className="text-rose-800 font-medium">Sisa Hutang Batch Ini</span>
              <span className="text-base font-bold text-rose-700">
                {formatRupiah(payTarget.sisa_hutang_tagihan)}
              </span>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-700">Nominal Dibayarkan (Rp)</label>
                <button
                  type="button"
                  onClick={() => setNominalBayar(payTarget.sisa_hutang_tagihan)}
                  className="text-[11px] font-semibold text-amber-600 hover:underline"
                >
                  Isi Lunas Penuh
                </button>
              </div>
              <input
                type="number"
                min="1"
                max={payTarget.sisa_hutang_tagihan}
                required
                value={nominalBayar}
                onChange={(e) => setNominalBayar(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={metodeBayar}
                  onChange={(e) => setMetodeBayar(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="Tunai">Tunai</option>
                  <option value="QRIS Bisnis">QRIS Bisnis</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Tanggal Bayar
                </label>
                <input
                  type="date"
                  required
                  value={tglBayar}
                  onChange={(e) => setTglBayar(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={paying}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5"
              >
                {paying && <Loader2 size={14} className="animate-spin" />}
                <span>Simpan Pembayaran</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}