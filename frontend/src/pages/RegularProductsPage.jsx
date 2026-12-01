import { useState, useEffect, useCallback } from "react";
import {
  PackagePlus,
  RefreshCw,
  Pencil,
  Trash2,
  ArrowUpDown,
  Loader2,
  Search,
  X,
} from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah } from "../utils/formatters";

const EMPTY_FORM = {
  kode_sku: "",
  nama_produk: "",
  kategori: "Kue Tradisional",
  harga_beli: "",
  harga_jual: "",
  stok_aktif: 0,
  stok_minimum: 5,
};

export default function RegularProductsPage() {
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Form tambah / edit produk
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form restock / opname
  const [stockTarget, setStockTarget] = useState(null);
  const [stockMode, setStockMode] = useState("TAMBAH");
  const [stockQty, setStockQty] = useState(10);
  const [adjusting, setAdjusting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (onlyLowStock) params.only_low_stock = "true";

      const res = await axiosClient.get("/products/regular", { params });
      setProducts(res.data.data || []);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [search, onlyLowStock, showToast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        kode_sku: form.kode_sku.trim().toUpperCase(),
        nama_produk: form.nama_produk.trim(),
        kategori: form.kategori,
        harga_beli: Number(form.harga_beli),
        harga_jual: Number(form.harga_jual),
        stok_aktif: Number(form.stok_aktif),
        stok_minimum: Number(form.stok_minimum),
      };

      if (editingId) {
        const res = await axiosClient.put(`/products/regular/${editingId}`, payload);
        showToast(res.data.message, "success");
      } else {
        const res = await axiosClient.post("/products/regular", payload);
        showToast(res.data.message, "success");
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      fetchProducts();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (prod) => {
    setEditingId(prod.id_produk);
    setForm({
      kode_sku: prod.kode_sku,
      nama_produk: prod.nama_produk,
      kategori: prod.kategori,
      harga_beli: prod.harga_beli,
      harga_jual: prod.harga_jual,
      stok_aktif: prod.stok_aktif,
      stok_minimum: prod.stok_minimum,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (prod) => {
    if (!window.confirm(`Hapus produk reguler "${prod.nama_produk}"?`)) return;
    try {
      const res = await axiosClient.delete(`/products/regular/${prod.id_produk}`);
      showToast(res.data.message, "success");
      fetchProducts();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!stockTarget) return;
    setAdjusting(true);
    try {
      const res = await axiosClient.patch(`/products/regular/${stockTarget.id_produk}/stock`, {
        mode: stockMode,
        jumlah: Number(stockQty),
      });
      showToast(res.data.message, "success");
      setStockTarget(null);
      fetchProducts();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Tambah / Edit Produk Reguler */}
      <form
        onSubmit={handleSubmitProduct}
        className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <PackagePlus className="text-sky-600" size={20} />
            <h2>
              {editingId
                ? `Edit Produk Reguler (${editingId})`
                : "Tambah Produk Reguler (Stok Milik Toko Sendiri)"}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <X size={14} /> Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Kode SKU</label>
            <input
              type="text"
              required
              placeholder="SKU-206"
              value={form.kode_sku}
              onChange={(e) => setForm({ ...form, kode_sku: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Produk</label>
            <input
              type="text"
              required
              placeholder="Contoh: Abon Sapi Kemasan Maharani"
              value={form.nama_produk}
              onChange={(e) => setForm({ ...form, nama_produk: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Kategori</label>
            <select
              value={form.kategori}
              onChange={(e) => setForm({ ...form, kategori: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Kue Tradisional">Kue Tradisional</option>
              <option value="Makanan Ringan">Makanan Ringan</option>
              <option value="Minuman">Minuman</option>
              <option value="Bumbu/Sambal">Bumbu/Sambal</option>
              <option value="Oleh-Oleh Lainnya">Oleh-Oleh Lainnya</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Harga Beli / Modal (Rp)
            </label>
            <input
              type="number"
              min="100"
              required
              value={form.harga_beli}
              onChange={(e) => setForm({ ...form, harga_beli: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Harga Jual Kasir (Rp)
            </label>
            <input
              type="number"
              min="100"
              required
              value={form.harga_jual}
              onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Stok Aktif (Pcs)</label>
            <input
              type="number"
              min="0"
              required
              value={form.stok_aktif}
              onChange={(e) => setForm({ ...form, stok_aktif: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Batas Stok Minimum
            </label>
            <input
              type="number"
              min="1"
              required
              value={form.stok_minimum}
              onChange={(e) => setForm({ ...form, stok_minimum: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:bg-sky-300 text-white font-semibold text-sm rounded-lg transition inline-flex items-center gap-2"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            <span>{editingId ? "Simpan Perubahan" : "Simpan Produk Reguler"}</span>
          </button>
        </div>
      </form>

      {/* Tabel Daftar Produk Reguler */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk atau SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyLowStock}
                onChange={(e) => setOnlyLowStock(e.target.checked)}
                className="rounded border-slate-300"
              />
              Hanya stok menipis
            </label>
            <button
              onClick={fetchProducts}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw size={14} /> Muat Ulang
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 flex justify-center items-center gap-2 text-slate-500 text-sm">
            <Loader2 size={20} className="animate-spin text-sky-600" /> Memuat produk reguler...
          </div>
        ) : products.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada produk reguler yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">ID / SKU</th>
                  <th className="px-4 py-3">Produk & Kategori</th>
                  <th className="px-4 py-3 text-right">Harga Beli</th>
                  <th className="px-4 py-3 text-right">Harga Jual</th>
                  <th className="px-4 py-3 text-right">Margin</th>
                  <th className="px-4 py-3 text-center">Stok Aktif</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id_produk} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs">
                      <p className="font-bold text-slate-900">{p.id_produk}</p>
                      <p className="text-slate-500">{p.kode_sku}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{p.nama_produk}</p>
                      <p className="text-xs text-slate-500">{p.kategori}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-xs">{formatRupiah(p.harga_beli)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-xs">
                      {formatRupiah(p.harga_jual)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-700 font-semibold text-xs">
                      {formatRupiah(p.margin_per_pcs)}
                    </td>
                    <td className="px-4 py-3 text-center font-bold">
                      {p.stok_aktif}{" "}
                      <span className="text-[11px] font-normal text-slate-400">
                        (min {p.stok_minimum})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          p.status_stok === "AMAN"
                            ? "bg-emerald-100 text-emerald-700"
                            : p.status_stok === "MENIPIS"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {p.status_stok}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setStockTarget(p);
                            setStockMode("TAMBAH");
                            setStockQty(10);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 inline-flex items-center gap-1"
                          title="Restock / Stock Opname"
                        >
                          <ArrowUpDown size={13} /> Stok
                        </button>
                        <button
                          onClick={() => handleStartEdit(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Edit Produk"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                          title="Hapus Produk"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Restock / Stock Opname */}
      {stockTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleAdjustStock}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Penyesuaian Stok Reguler
                </h3>
                <p className="text-xs text-slate-500">
                  {stockTarget.nama_produk} (Saat ini: {stockTarget.stok_aktif} pcs)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Mode Penyesuaian
              </label>
              <select
                value={stockMode}
                onChange={(e) => setStockMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="TAMBAH">Restock (Tambah ke stok saat ini)</option>
                <option value="SET_OPNAME">Stock Opname (Tetapkan angka fisik baru)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {stockMode === "TAMBAH" ? "Jumlah Tambahan (Pcs)" : "Total Stok Fisik Baru (Pcs)"}
              </label>
              <input
                type="number"
                min={stockMode === "TAMBAH" ? 1 : 0}
                required
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={adjusting}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                {adjusting && <Loader2 size={14} className="animate-spin" />}
                <span>Simpan Stok</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}