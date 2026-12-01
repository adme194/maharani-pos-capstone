import { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  TrendingUp,
  AlertCircle,
  Layers,
  Package,
  Sparkles,
  Send,
  RefreshCw,
  Loader2,
  AlertTriangle,
  History,
} from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah, formatWaktu } from "../utils/formatters";

export default function DashboardPage() {
  const { showToast } = useToast();

  const [summary, setSummary] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [predictionMeta, setPredictionMeta] = useState({ sumber: "", warning: null });
  const [aiHistory, setAiHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // State form tanya AI Copilot
  const [pertanyaan, setPertanyaan] = useState("");
  const [fiturAi, setFiturAi] = useState("COPILOT_CHAT");
  const [askingAi, setAskingAi] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [sumRes, predRes, histRes] = await Promise.all([
        axiosClient.get("/dashboard/summary"),
        axiosClient.get("/dashboard/predictions"),
        axiosClient.get("/ai/history?limit=10"),
      ]);

      setSummary(sumRes.data.data);
      setPredictions(predRes.data.data || []);
      setPredictionMeta({
        sumber: predRes.data.sumber || "",
        warning: predRes.data.warning || null,
      });
      setAiHistory(histRes.data.data || []);
    } catch (err) {
      const msg = getErrorMessage(err);
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAskAi = async (e, presetPrompt = null, presetFitur = null) => {
    if (e) e.preventDefault();
    const finalQuery = (presetPrompt ?? pertanyaan).trim();
    const finalFitur = presetFitur ?? fiturAi;

    if (finalQuery.length < 3) {
      showToast("Pertanyaan minimal 3 karakter.", "error");
      return;
    }

    setAskingAi(true);
    try {
      const res = await axiosClient.post("/ai/copilot", {
        pertanyaan: finalQuery,
        fitur: finalFitur,
      });

      const newItem = res.data.data;
      setAiHistory((prev) => [newItem, ...prev]);
      setPertanyaan("");

      if (res.data.warning) {
        showToast(res.data.warning, "info", 5500);
      } else {
        showToast("Respons AI Copilot berhasil dibuat & disimpan ke riwayat.", "success");
      }
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setAskingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 size={28} className="animate-spin text-amber-500" />
        <p className="text-sm font-medium">Memuat analitik stok reguler, konsinyasi & AI...</p>
      </div>
    );
  }

  if (errorMsg || !summary) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800 space-y-3">
        <div className="flex items-center gap-2 font-bold">
          <AlertCircle size={18} />
          <span>Gagal memuat data dashboard</span>
        </div>
        <p className="text-sm">{errorMsg}</p>
        <button
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg"
        >
          <RefreshCw size={14} /> Coba Muat Ulang
        </button>
      </div>
    );
  }

  const { kpi_konsinyasi, kpi_reguler, perbandingan_penjualan, peringatan } = summary;

  return (
    <div className="space-y-6">
      {/* Baris KPI Utama — Pemisahan Tegas Konsinyasi vs Stok Reguler */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 text-xs">
            <span>Stok Fisik Konsinyasi</span>
            <Layers size={16} className="text-amber-500" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2">
            {kpi_konsinyasi.total_stok_fisik_pcs} Pcs
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {kpi_konsinyasi.total_batch} batch • {kpi_konsinyasi.total_mitra_supplier} mitra
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-sky-200 bg-sky-50/30 shadow-sm">
          <div className="flex justify-between items-center text-sky-700 text-xs font-medium">
            <span>Stok Reguler (Milik Toko)</span>
            <Package size={16} className="text-sky-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2">
            {kpi_reguler.total_stok_fisik_pcs} Pcs
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {kpi_reguler.total_jenis_produk} SKU • {kpi_reguler.jumlah_produk_menipis} menipis
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 text-xs">
            <span>Laba Komisi Konsinyasi</span>
            <TrendingUp size={16} className="text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-600 mt-2">
            {formatRupiah(kpi_konsinyasi.total_laba_komisi_rp)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Omzet reguler: {formatRupiah(kpi_reguler.total_omzet_rp)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center text-slate-500 text-xs">
            <span>Total Tagihan Pemasok</span>
            <Wallet size={16} className="text-slate-700" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2">
            {formatRupiah(kpi_konsinyasi.total_tagihan_supplier_rp)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Terbayar: {formatRupiah(kpi_konsinyasi.total_terbayar_rp)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/30 shadow-sm">
          <div className="flex justify-between items-center text-rose-700 text-xs font-medium">
            <span>Sisa Hutang Aktif</span>
            <AlertCircle size={16} className="text-rose-500" />
          </div>
          <p className="text-xl font-bold text-rose-600 mt-2">
            {formatRupiah(kpi_konsinyasi.total_sisa_hutang_rp)}
          </p>
          <p className="text-[11px] text-rose-500 mt-1">
            Wajib rekonsiliasi ke pemasok
          </p>
        </div>
      </div>

      {/* Ringkasan Perbandingan Penjualan + Peringatan Cepat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">
            Perbandingan Penjualan POS
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/70">
              <div className="flex justify-between font-semibold text-amber-900">
                <span>Barang Titipan (Konsinyasi)</span>
                <span>{perbandingan_penjualan.konsinyasi.total_unit} pcs</span>
              </div>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {formatRupiah(perbandingan_penjualan.konsinyasi.total_omzet_rp)}
              </p>
              <p className="text-[11px] text-slate-500">
                {perbandingan_penjualan.konsinyasi.jumlah_transaksi} baris transaksi tercatat
              </p>
            </div>
            <div className="p-3 rounded-lg bg-sky-50 border border-sky-200/70">
              <div className="flex justify-between font-semibold text-sky-900">
                <span>Stok Reguler (Milik Toko)</span>
                <span>{perbandingan_penjualan.reguler.total_unit} pcs</span>
              </div>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {formatRupiah(perbandingan_penjualan.reguler.total_omzet_rp)}
              </p>
              <p className="text-[11px] text-slate-500">
                {perbandingan_penjualan.reguler.jumlah_transaksi} baris transaksi tercatat
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">
            Batch Konsinyasi Paling Lambat Laku
          </h3>
          {peringatan.batch_konsinyasi_lambat.length === 0 ? (
            <p className="text-xs text-slate-500">Semua batch aktif bergerak normal.</p>
          ) : (
            <div className="space-y-2">
              {peringatan.batch_konsinyasi_lambat.slice(0, 4).map((b) => (
                <div
                  key={b.no_batch}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {b.nama_produk} ({b.no_batch})
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{b.nama_supplier}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block font-bold text-rose-600">
                      {b.sell_through_rate}%
                    </span>
                    <p className="text-[11px] text-slate-500">Sisa {b.qty_barang_sisa} pcs</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">
            Prioritas Hutang & Stok Toko Menipis
          </h3>
          <div className="space-y-2">
            {peringatan.prioritas_hutang_supplier.slice(0, 3).map((s) => (
              <div
                key={s.id_supplier}
                className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-100 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{s.nama_supplier}</p>
                  <p className="text-[11px] text-slate-500">{s.siklus_tagihan}</p>
                </div>
                <span className="font-bold text-rose-700 shrink-0">
                  {formatRupiah(s.sisa_hutang_aktif_rp)}
                </span>
              </div>
            ))}
            {peringatan.produk_reguler_menipis.length > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Stok Reguler Menipis:</strong>{" "}
                {peringatan.produk_reguler_menipis
                  .map((p) => `${p.nama_produk} (${p.stok_aktif} pcs)`)
                  .join(", ")}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Baris Integrasi: Tabel Prediksi Data Science + Panel Interaktif AI Copilot */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Tabel Prediksi DS */}
        <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Analisis Performa & Prediksi Kuota Titipan (Data Science)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sumber data:{" "}
                <span className="font-semibold text-slate-700">
                  {predictionMeta.sumber === "DS_MODEL_API"
                    ? "Model Prediksi Data Science"
                    : "Analisis Otomatis Data Transaksi Toko"}
                </span>{" "}
                • Dihitung dari histori batch konsinyasi
              </p>
            </div>
            <button
              onClick={loadDashboard}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              <RefreshCw size={14} /> Segarkan
            </button>
          </div>

          {predictionMeta.warning && (
            <div className="mx-5 mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{predictionMeta.warning}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">SKU & Produk</th>
                  <th className="px-4 py-3 text-center">Avg Setor</th>
                  <th className="px-4 py-3 text-center">Sell-Through</th>
                  <th className="px-4 py-3 text-center">Retur</th>
                  <th className="px-4 py-3 text-right">Saran Kuota</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {predictions.map((item) => (
                  <tr key={item.kode_sku} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                        {item.kode_sku} • {item.nama_produk}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.nama_supplier}</p>
                    </td>
                    <td className="px-4 py-3 text-center text-xs">{item.rata_rata_setor} pcs</td>
                    <td className="px-4 py-3 text-center font-semibold text-xs">
                      <span
                        className={
                          item.sell_through_rate >= 65
                            ? "text-emerald-600"
                            : item.sell_through_rate >= 50
                            ? "text-amber-600"
                            : "text-rose-600"
                        }
                      >
                        {item.sell_through_rate}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-600">
                      {item.return_rate}%
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-xs sm:text-sm text-slate-900">
                      {item.rekomendasi_kuota} pcs{" "}
                      <span className="text-[11px] font-medium text-slate-500">
                        ({item.selisih_kuota >= 0 ? `+${item.selisih_kuota}` : item.selisih_kuota})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.status_rekomendasi === "NAIKKAN_KUOTA"
                            ? "bg-emerald-100 text-emerald-700"
                            : item.status_rekomendasi === "PERTAHANKAN"
                            ? "bg-sky-100 text-sky-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {item.status_rekomendasi.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Panel Interaktif AI Copilot + Riwayat Persisten */}
        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-base">
              <Sparkles size={18} />
              <h3>Consignment AI Copilot</h3>
            </div>
            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              Via Backend API
            </span>
          </div>

          {/* Tombol Tanya Cepat */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={askingAi}
              onClick={() =>
                handleAskAi(null, "Batch konsinyasi mana yang paling lambat laku dan perlu promo/retur?", "EXPIRY_ALERT")
              }
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition"
            >
              Cek Batch Lambat Laku
            </button>
            <button
              type="button"
              disabled={askingAi}
              onClick={() =>
                handleAskAi(null, "Supplier mana yang paling prioritas dibayar hutangnya?", "SETTLEMENT_SUMMARY")
              }
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition"
            >
              Prioritas Hutang Supplier
            </button>
            <button
              type="button"
              disabled={askingAi}
              onClick={() =>
                handleAskAi(null, "Apakah ada stok reguler milik toko yang menipis dan perlu restock?", "COPILOT_CHAT")
              }
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 transition"
            >
              Cek Stok Reguler Menipis
            </button>
          </div>

          <form onSubmit={handleAskAi} className="space-y-2">
            <select
              value={fiturAi}
              onChange={(e) => setFiturAi(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-slate-200"
            >
              <option value="COPILOT_CHAT">Mode: Tanya Operasional Umum</option>
              <option value="EXPIRY_ALERT">Mode: Deteksi Lambat Laku & Retur</option>
              <option value="SETTLEMENT_SUMMARY">Mode: Ringkasan Tagihan Pemasok</option>
            </select>

            <div className="flex gap-2">
              <input
                type="text"
                value={pertanyaan}
                onChange={(e) => setPertanyaan(e.target.value)}
                placeholder="Tanya kondisi stok atau tagihan..."
                className="flex-1 px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                disabled={askingAi}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 shrink-0"
              >
                {askingAi ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>Kirim</span>
              </button>
            </div>
          </form>

          {/* Daftar Riwayat AI dari Database */}
          <div className="border-t border-slate-800 pt-3 flex-1 flex flex-col min-h-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-2.5">
              <History size={14} />
              <span>Riwayat Analisis AI (Tersimpan di Database)</span>
            </div>
            <div className="space-y-3 overflow-y-auto max-h-[380px] pr-1">
              {aiHistory.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-800/80 border border-slate-700/80 p-3 rounded-lg space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      {item.fitur}
                    </span>
                    <span className="text-slate-400">{formatWaktu(item.created_at)}</span>
                  </div>
                  <p className="text-xs font-semibold text-white">Q: {item.prompt_input}</p>
                  <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                    {item.hasil_ai}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {item.sumber === "GEN_AI_API"
                      ? "Dijawab oleh Layanan Gen AI"
                      : "Asisten Otomatis Berbasis Data Toko"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}