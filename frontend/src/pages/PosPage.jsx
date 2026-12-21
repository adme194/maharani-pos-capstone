import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Search,
  CheckCircle2,
  Receipt,
  Loader2,
  RefreshCw,
  Layers,
  Package,
  Camera,
} from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah, formatTanggal, formatWaktu } from "../utils/formatters";
import ProductScannerModal from "../components/ProductScannerModal";

export default function PosPage() {
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState({ reguler: [], konsinyasi: [] });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("KONSINYASI");
  const [search, setSearch] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  // Keranjang Belanja Multi-Item (campuran Barang Toko & Barang Titipan)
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

  const addToCart = (item, fromScanner = false) => {
    const key = getCartKey(item);
    let exceeded = false;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        if (existing.quantity >= item.stok_tersedia) {
          exceeded = true;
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

    if (exceeded) {
      showToast(
        `Stok maksimal "${item.nama_produk}" hanya ${item.stok_tersedia} pcs.`,
        "error"
      );
    } else if (fromScanner) {
      showToast(`"${item.nama_produk}" berhasil masuk ke keranjang.`, "success");
    }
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
        <div className="xl:col-span-7 bg-white rounded-2xl border-2 border-stone-200 shadow-sm flex flex-col">
          <div className="p-4 sm:p-5 border-b-2 border-stone-200 space-y-3.5">
            {/* Tombol Besar Scan AI & Barcode */}
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-base rounded-2xl flex items-center justify-center gap-2.5 shadow-sm transition"
            >
              <Camera size={22} />
              <span>Scan Foto Produk / Barcode (AI)</span>
            </button>

            {/* Tab Pemisah Barang Titipan vs Barang Milik Toko */}
            <div className="grid grid-cols-2 gap-2.5 bg-stone-100 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setActiveTab("KONSINYASI")}
                className={`py-3 px-3 rounded-xl text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === "KONSINYASI"
                    ? "bg-amber-400 text-stone-950 shadow-sm border border-amber-500"
                    : "text-stone-700 hover:text-stone-950"
                }`}
              >
                <Layers size={18} />
                <span>Barang Titipan ({catalog.konsinyasi.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("REGULER")}
                className={`py-3 px-3 rounded-xl text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === "REGULER"
                    ? "bg-blue-700 text-white shadow-sm border border-blue-800"
                    : "text-stone-700 hover:text-stone-950"
                }`}
              >
                <Package size={18} />
                <span>Barang Toko ({catalog.reguler.length})</span>
              </button>
            </div>

            {/* Kotak Pencarian */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={20}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    activeTab === "KONSINYASI"
                      ? "Cari nama barang titipan atau pemasok..."
                      : "Cari nama barang milik toko..."
                  }
                  className="w-full pl-11 pr-4 py-3 text-base border-2 border-stone-300 rounded-xl"
                />
              </div>
              <button
                type="button"
                onClick={loadPosData}
                className="px-4 py-3 border-2 border-stone-300 rounded-xl hover:bg-stone-100 text-stone-700"
                title="Muat ulang daftar barang"
              >
                <RefreshCw size={20} />
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto max-h-[540px]">
            {loading ? (
              <div className="py-12 flex justify-center items-center gap-3 text-stone-600 text-base">
                <Loader2 size={24} className="animate-spin text-emerald-700" /> Memuat daftar
                barang...
              </div>
            ) : currentList.length === 0 ? (
              <p className="py-12 text-center text-base text-stone-600">
                Tidak ada barang yang cocok.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {currentList.map((item) => {
                  const key = getCartKey(item);
                  const inCart = cart.find((c) => c.key === key);
                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3 transition ${
                        inCart
                          ? "border-emerald-600 bg-emerald-50/60"
                          : "border-stone-200 hover:border-stone-400 bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                              item.tipe_stok === "KONSINYASI"
                                ? "bg-amber-100 text-amber-950 border-amber-300"
                                : "bg-blue-100 text-blue-950 border-blue-300"
                            }`}
                          >
                            {item.tipe_stok === "KONSINYASI" ? item.no_batch : "BARANG TOKO"}
                          </span>
                          <span className="text-sm font-bold text-stone-700">
                            Sisa: {item.stok_tersedia}
                          </span>
                        </div>
                        <p className="font-bold text-stone-900 text-base mt-2 leading-snug">
                          {item.nama_produk}
                        </p>
                        <p className="text-xs text-stone-600 truncate mt-0.5">
                          {item.info_tambahan}
                        </p>
                        {item.tgl_batas_ambil && (
                          <p className="text-xs font-semibold text-amber-900 mt-1">
                            Batas ambil: {formatTanggal(item.tgl_batas_ambil)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-stone-200">
                        <span className="font-bold text-stone-900 text-base">
                          {formatRupiah(item.harga_jual)}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold rounded-xl inline-flex items-center gap-1.5"
                        >
                          <Plus size={16} />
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

        {/* Kanan: Keranjang Belanja & Bayar (5 kolom) */}
        <div className="xl:col-span-5 space-y-5">
          <form
            onSubmit={handleCheckout}
            className="bg-white rounded-2xl border-2 border-stone-200 shadow-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-stone-100 pb-3">
              <div className="flex items-center gap-2.5 font-bold text-lg text-stone-900">
                <ShoppingCart className="text-emerald-700" size={22} />
                <h2>Keranjang Belanja ({cart.length})</h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-sm font-bold text-red-700 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-10 px-4 text-center text-sm text-stone-600 border-2 border-dashed border-stone-300 rounded-2xl bg-stone-50">
                Pilih barang di sebelah kiri atau klik tombol{" "}
                <strong>Scan Foto Produk / Barcode</strong>. Barang titipan dan barang toko
                bisa digabung dalam satu struk.
              </div>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {cart.map((c) => (
                  <div
                    key={c.key}
                    className="p-3.5 rounded-2xl bg-stone-50 border-2 border-stone-200 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            c.tipe_stok === "KONSINYASI"
                              ? "bg-amber-100 text-amber-950"
                              : "bg-blue-100 text-blue-950"
                          }`}
                        >
                          {c.tipe_stok === "KONSINYASI"
                            ? `TITIPAN • ${c.no_batch}`
                            : "BARANG TOKO"}
                        </span>
                        <p className="text-base font-bold text-stone-900 mt-1 truncate">
                          {c.nama_produk}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(c.key)}
                        className="text-red-700 hover:bg-red-100 p-2 rounded-xl"
                        aria-label="Hapus barang"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-end">
                      {/* Tombol Tambah / Kurang Besar */}
                      <div className="col-span-5">
                        <label className="text-xs font-semibold text-stone-600 block mb-1">
                          Jumlah (maks {c.stok_tersedia})
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItem(c.key, "quantity", Math.max(1, c.quantity - 1))
                            }
                            className="p-2 rounded-lg bg-white border-2 border-stone-300 hover:bg-stone-100"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus size={15} />
                          </button>
                          <input
                            type="number"
                            min="1"
                            max={c.stok_tersedia}
                            value={c.quantity}
                            onChange={(e) =>
                              updateCartItem(c.key, "quantity", e.target.value)
                            }
                            className="w-14 px-1 py-1.5 text-center font-bold text-base border-2 border-stone-300 rounded-lg bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItem(c.key, "quantity", c.quantity + 1)
                            }
                            className="p-2 rounded-lg bg-white border-2 border-stone-300 hover:bg-stone-100"
                            aria-label="Tambah jumlah"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="col-span-3">
                        <label className="text-xs font-semibold text-stone-600 block mb-1">
                          Diskon
                        </label>
                        <select
                          value={c.discount_applied}
                          onChange={(e) =>
                            updateCartItem(c.key, "discount_applied", e.target.value)
                          }
                          className="w-full px-2 py-2 text-sm font-semibold border-2 border-stone-300 rounded-lg bg-white"
                        >
                          <option value={0}>0%</option>
                          <option value={0.05}>5%</option>
                          <option value={0.1}>10%</option>
                          <option value={0.15}>15%</option>
                        </select>
                      </div>

                      <div className="col-span-4 text-right">
                        <span className="text-xs text-stone-600 block">Subtotal</span>
                        <span className="text-sm font-bold text-stone-900">
                          {formatRupiah(calcSubtotal(c))}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t-2 border-stone-100">
              <div>
                <label className="text-sm font-bold text-stone-800 block mb-1">
                  Cara Bayar
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-3 text-base border-2 border-stone-300 rounded-xl bg-white"
                >
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                  <option value="Kartu Debit">Kartu Debit</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-bold text-stone-800 block mb-1">
                  Asal Pembeli
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-3 text-base border-2 border-stone-300 rounded-xl"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-700 flex items-center justify-between">
              <span className="text-base font-bold text-emerald-950">Total Bayar</span>
              <span className="text-2xl font-bold text-emerald-900">
                {formatRupiah(grandTotal)}
              </span>
            </div>

            <button
              type="submit"
              disabled={cart.length === 0 || submitting}
              className="w-full py-4 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:text-stone-600 text-white font-bold text-lg rounded-2xl transition inline-flex justify-center items-center gap-2 shadow-sm"
            >
              {submitting && <Loader2 size={20} className="animate-spin" />}
              <span>Simpan Transaksi & Potong Stok</span>
            </button>
          </form>

          {/* Struk Terakhir */}
          {lastReceipt && (
            <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-emerald-950 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={18} className="text-emerald-700" /> Struk:{" "}
                  {lastReceipt.kode_struk}
                </span>
                <span>{lastReceipt.payment_method}</span>
              </div>
              <div className="divide-y divide-emerald-200">
                {lastReceipt.items.map((it) => (
                  <div key={it.transaction_id} className="py-1.5 flex justify-between gap-2">
                    <span>
                      [{it.tipe_stok === "KONSINYASI" ? it.no_batch : "TOKO"}]{" "}
                      {it.product_name} × {it.quantity}
                    </span>
                    <span className="font-bold shrink-0">
                      {formatRupiah(it.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t-2 border-emerald-300 flex justify-between font-bold text-emerald-950 text-base">
                <span>Total Dibayar</span>
                <span>{formatRupiah(lastReceipt.grand_total)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabel Riwayat Transaksi Kasir Terbaru */}
      <div className="bg-white rounded-2xl border-2 border-stone-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b-2 border-stone-100 flex items-center gap-2.5">
          <Receipt size={20} className="text-emerald-700" />
          <h3 className="font-bold text-stone-900 text-lg">
            Riwayat Transaksi Kasir Terbaru
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-base">
            <thead className="bg-stone-100 text-stone-800 text-sm uppercase">
              <tr>
                <th className="px-4 py-3.5">Struk / Waktu</th>
                <th className="px-4 py-3.5">Jenis Barang</th>
                <th className="px-4 py-3.5">Nama Produk</th>
                <th className="px-4 py-3.5 text-center">Jumlah</th>
                <th className="px-4 py-3.5">Bayar</th>
                <th className="px-4 py-3.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {transactions.map((t) => (
                <tr key={t.transaction_id} className="hover:bg-stone-50">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <p className="font-mono text-sm font-bold text-stone-900">
                      {t.kode_struk || t.transaction_id}
                    </p>
                    <p className="text-xs text-stone-600">{formatWaktu(t.timestamp)}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        t.tipe_stok === "KONSINYASI"
                          ? "bg-amber-100 text-amber-950"
                          : "bg-blue-100 text-blue-950"
                      }`}
                    >
                      {t.tipe_stok === "KONSINYASI"
                        ? `TITIPAN (${t.no_batch})`
                        : `TOKO (${t.id_produk_reguler})`}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-stone-900">
                    {t.product_name}
                  </td>
                  <td className="px-4 py-3.5 text-center font-bold">{t.quantity}</td>
                  <td className="px-4 py-3.5 text-sm text-stone-700">{t.payment_method}</td>
                  <td className="px-4 py-3.5 text-right font-bold text-stone-900">
                    {formatRupiah(t.total_amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Scanner AI & Barcode */}
      <ProductScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        catalog={catalog}
        onSelectProduct={(item) => addToCart(item, true)}
      />
    </div>
  );
}