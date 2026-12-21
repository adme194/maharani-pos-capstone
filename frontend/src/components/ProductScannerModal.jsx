import { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Camera,
  CameraOff,
  Upload,
  QrCode,
  Search,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Aperture,
} from "lucide-react";
import {
  predictProductByPhoto,
  lookupProductByBarcode,
  getScanErrorMessage,
} from "../api/scanClient";
import { formatRupiah, formatTanggal } from "../utils/formatters";

// Contoh barcode dummy dari products.csv (untuk uji coba & demo)
const DEMO_BARCODES = [
  { code: "8990000000020", label: "Brem Madiun (SKU-102)" },
  { code: "8990000000051", label: "Jenang Mirah (SKU-105)" },
  { code: "8990000000075", label: "Kopi Bubuk Robusta (SKU-107)" },
  { code: "8990000000082", label: "Kripik Pisang Coklat (SKU-108)" },
  { code: "8990000000099", label: "Kripik Tempe (SKU-109)" },
  { code: "8990000000129", label: "Sambal Pecel (SKU-112)" },
  { code: "8990000000136", label: "Sari Apel (SKU-113)" },
  { code: "8990000000174", label: "Wedang Uwuh Instan (SKU-117)" },
];

const findLiveCatalogMatches = (recognizedName, catalog) => {
  if (!recognizedName) return [];
  const target = recognizedName.trim().toLowerCase();
  const allItems = [...(catalog?.konsinyasi || []), ...(catalog?.reguler || [])];

  const exact = allItems.filter(
    (item) => item.nama_produk.trim().toLowerCase() === target
  );
  if (exact.length > 0) return exact;

  return allItems.filter((item) => {
    const prodName = item.nama_produk.trim().toLowerCase();
    return prodName.includes(target) || target.includes(prodName);
  });
};

const getCameraErrorMessage = (err) => {
  if (!err) return "Kamera tidak dapat dibuka.";
  if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
    return "Izin kamera ditolak browser. Klik ikon gembok/kamera di samping alamat website (URL), ubah Kamera menjadi Izinkan (Allow), lalu coba lagi.";
  }
  if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
    return "Kamera tidak ditemukan di perangkat ini. Pastikan webcam terpasang atau gunakan tombol Pilih Gambar File.";
  }
  if (err.name === "NotReadableError" || err.name === "TrackStartError") {
    return "Kamera sedang dipakai aplikasi lain (misalnya Zoom, Meet, atau aplikasi Kamera Windows). Tutup aplikasi tersebut lalu coba lagi.";
  }
  return `Gagal menyalakan kamera: ${err.message || "Coba muat ulang halaman."}`;
};

