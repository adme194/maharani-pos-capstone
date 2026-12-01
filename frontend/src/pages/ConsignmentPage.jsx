import { useState, useEffect, useCallback } from "react";
import {
  PackagePlus,
  RotateCcw,
  Search,
  RefreshCw,
  Loader2,
} from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { formatRupiah, formatTanggal } from "../utils/formatters";

const TODAY_ISO = new Date().toISOString().slice(0, 10);

export default function ConsignmentPage() {
  const { showToast } = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter tabel
  const [search, setSearch] = useState("");
  const [filterSupplier, setFilterSupplier] = useState("ALL");
  const [onlyActive, setOnlyActive] = useState(true);

  // Form Setoran Baru (Drop-off)
  const [dropForm, setDropForm] = useState({
    id_supplier: "",
    kode_sku: "SKU-105",
    nama_produk: "Jenang Mirah",
    kategori: "Kue Tradisional",
    tgl_setor_barang: TODAY_ISO,
    tgl_batas_ambil: "",
    qty_setor_awal: 15,
    harga_setor_supplier: 43000,
    harga_jual_pos: 55000,
  });
  const [creatingBatch, setCreatingBatch] = useState(false);

  // Form Retur / Ambil Sisa (Pick-up)
  const [selectedBatchNo, setSelectedBatchNo] = useState("");
  const [qtyReturTambah, setQtyReturTambah] = useState(0);
  const [tindakLanjut, setTindakLanjut] = useState("Retur / Tarik ke Supplier");
  const [updatingRetur, setUpdatingRetur] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterSupplier !== "ALL") params.id_supplier = filterSupplier;
      if (onlyActive) params.only_active = "true";
      if (search.trim()) params.search = search.trim();

      const [supRes, batchRes] = await Promise.all([
        axiosClient.get("/suppliers"),
        axiosClient.get("/consignments", { params }),
      ]);

      const supList = supRes.data.data || [];
      setSuppliers(supList);
      setBatches(batchRes.data.data || []);

      if (supList.length > 0) {
        setDropForm((prev) =>
          prev.id_supplier ? prev : { ...prev, id_supplier: supList[0].id_supplier }
        );
      }
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [filterSupplier, onlyActive, search, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    setCreatingBatch(true);
    try {
      const payload = {
        id_supplier: dropForm.id_supplier,
        kode_sku: dropForm.kode_sku.trim().toUpperCase(),
        nama_produk: dropForm.nama_produk.trim(),
        kategori: dropForm.kategori,
        tgl_setor_barang: dropForm.tgl_setor_barang,
        qty_setor_awal: Number(dropForm.qty_setor_awal),
        harga_setor_supplier: Number(dropForm.harga_setor_supplier),
        harga_jual_pos: Number(dropForm.harga_jual_pos),
      };
      if (dropForm.tgl_batas_ambil) {
        payload.tgl_batas_ambil = dropForm.tgl_batas_ambil;
      }

      const res = await axiosClient.post("/consignments", payload);
      showToast(res.data.message, "success");
      setDropForm((prev) => ({
        ...prev,
        tgl_batas_ambil: "",
      }));
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setCreatingBatch(false);
    }
  };

  const activeBatchesForRetur = batches.filter((b) => b.qty_barang_sisa > 0);
  const selectedBatchObj = activeBatchesForRetur.find((b) => b.no_batch === selectedBatchNo);

  const handleReturSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBatchNo) return;
    setUpdatingRetur(true);
    try {
      const res = await axiosClient.patch(`/consignments/${selectedBatchNo}/retur`, {
        qty_retur_tambah: Number(qtyReturTambah),
        tindak_lanjut_sisa: tindakLanjut,
      });
      showToast(res.data.message, "success");
      setSelectedBatchNo("");
      setQtyReturTambah(0);
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setUpdatingRetur(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Dua Form Operasional Konsinyasi */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Form 1: Barang Titipan Masuk (Drop-off) */}
        <form
          onSubmit={handleCreateBatch}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3.5"
        >
          <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
            <PackagePlus className="text-amber-500" size={20} />
            <h2>Catat Setoran Titipan Baru (Drop-off)</h2>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Mitra Supplier Pemasok
            </label>
            <select
              required
              value={dropForm.id_supplier}
              onChange={(e) => setDropForm({ ...dropForm, id_supplier: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {suppliers.map((s) => (
                <option key={s.id_supplier} value={s.id_supplier}>
                  {s.id_supplier} — {s.nama_supplier} ({s.siklus_tagihan})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Kode SKU</label>
              <input
                type="text"
                required
                value={dropForm.kode_sku}
                onChange={(e) => setDropForm({ ...dropForm, kode_sku: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Produk</label>
              <input
                type="text"
                required
                value={dropForm.nama_produk}
                onChange={(e) => setDropForm({ ...dropForm, nama_produk: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Kategori</label>
              <select
                value={dropForm.kategori}
                onChange={(e) => setDropForm({ ...dropForm, kategori: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Kue Tradisional">Kue Tradisional</option>
                <option value="Makanan Ringan">Makanan Ringan</option>
                <option value="Minuman">Minuman</option>
                <option value="Bumbu/Sambal">Bumbu/Sambal</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Tanggal Setor</label>
              <input
                type="date"
                required
                value={dropForm.tgl_setor_barang}
                onChange={(e) => setDropForm({ ...dropForm, tgl_setor_barang: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Batas Ambil (Opsional)
              </label>
              <input
                type="date"
                value={dropForm.tgl_batas_ambil}
                onChange={(e) => setDropForm({ ...dropForm, tgl_batas_ambil: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">
                Kosongkan untuk otomatis ikut siklus supplier
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Qty Setor Awal (Pcs)
              </label>
              <input
                type="number"
                min="1"
                required
                value={dropForm.qty_setor_awal}
                onChange={(e) => setDropForm({ ...dropForm, qty_setor_awal: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Harga Setor Pemasok
              </label>
              <input
                type="number"
                min="100"
                required
                value={dropForm.harga_setor_supplier}
                onChange={(e) =>
                  setDropForm({ ...dropForm, harga_setor_supplier: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Harga Jual Kasir
              </label>
              <input
                type="number"
                min="100"
                required
                value={dropForm.harga_jual_pos}
                onChange={(e) => setDropForm({ ...dropForm, harga_jual_pos: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creatingBatch}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-slate-950 font-bold text-sm rounded-lg transition inline-flex justify-center items-center gap-2"
          >
            {creatingBatch && <Loader2 size={16} className="animate-spin" />}
            <span>Simpan Setoran Batch Konsinyasi</span>
          </button>
        </form>

        {/* Form 2: Pencatatan Retur / Ambil Sisa (Pick-up) */}
        <form
          onSubmit={handleReturSubmit}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-3">
              <RotateCcw className="text-sky-600" size={20} />
              <h2>Catat Pengambilan Sisa / Retur Rusak (Pick-up)</h2>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Pilih Batch Konsinyasi yang Masih Memiliki Sisa
              </label>
              <select
                required
                value={selectedBatchNo}
                onChange={(e) => {
                  setSelectedBatchNo(e.target.value);
                  setQtyReturTambah(0);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Pilih Batch Aktif --</option>
                {activeBatchesForRetur.map((b) => (
                  <option key={b.no_batch} value={b.no_batch}>
                    {b.no_batch} | {b.nama_produk} ({b.id_supplier}) — Sisa: {b.qty_barang_sisa} pcs
                  </option>
                ))}
              </select>
            </div>

            {selectedBatchObj && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs grid grid-cols-3 gap-2">
                <div>
                  <span className="text-slate-500 block">Setor Awal</span>
                  <strong className="text-slate-900">{selectedBatchObj.qty_setor_awal} pcs</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Terjual / Retur Lama</span>
                  <strong className="text-slate-900">
                    {selectedBatchObj.qty_terjual_pos} / {selectedBatchObj.qty_retur_rusak} pcs
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Sisa Aktif</span>
                  <strong className="text-amber-600">{selectedBatchObj.qty_barang_sisa} pcs</strong>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Tambahan Qty Retur / Diambil (Pcs)
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedBatchObj?.qty_barang_sisa ?? 9999}
                  required
                  value={qtyReturTambah}
                  onChange={(e) => setQtyReturTambah(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Menambah jumlah retur, tidak menimpa catatan sebelumnya
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Tindak Lanjut Sisa Barang
                </label>
                <select
                  value={tindakLanjut}
                  onChange={(e) => setTindakLanjut(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Retur / Tarik ke Supplier">Retur / Tarik ke Supplier</option>
                  <option value="Roll-over (Lanjut Periode Berikutnya)">
                    Roll-over (Lanjut Periode Berikutnya)
                  </option>
                  <option value="Habis Terjual">Habis Terjual</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!selectedBatchNo || updatingRetur}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 text-white font-semibold text-sm rounded-lg transition inline-flex justify-center items-center gap-2"
          >
            {updatingRetur && <Loader2 size={16} className="animate-spin" />}
            <span>Simpan Retur & Hitung Ulang Sisa</span>
          </button>
        </form>
      </div>

      {/* Tabel Monitoring Batch Konsinyasi */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row gap-3 justify-between lg:items-center">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no batch, produk, SKU..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <select
              value={filterSupplier}
              onChange={(e) => setFilterSupplier(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">Semua Mitra Supplier</option>
              {suppliers.map((s) => (
                <option key={s.id_supplier} value={s.id_supplier}>
                  {s.id_supplier} — {s.nama_supplier}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyActive}
                onChange={(e) => setOnlyActive(e.target.checked)}
                className="rounded border-slate-300"
              />
              Hanya batch masih ada sisa
            </label>
            <button
              onClick={fetchData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw size={14} /> Muat Ulang
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 flex justify-center items-center gap-2 text-slate-500 text-sm">
            <Loader2 size={20} className="animate-spin text-amber-500" /> Memuat daftar batch konsinyasi...
          </div>
        ) : batches.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada batch konsinyasi yang cocok dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">No Batch & Tanggal</th>
                  <th className="px-4 py-3">Produk & Mitra</th>
                  <th className="px-4 py-3 text-center">Setor</th>
                  <th className="px-4 py-3 text-center">Laku</th>
                  <th className="px-4 py-3 text-center">Retur</th>
                  <th className="px-4 py-3 text-center">Sisa</th>
                  <th className="px-4 py-3 text-right">Laba Toko</th>
                  <th className="px-4 py-3">Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.no_batch} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-xs font-bold text-slate-900">{b.no_batch}</p>
                      <p className="text-[11px] text-slate-500">
                        Setor: {formatTanggal(b.tgl_setor_barang)}
                      </p>
                      <p className="text-[11px] text-amber-700">
                        Batas: {formatTanggal(b.tgl_batas_ambil)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {b.nama_produk}{" "}
                        <span className="text-xs font-mono text-slate-400">({b.kode_sku})</span>
                      </p>
                      <p className="text-xs text-slate-500">{b.nama_supplier}</p>
                    </td>
                    <td className="px-4 py-3 text-center">{b.qty_setor_awal}</td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-600">
                      {b.qty_terjual_pos}
                    </td>
                    <td className="px-4 py-3 text-center text-rose-600">{b.qty_retur_rusak}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900">
                      {b.qty_barang_sisa}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 text-xs">
                      {formatRupiah(b.laba_komisi_toko)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{b.tindak_lanjut_sisa}</td>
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