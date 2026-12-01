import { useState, useEffect, useCallback } from "react";
import { UserPlus, Pencil, Trash2, Search, RefreshCw, Loader2, X } from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah } from "../utils/formatters";

const EMPTY_FORM = {
  nama_supplier: "",
  nama_pic: "",
  no_whatsapp: "",
  kota_asal: "",
  spesialisasi_produk: "",
  daftar_barang_disetor: "",
  persen_komisi_persen: 20, // Input dalam persen (mis. 20 -> dikirim 0.20)
  siklus_tagihan: "14 Hari (Dua Mingguan)",
  rekening_pembayaran: "",
};

export default function SuppliersPage() {
  const { showToast } = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const params = search.trim() ? { search: search.trim() } : {};
      const res = await axiosClient.get("/suppliers", { params });
      setSuppliers(res.data.data || []);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        nama_supplier: form.nama_supplier.trim(),
        nama_pic: form.nama_pic.trim(),
        no_whatsapp: form.no_whatsapp.trim(),
        kota_asal: form.kota_asal.trim(),
        spesialisasi_produk: form.spesialisasi_produk.trim(),
        daftar_barang_disetor: form.daftar_barang_disetor.trim(),
        persen_komisi_toko: Number((Number(form.persen_komisi_persen) / 100).toFixed(4)),
        siklus_tagihan: form.siklus_tagihan,
        rekening_pembayaran: form.rekening_pembayaran.trim(),
      };

      if (editingId) {
        const res = await axiosClient.put(`/suppliers/${editingId}`, payload);
        showToast(res.data.message, "success");
      } else {
        const res = await axiosClient.post("/suppliers", payload);
        showToast(res.data.message, "success");
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      fetchSuppliers();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (s) => {
    setEditingId(s.id_supplier);
    setForm({
      nama_supplier: s.nama_supplier,
      nama_pic: s.nama_pic,
      no_whatsapp: s.no_whatsapp,
      kota_asal: s.kota_asal,
      spesialisasi_produk: s.spesialisasi_produk,
      daftar_barang_disetor: s.daftar_barang_disetor,
      persen_komisi_persen: Math.round(Number(s.persen_komisi_toko) * 100),
      siklus_tagihan: s.siklus_tagihan,
      rekening_pembayaran: s.rekening_pembayaran,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Hapus mitra supplier "${s.nama_supplier}"?`)) return;
    try {
      const res = await axiosClient.delete(`/suppliers/${s.id_supplier}`);
      showToast(res.data.message, "success");
      fetchSuppliers();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <UserPlus className="text-amber-500" size={20} />
            <h2>
              {editingId ? `Edit Mitra Supplier (${editingId})` : "Tambah Mitra Supplier Baru"}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Supplier</label>
            <input
              type="text"
              required
              placeholder="Contoh: Supplier I - Dapur Tape Bondowoso"
              value={form.nama_supplier}
              onChange={(e) => setForm({ ...form, nama_supplier: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Nama PIC</label>
            <input
              type="text"
              required
              placeholder="Contoh: Ibu Kartini"
              value={form.nama_pic}
              onChange={(e) => setForm({ ...form, nama_pic: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">No. WhatsApp</label>
            <input
              type="text"
              required
              placeholder="0812-xxxx-xxxx"
              value={form.no_whatsapp}
              onChange={(e) => setForm({ ...form, no_whatsapp: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Kota Asal</label>
            <input
              type="text"
              required
              placeholder="Ponorogo"
              value={form.kota_asal}
              onChange={(e) => setForm({ ...form, kota_asal: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Spesialisasi Produk
            </label>
            <input
              type="text"
              required
              placeholder="Kue Basah & Camilan"
              value={form.spesialisasi_produk}
              onChange={(e) => setForm({ ...form, spesialisasi_produk: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Daftar Barang Disetor
            </label>
            <input
              type="text"
              required
              placeholder="Tape Manis, Prol Tape"
              value={form.daftar_barang_disetor}
              onChange={(e) => setForm({ ...form, daftar_barang_disetor: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Komisi Toko (%)
            </label>
            <input
              type="number"
              min="1"
              max="90"
              required
              value={form.persen_komisi_persen}
              onChange={(e) => setForm({ ...form, persen_komisi_persen: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Siklus Tagihan
            </label>
            <select
              value={form.siklus_tagihan}
              onChange={(e) => setForm({ ...form, siklus_tagihan: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="7 Hari (Mingguan)">7 Hari (Mingguan)</option>
              <option value="14 Hari (Dua Mingguan)">14 Hari (Dua Mingguan)</option>
              <option value="30 Hari (Bulanan)">30 Hari (Bulanan)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Rekening Pembayaran
            </label>
            <input
              type="text"
              required
              placeholder="BCA 1234-5678-90"
              value={form.rekening_pembayaran}
              onChange={(e) => setForm({ ...form, rekening_pembayaran: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-slate-950 font-bold text-sm rounded-lg transition inline-flex items-center gap-2"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            <span>{editingId ? "Simpan Perubahan Supplier" : "Tambah Mitra Supplier"}</span>
          </button>
        </div>
      </form>

      {/* Tabel Mitra Supplier */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari supplier, kota, atau produk..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <button
            onClick={fetchSuppliers}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <RefreshCw size={14} /> Muat Ulang
          </button>
        </div>

        {loading ? (
          <div className="p-10 flex justify-center items-center gap-2 text-slate-500 text-sm">
            <Loader2 size={20} className="animate-spin text-amber-500" /> Memuat daftar supplier...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Mitra & PIC</th>
                  <th className="px-4 py-3">Produk & Kota</th>
                  <th className="px-4 py-3 text-center">Komisi</th>
                  <th className="px-4 py-3">Siklus & Rekening</th>
                  <th className="px-4 py-3 text-center">Batch / Sisa</th>
                  <th className="px-4 py-3 text-right">Sisa Hutang</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppliers.map((s) => (
                  <tr key={s.id_supplier} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold">{s.id_supplier}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{s.nama_supplier}</p>
                      <p className="text-xs text-slate-500">
                        {s.nama_pic} • {s.no_whatsapp}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-slate-800">{s.kota_asal}</p>
                      <p className="text-xs text-slate-500">{s.daftar_barang_disetor}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                        {Math.round(Number(s.persen_komisi_toko) * 100)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">{s.siklus_tagihan}</p>
                      <p className="font-mono text-slate-500">{s.rekening_pembayaran}</p>
                    </td>
                    <td className="px-4 py-3 text-center text-xs">
                      <p className="font-semibold">{s.total_batch_setor} batch</p>
                      <p className="text-slate-500">Sisa {s.total_qty_sisa_pcs} pcs</p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-xs text-rose-600">
                      {formatRupiah(s.sisa_hutang_aktif_rp)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleStartEdit(s)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Edit Supplier"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                          title="Hapus Supplier"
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
    </div>
  );
}