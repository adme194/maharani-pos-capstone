import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Otomatis sisipkan token JWT pada setiap request
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("maharani_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Tangani token kedaluwarsa secara global
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes("/auth/login");
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem("maharani_token");
      localStorage.removeItem("maharani_user");
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(error);
  }
);

// Helper merapikan pesan error dari Backend / Joi / Jaringan
export const getErrorMessage = (error) => {
  if (!error) return "Terjadi kesalahan yang tidak diketahui.";
  if (error.code === "ECONNABORTED") {
    return "Server sedang bangun dari mode hemat (cold start) atau koneksi lambat. Tunggu beberapa detik lalu coba lagi.";
  }
  if (!error.response) {
    return "Tidak dapat terhubung ke server backend. Pastikan server API sedang aktif.";
  }

  const data = error.response.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(" ");
  }
  return data?.message || `Permintaan gagal (kode ${error.response.status}).`;
};

export default axiosClient;