export default function ProductScannerModal({
  isOpen,
  onClose,
  catalog,
  onSelectProduct,
}) {
  const [mode, setMode] = useState("PHOTO"); // "PHOTO" | "BARCODE"
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");

  // State Kamera Live (WebRTC)
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const galleryInputRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  const resetResultState = useCallback(() => {
    setErrorMsg("");
    setResult(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
  }, []);

  // Tempelkan stream ke elemen <video> begitu elemennya tampil di DOM
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  // Matikan kamera otomatis saat modal ditutup atau komponen di-unmount
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, stopCamera]);

  if (!isOpen) return null;

  const startCamera = async () => {
    resetResultState();
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(
        "Browser tidak mendukung kamera langsung di alamat ini. Pastikan website dibuka lewat HTTPS (Vercel) atau localhost."
      );
      return;
    }

    setCameraStarting(true);
    try {
      let stream;
      try {
        // Prioritaskan kamera belakang di HP, otomatis jatuh ke webcam di laptop
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback paling aman jika perangkat menolak constraint resolusi/facingMode
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;
      setCameraActive(true);
    } catch (err) {
      setErrorMsg(getCameraErrorMessage(err));
    } finally {
      setCameraStarting(false);
    }
  };

  const runPhotoPrediction = async (fileOrBlob) => {
    setErrorMsg("");
    setResult(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(fileOrBlob);
    });
    setLoading(true);

    try {
      const data = await predictProductByPhoto(fileOrBlob);
      setResult(data);
    } catch (err) {
      setErrorMsg(getScanErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setErrorMsg("Kamera belum siap. Tunggu 1–2 detik sampai gambar muncul, lalu jepret lagi.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMsg("Gagal menangkap gambar dari kamera. Silakan coba lagi.");
          return;
        }
        stopCamera();
        runPhotoPrediction(blob);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleGalleryFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    stopCamera();
    runPhotoPrediction(file);
  };

  const handleBarcodeSearch = async (e, overrideCode = null) => {
    if (e) e.preventDefault();
    const code = (overrideCode ?? barcodeInput).trim();
    if (!code) {
      setErrorMsg("Masukkan atau pindai kode barcode terlebih dahulu.");
      return;
    }

    setBarcodeInput(code);
    setErrorMsg("");
    setResult(null);
    setLoading(true);

    try {
      const data = await lookupProductByBarcode(code);
      setResult(data);
    } catch (err) {
      setErrorMsg(getScanErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    stopCamera();
    resetResultState();
    onClose();
  };

  const liveMatches = result?.found
    ? findLiveCatalogMatches(result.name, catalog)
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl border-2 border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-emerald-800 text-white flex items-center justify-between">
          <div>
            <h2 className="font-bold text-xl">Scan Produk (AI & Barcode)</h2>
            <p className="text-sm text-emerald-100 mt-0.5">
              Kenali barang dengan kamera atau barcode, lalu masukkan ke kasir
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="p-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white"
            aria-label="Tutup scanner"
          >
            <X size={22} />
          </button>
        </div>

        {/* Pilihan Mode */}
        <div className="p-4 bg-stone-50 border-b-2 border-stone-200 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setMode("PHOTO");
              resetResultState();
            }}
            className={`py-3 px-4 rounded-xl text-base font-bold flex items-center justify-center gap-2 border-2 transition ${
              mode === "PHOTO"
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-stone-800 border-stone-300 hover:bg-stone-100"
            }`}
          >
            <Camera size={20} />
            <span>Scan Kamera</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode("BARCODE");
              resetResultState();
            }}
            className={`py-3 px-4 rounded-xl text-base font-bold flex items-center justify-center gap-2 border-2 transition ${
              mode === "BARCODE"
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-stone-800 border-stone-300 hover:bg-stone-100"
            }`}
          >
            <QrCode size={20} />
            <span>Scan Barcode</span>
          </button>
        </div>

        {/* Konten Utama */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {mode === "PHOTO" ? (
            <div className="space-y-4">
              {/* Tombol Buka/Tutup Kamera & Upload File */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {!cameraActive ? (
                  <button
                    type="button"
                    disabled={loading || cameraStarting}
                    onClick={startCamera}
                    className="py-4 px-4 bg-amber-400 hover:bg-amber-500 disabled:bg-stone-200 text-stone-950 font-bold text-base rounded-2xl flex items-center justify-center gap-2.5 border-2 border-amber-500 transition"
                  >
                    {cameraStarting ? (
                      <>
                        <Loader2 size={22} className="animate-spin" />
                        <span>Membuka Kamera...</span>
                      </>
                    ) : (
                      <>
                        <Camera size={22} />
                        <span>Buka Kamera Live</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="py-4 px-4 bg-red-100 hover:bg-red-200 text-red-900 font-bold text-base rounded-2xl flex items-center justify-center gap-2.5 border-2 border-red-300 transition"
                  >
                    <CameraOff size={22} />
                    <span>Matikan Kamera</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => galleryInputRef.current?.click()}
                  className="py-4 px-4 bg-white hover:bg-stone-100 disabled:bg-stone-100 text-stone-900 font-bold text-base rounded-2xl flex items-center justify-center gap-2.5 border-2 border-stone-300 transition"
                >
                  <Upload size={22} />
                  <span>Pilih Gambar File</span>
                </button>
              </div>

              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleGalleryFile}
                className="hidden"
              />

              {/* Layar Preview Kamera Live */}
              {cameraActive && (
                <div className="space-y-3">
                  <div className="relative rounded-2xl overflow-hidden bg-stone-950 border-2 border-emerald-700 aspect-video flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-emerald-700/90 text-white text-xs font-bold">
                      Kamera Aktif — Arahkan ke Produk
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="w-full py-4 px-5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-lg rounded-2xl flex items-center justify-center gap-2.5 shadow-md transition"
                  >
                    <Aperture size={24} />
                    <span>Jepret & Scan Produk Sekarang</span>
                  </button>
                </div>
              )}

              <p className="text-sm text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200">
                <strong>Catatan:</strong> Model foto AI mengenali 7 produk utama (Brem
                Madiun, Jenang Mirah, Kopi Bubuk Robusta, Kripik Pisang Coklat, Kripik
                Tempe, Sambal Pecel, Sari Apel). Untuk produk lainnya, gunakan tab{" "}
                <strong>Scan Barcode</strong>.
              </p>

              {previewUrl && !cameraActive && (
                <div className="flex justify-center">
                  <img
                    src={previewUrl}
                    alt="Foto produk yang dipindai"
                    className="max-h-48 rounded-2xl border-2 border-stone-200 object-contain"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleBarcodeSearch} className="space-y-3">
                <label className="block text-base font-bold text-stone-800">
                  Ketik atau Tembak Alat Scanner Barcode (13 Digit)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Contoh: 8990000000051"
                    className="flex-1 px-4 py-3.5 text-base border-2 border-stone-300 rounded-xl font-mono"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white font-bold text-base rounded-xl inline-flex items-center gap-2 shrink-0"
                  >
                    <Search size={20} />
                    <span>Cari</span>
                  </button>
                </div>
              </form>

              <div>
                <p className="text-sm font-semibold text-stone-700 mb-2">
                  Coba cepat barcode demo:
                </p>
                <div className="flex flex-wrap gap-2">
                  {DEMO_BARCODES.map((b) => (
                    <button
                      key={b.code}
                      type="button"
                      disabled={loading}
                      onClick={() => handleBarcodeSearch(null, b.code)}
                      className="px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-stone-100 hover:bg-amber-100 text-stone-800 border border-stone-300 transition"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Status Memuat */}
          {loading && (
            <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 flex items-center gap-3 text-amber-950">
              <Loader2 size={26} className="animate-spin shrink-0 text-amber-700" />
              <div className="text-sm">
                <p className="font-bold text-base">Sedang mengenali produk...</p>
                <p className="mt-0.5">
                  Jika server AI baru bangun dari mode tidur, proses pertama bisa memakan
                  waktu 30–90 detik.
                </p>
              </div>
            </div>
          )}

          {/* Pesan Error */}
          {errorMsg && !loading && (
            <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 text-red-900 flex items-start gap-2.5 text-sm font-medium">
              <AlertTriangle size={20} className="shrink-0 mt-0.5 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Hasil Pemindaian */}
          {result && !loading && (
            <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-4 bg-stone-50">
              {!result.found ? (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 text-amber-900 font-bold text-base">
                    <AlertTriangle size={20} className="shrink-0 mt-0.5 text-amber-700" />
                    <span>{result.message || "Produk tidak dikenali."}</span>
                  </div>
                  {Array.isArray(result.alternatives) && result.alternatives.length > 0 && (
                    <p className="text-sm text-stone-700">
                      Tebakan terdekat:{" "}
                      {result.alternatives
                        .map((a) => `${a.name} (${Math.round(a.confidence * 100)}%)`)
                        .join(", ")}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    {result.image && (
                      <img
                        src={result.image}
                        alt={result.name}
                        className="w-20 h-20 rounded-xl object-cover border-2 border-stone-200 bg-white shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                        <CheckCircle2 size={14} /> Produk Dikenali AI
                      </span>
                      <h3 className="text-xl font-bold text-stone-900 mt-1">
                        {result.name}
                      </h3>
                      <p className="text-sm text-stone-600">
                        Kategori: {result.type || "-"}
                        {result.confidence
                          ? ` • Keyakinan ${Math.round(result.confidence * 100)}%`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {/* Pencocokan Real-Time dengan Stok Kasir (Neon) */}
                  <div className="border-t-2 border-stone-200 pt-3 space-y-2.5">
                    <p className="text-sm font-bold text-stone-800">
                      Stok Tersedia di Mesin Kasir (Data Real-Time Toko):
                    </p>

                    {liveMatches.length === 0 ? (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
                        Produk <strong>{result.name}</strong> saat ini stoknya sedang{" "}
                        <strong>habis (0 pcs)</strong> di katalog kasir aktif.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {liveMatches.slice(0, 3).map((item, idx) => (
                          <div
                            key={
                              item.tipe_stok === "REGULER"
                                ? item.id_produk_reguler
                                : item.no_batch
                            }
                            className={`p-3.5 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white ${
                              idx === 0 ? "border-emerald-600" : "border-stone-200"
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                    item.tipe_stok === "KONSINYASI"
                                      ? "bg-amber-100 text-amber-950"
                                      : "bg-blue-100 text-blue-950"
                                  }`}
                                >
                                  {item.tipe_stok === "KONSINYASI"
                                    ? `TITIPAN • ${item.no_batch}`
                                    : "BARANG TOKO"}
                                </span>
                                {idx === 0 && item.tipe_stok === "KONSINYASI" && (
                                  <span className="text-xs font-bold text-emerald-800">
                                    (Prioritas Jual Dulu)
                                  </span>
                                )}
                              </div>
                              <p className="text-base font-bold text-stone-900 mt-1">
                                {formatRupiah(item.harga_jual)}{" "}
                                <span className="text-sm font-semibold text-stone-600">
                                  • Sisa {item.stok_tersedia} pcs
                                </span>
                              </p>
                              <p className="text-xs text-stone-600">
                                {item.info_tambahan}
                                {item.tgl_batas_ambil
                                  ? ` • Batas ambil: ${formatTanggal(item.tgl_batas_ambil)}`
                                  : ""}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                onSelectProduct(item);
                                handleCloseModal();
                              }}
                              className="px-4 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl inline-flex items-center justify-center gap-1.5 shrink-0"
                            >
                              <Plus size={18} />
                              <span>Masuk Keranjang</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}