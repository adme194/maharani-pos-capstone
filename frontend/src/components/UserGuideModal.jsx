import { X, BookOpen, CheckCircle2 } from "lucide-react";

export default function UserGuideModal({ isOpen, onClose, userRole }) {
  if (!isOpen) return null;

  const steps = [
    {
      title: "1. Bedakan Stok Milik Toko vs. Barang Titipan",
      desc: "Produk yang dibeli/diproduksi sendiri dicatat di menu Produk Reguler. Barang titipan dari pemasok lokal dicatat per kedatangan (batch) di menu Konsinyasi & Batch.",
    },
    {
      title: "2. Catat Setoran Barang Titipan (Drop-off)",
      desc: "Setiap pemasok menitipkan barang, Owner memilih mitra supplier, memasukkan jumlah setor, harga setor pemasok, harga jual kasir, dan tanggal batas ambil. Nomor batch dibuat otomatis.",
    },
    {
      title: "3. Proses Belanja Campuran di Kasir POS",
      desc: "Kasir dapat memasukkan produk reguler dan produk titipan ke dalam satu keranjang belanja sekaligus. Saat disimpan, stok reguler maupun sisa batch titipan langsung terpotong otomatis tanpa selisih.",
    },
    {
      title: "4. Retur Barang Sisa (Pick-up) & Pelunasan (Settlement)",
      desc: "Saat pemasok datang mengambil sisa barang atau jatuh tempo, catat jumlah barang sisa/rusak di menu Konsinyasi, lalu catat cicilan atau pelunasan di menu Rekonsiliasi & Tagihan dan ekspor laporan CSV.",
    },
    {
      title: "5. Pantau Prediksi Kuota & AI Copilot",
      desc: "Gunakan Dashboard untuk melihat barang titipan lambat laku, saran kuota titipan dari analisis data, serta tanya langsung AI Copilot untuk prioritas pembayaran pemasok.",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-lg">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                Panduan Penggunaan Maharani POS
              </h2>
              <p className="text-xs text-slate-500">
                Peran aktif Anda:{" "}
                <span className="font-semibold text-slate-700">{userRole}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5">
          {steps.map((step) => (
            <div
              key={step.title}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex gap-3"
            >
              <CheckCircle2
                size={18}
                className="text-emerald-600 shrink-0 mt-0.5"
              />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition"
          >
            Mengerti, Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
}