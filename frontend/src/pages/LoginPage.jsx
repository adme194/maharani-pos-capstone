import { useState } from "react";
import { Store, Eye, EyeOff, Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../api/axiosClient";

const ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  OWNER: "Pemilik Toko",
  KASIR: "Kasir",
};

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const userData = await login(email, password);
      const label = ROLE_LABELS[userData.role] || userData.role;
      showToast(`Selamat datang, ${userData.nama} (${label}).`, "success");
    } catch (err) {
      const msg = getErrorMessage(err);
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (roleType) => {
    setErrorMsg("");
    if (roleType === "SUPER_ADMIN") {
      setEmail("superadmin@maharani.com");
      setPassword("superadmin123");
    } else if (roleType === "OWNER") {
      setEmail("owner@maharani.com");
      setPassword("owner123");
    } else {
      setEmail("kasir@maharani.com");
      setPassword("kasir123");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl overflow-hidden border-2 border-stone-200">
        {/* Header Hijau Tua Hangat — Kontras Tinggi */}
        <div className="bg-emerald-800 p-6 sm:p-7 text-white flex items-center gap-4">
          <div className="bg-amber-400 p-3 rounded-2xl text-stone-950 shrink-0">
            <Store size={30} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Kasir Maharani</h1>
            <p className="text-sm text-emerald-100 mt-0.5">
              Pencatatan Barang Toko & Barang Titipan UMKM
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-stone-900">Masuk ke Aplikasi</h2>
            <p className="text-sm text-stone-600 mt-1">
              Masukkan email dan kata sandi yang diberikan oleh Super Admin.
            </p>
          </div>

          {errorMsg && (
            <div className="p-4 bg-red-50 border-2 border-red-300 text-red-900 rounded-xl text-sm font-medium flex items-start gap-2.5">
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-red-700" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-base font-bold text-stone-800 mb-1.5">
              Alamat Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Contoh: superadmin@maharani.com"
              className="w-full px-4 py-3.5 text-base border-2 border-stone-300 rounded-xl bg-white text-stone-900 placeholder-stone-400"
            />
          </div>

          <div>
            <label className="block text-base font-bold text-stone-800 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ketik kata sandi di sini"
                className="w-full px-4 py-3.5 pr-14 text-base border-2 border-stone-300 rounded-xl bg-white text-stone-900 placeholder-stone-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-stone-600 hover:text-stone-900"
                aria-label="Lihat atau sembunyikan kata sandi"
              >
                {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white font-bold text-lg rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
          >
            {submitting ? (
              <>
                <Loader2 size={22} className="animate-spin" />
                <span>Sedang Memeriksa...</span>
              </>
            ) : (
              <span>Masuk Sekarang</span>
            )}
          </button>

          <div className="pt-4 border-t-2 border-stone-100">
            <p className="text-sm text-stone-700 font-semibold mb-2.5 flex items-center gap-2">
              <ShieldCheck size={18} className="text-emerald-700" />
              <span>Pilih cepat akun untuk uji coba / presentasi:</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo("SUPER_ADMIN")}
                className="py-3 px-3 text-sm font-bold rounded-xl border-2 border-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 transition"
              >
                Super Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo("OWNER")}
                className="py-3 px-3 text-sm font-bold rounded-xl border-2 border-amber-500 bg-amber-50 hover:bg-amber-100 text-amber-950 transition"
              >
                Pemilik Toko
              </button>
              <button
                type="button"
                onClick={() => fillDemo("KASIR")}
                className="py-3 px-3 text-sm font-bold rounded-xl border-2 border-blue-500 bg-blue-50 hover:bg-blue-100 text-blue-950 transition"
              >
                Kasir
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}