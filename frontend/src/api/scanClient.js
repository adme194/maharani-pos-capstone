import axios from "axios";

const SCAN_API_URL = (
  import.meta.env.VITE_SCAN_API_URL ||
  "https://maharani-scan-e95cd.containers.snapdeploy.app"
).replace(/\/+$/, "");

const scanAxios = axios.create({
  baseURL: SCAN_API_URL,
  timeout: 100000, // 100 detik: antisipasi cold start server gratis (60-90 detik)
});

const normalizeScanResponse = (data) => {
  if (!data || typeof data !== "object") {
    return { found: false, message: "Respons server scanner tidak valid." };
  }
  if (typeof data.image === "string" && data.image.startsWith("/")) {
    return { ...data, image: `${SCAN_API_URL}${data.image}` };
  }
  return data;
};

// Perkecil foto kamera HP (maks 640px) agar upload cepat & hemat kuota
const compressImageToBlob = (file, maxDim = 640) =>
  new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => resolve(blob || file),
        "image/jpeg",
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });

export const predictProductByPhoto = async (file) => {
  const compressed = await compressImageToBlob(file);
  const formData = new FormData();
  formData.append("file", compressed, "produk.jpg");

  const res = await scanAxios.post("/api/predict", formData);
  return normalizeScanResponse(res.data);
};

export const lookupProductByBarcode = async (code) => {
  const cleanCode = String(code || "").trim();
  const res = await scanAxios.get(`/api/barcode/${encodeURIComponent(cleanCode)}`);
  return normalizeScanResponse(res.data);
};

export const getScanErrorMessage = (error) => {
  if (!error) return "Gagal memproses pemindaian.";
  if (error.code === "ECONNABORTED") {
    return "Server scanner AI terlalu lama merespons (sedang bangun dari mode tidur). Silakan coba sekali lagi.";
  }
  if (!error.response) {
    return "Tidak dapat terhubung ke server scanner AI. Pastikan koneksi internet aktif.";
  }
  return (
    error.response.data?.error?.message ||
    error.response.data?.message ||
    `Pemindaian gagal (kode ${error.response.status}).`
  );
};