import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  Receipt,
  Loader2,
  RefreshCw,
  Layers,
  Package,
} from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah, formatTanggal, formatWaktu } from "../utils/formatters";

export default function PosPage() {
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState({ reguler: [], konsinyasi: [] });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("KONSINYASI"); // "KONSINYASI" | "REGULER"
  const [search, setSearch] = useState("");

  // Keranjang Belanja Multi-Item (campuran Reguler & Konsinyasi)
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [location, setLocation] = useState("Ponorogo");
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  const loadPosData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, trxRes] = await Promise.all([
        axiosClient.get("/transactions/catalog"),
        axiosClient.get("/transactions?limit=25"),
      ]);
      setCatalog(catRes.data.data || { reguler: [], konsinyasi: [] });
      setTransactions(trxRes.data.data || []);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPosData();
  }, [loadPosData]);

  const getCartKey = (item) =>
    item.tipe_stok === "REGULER"
      ? `REG:${item.id_produk_reguler}`
      : `KON:${item.no_batch}`;

  const addToCart = (item) => {
    const key = getCartKey(item);
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        if (existing.quantity >= item.stok_tersedia) {
          showToast(
            `Stok maksimal "${item.nama_produk}" hanya ${item.stok_tersedia} pcs.`,
            "error"
          );
          return prev;
        }
        return prev.map((c) =>
          c.key === key ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          key,
          tipe_stok: item.tipe_stok,
          id_produk_reguler: item.id_produk_reguler,
          no_batch: item.no_batch,
          kode_sku: item.kode_sku,
          nama_produk: item.nama_produk,
          info_tambahan: item.info_tambahan,
          harga_jual: item.harga_jual,
          stok_tersedia: item.stok_tersedia,
          quantity: 1,
          discount_applied: 0,
        },
      ];
    });
  };

  const updateCartItem = (key, field, value) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.key !== key) return c;
        if (field === "quantity") {
          const parsed = Math.max(1, Number(value) || 1);
          if (parsed > c.stok_tersedia) {
            showToast(`Maksimal stok tersedia: ${c.stok_tersedia} pcs.`, "error");
            return { ...c, quantity: c.stok_tersedia };
          }
          return { ...c, quantity: parsed };
        }
        return { ...c, [field]: Number(value) };
      })
    );
  };

  const removeFromCart = (key) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const calcSubtotal = (c) =>
    Math.round(c.quantity * c.harga_jual * (1 - c.discount_applied));

  const grandTotal = cart.reduce((sum, c) => sum + calcSubtotal(c), 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast("Keranjang belanja masih kosong.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        payment_method: paymentMethod,
        location: location.trim() || "Ponorogo",
        items: cart.map((c) => ({
          tipe_stok: c.tipe_stok,
          id_produk_reguler: c.tipe_stok === "REGULER" ? c.id_produk_reguler : null,
          no_batch: c.tipe_stok === "KONSINYASI" ? c.no_batch : null,
          quantity: Number(c.quantity),
          discount_applied: Number(c.discount_applied),
        })),
      };

      const res = await axiosClient.post("/transactions", payload);
      setLastReceipt(res.data.data);
      setCart([]);
      showToast(res.data.message, "success");
      loadPosData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const currentList = (activeTab === "KONSINYASI" ? catalog.konsinyasi : catalog.reguler).filter(
    (item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.nama_produk.toLowerCase().includes(q) ||
        item.kode_sku.toLowerCase().includes(q) ||
        (item.no_batch && item.no_batch.toLowerCase().includes(q)) ||
        (item.info_tambahan && item.info_tambahan.toLowerCase().includes(q))
      );
    }
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Kiri: Katalog Produk Siap Jual (7 kolom) */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="p-4 border-b border-slate-100 space-y-3">
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab("KONSINYASI")}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === "KONSINYASI"
                    ? "bg-amber-500 text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Layers size={16} />
                <span>Barang Titipan ({catalog.konsinyasi.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("REGULER")}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === "REGULER"
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Package size={16} />
                <span>Stok Milik Toko ({catalog.reguler.length})</span>
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    activeTab === "KONSINYASI"
                      ? "Cari nama produk titipan, nomor batch, atau supplier..."
                      : "Cari nama produk milik toko atau SKU..."
                  }
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={loadPosData}
                className="px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
                title="Segarkan katalog"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          <div className="p-4 overflow-y-auto max-h-[520px]">
            {loading ? (
              <div className="py-12 flex justify-center items-center gap-2 text-slate-500 text-sm">
                <Loader2 size={20} className="animate-spin text-amber-500" /> Memuat katalog kasir...
              </div>
            ) : currentList.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Tidak ada produk tersedia di kategori ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentList.map((item) => {
                  const key = getCartKey(item);
                  const inCart = cart.find((c) => c.key === key);
                  return (
                    <div
                      key={key}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
                        inCart
                          ? "border-amber-400 bg-amber-50/40"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              item.tipe_stok === "KONSINYASI"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-sky-100 text-sky-800"
                            }`}
                          >
                            {item.tipe_stok === "KONSINYASI" ? item.no_batch : "STOK TOKO"}
                          </span>
                          <span className="text-xs font-semibold text-slate-600">
                            Sisa: {item.stok_tersedia} pcs
                          </span>
                        </div>
                        <p className="font-bold text-slate-900 text-sm mt-1.5 leading-snug">
                          {item.nama_produk}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {item.info_tambahan}
                        </p>
                        {item.tgl_batas_ambil && (
                          <p className="text-[10px] text-amber-700 mt-0.5">
                            Batas ambil: {formatTanggal(item.tgl_batas_ambil)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="font-bold text-slate-900 text-sm">
                          {formatRupiah(item.harga_jual)}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1"
                        >
                          <Plus size={14} />
                          <span>{inCart ? `Tambah (${inCart.quantity})` : "Pilih"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Kanan: Keranjang Belanja & Checkout (5 kolom) */}
        <div className="xl:col-span-5 space-y-4">
          <form
            onSubmit={handleCheckout}
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <ShoppingCart className="text-amber-500" size={20} />
                <h2>Keranjang Belanja ({cart.length} item)</h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                Pilih barang titipan atau stok toko di sebelah kiri. Anda bisa mencampur keduanya
                dalam satu struk.
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {cart.map((c) => (
                  <div
                    key={c.key}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            c.tipe_stok === "KONSINYASI"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-sky-100 text-sky-800"
                          }`}
                        >
                          {c.tipe_stok === "KONSINYASI" ? `TITIPAN • ${c.no_batch}` : "STOK TOKO"}
                        </span>
                        <p className="text-xs font-bold text-slate-900 mt-1 truncate">
                          {c.nama_produk}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(c.key)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                        aria-label="Hapus item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 items-end">
                      <div>
                        <label className="text-[10px] text-slate-500 block">
                          Qty (maks {c.stok_tersedia})
                        </label>
                        <input
                          type="number"
                          min="1"
                          max={c.stok_tersedia}
                          value={c.quantity}
                          onChange={(e) => updateCartItem(c.key, "quantity", e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block">Diskon</label>
                        <select
                          value={c.discount_applied}
                          onChange={(e) =>
                            updateCartItem(c.key, "discount_applied", e.target.value)
                          }
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value={0}>0%</option>
                          <option value={0.05}>5%</option>
                          <option value={0.1}>10%</option>
                          <option value={0.15}>15%</option>
                        </select>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 block">Subtotal</span>
                        <span className="text-xs font-bold text-slate-900">
                          {formatRupiah(calcSubtotal(c))}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Metode Bayar
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                  <option value="Kartu Debit">Kartu Debit</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Asal Pembeli
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs text-slate-300">Total Pembayaran</span>
              <span className="text-xl font-bold text-amber-400">
                {formatRupiah(grandTotal)}
              </span>
            </div>

            <button
              type="submit"
              disabled={cart.length === 0 || submitting}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold text-sm rounded-xl transition inline-flex justify-center items-center gap-2"
            >
              {submitting && <Loader2 size={18} className="animate-spin" />}
              <span>Proses Transaksi & Potong Stok Otomatis</span>
            </button>
          </form>

          {/* Struk Terakhir */}
          {lastReceipt && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-emerald-800 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} /> Struk Tersimpan: {lastReceipt.kode_struk}
                </span>
                <span>{lastReceipt.payment_method}</span>
              </div>
              <div className="divide-y divide-emerald-200/70">
                {lastReceipt.items.map((it) => (
                  <div key={it.transaction_id} className="py-1.5 flex justify-between">
                    <span>
                      [{it.tipe_stok === "KONSINYASI" ? it.no_batch : "TOKO"}] {it.product_name} ×{" "}
                      {it.quantity}
                    </span>
                    <span className="font-semibold">{formatRupiah(it.total_amount)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1.5 border-t border-emerald-300 flex justify-between font-bold text-emerald-950 text-sm">
                <span>Grand Total</span>
                <span>{formatRupiah(lastReceipt.grand_total)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabel Riwayat Transaksi POS Terbaru */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-2">
          <Receipt size={18} className="text-slate-600" />
          <h3 className="font-bold text-slate-900 text-base">
            Riwayat Transaksi Kasir Terbaru (Reguler & Konsinyasi)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Kode Struk / Waktu</th>
                <th className="px-4 py-3">Jenis Stok</th>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3 text-center">Qty</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <tr key={t.transaction_id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-mono text-xs font-bold text-slate-900">
                      {t.kode_struk || t.transaction_id}
                    </p>
                    <p className="text-[11px] text-slate-500">{formatWaktu(t.timestamp)}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        t.tipe_stok === "KONSINYASI"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-sky-100 text-sky-800"
                      }`}
                    >
                      {t.tipe_stok === "KONSINYASI"
                        ? `TITIPAN (${t.no_batch})`
                        : `REGULER (${t.id_produk_reguler})`}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{t.product_name}</td>
                  <td className="px-4 py-3 text-center font-semibold">{t.quantity}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{t.payment_method}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {formatRupiah(t.total_amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}