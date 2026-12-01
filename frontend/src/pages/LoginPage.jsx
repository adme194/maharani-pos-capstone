import { useState } from "react";
import { Store, Eye, EyeOff, Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../api/axiosClient";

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
      showToast(`Selamat datang, ${userData.nama} (${userData.role}).`, "success");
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
    if (roleType === "OWNER") {
      setEmail("owner@maharani.com");
      setPassword("owner123");
    } else {
      setEmail("kasir@maharani.com");
      setPassword("kasir123");
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-slate-950 p-6 text-white flex items-center gap-3.5">
          <div className="bg-amber-500 p-2.5 rounded-xl text-slate-950">
            <Store size={26} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Maharani POS</h1>
            <p className="text-xs text-slate-400">
              Sistem Kasir, Stok Reguler & Konsinyasi UMKM
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Masuk ke Aplikasi</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gunakan akun Owner atau Kasir yang terdaftar di sistem.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Akun
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@maharani.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Tampilkan atau sembunyikan kata sandi"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-slate-950 font-bold text-sm rounded-xl transition flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Memverifikasi Akun...
              </>
            ) : (
              "Masuk"
            )}
          </button>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-[11px] text-slate-500 font-medium mb-2 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-600" />
              Isi cepat akun demo (untuk pengujian):
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo("OWNER")}
                className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
              >
                Akun Owner
              </button>
              <button
                type="button"
                onClick={() => fillDemo("KASIR")}
                className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
              >
                Akun Kasir
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}