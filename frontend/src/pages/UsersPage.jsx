import { useState, useEffect, useCallback } from "react";
import {
  UserPlus,
  ShieldCheck,
  KeyRound,
  Trash2,
  RefreshCw,
  Loader2,
  X,
} from "lucide-react";
import axiosClient, { getErrorMessage } from "../api/axiosClient";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { formatWaktu } from "../utils/formatters";

const EMPTY_FORM = {
  nama: "",
  email: "",
  password: "",
  role: "KASIR",
};

const ROLE_BADGE = {
  SUPER_ADMIN: {
    text: "Super Admin",
    cls: "bg-emerald-100 text-emerald-900 border-emerald-300",
  },
  OWNER: {
    text: "Pemilik Toko",
    cls: "bg-amber-100 text-amber-950 border-amber-300",
  },
  KASIR: {
    text: "Kasir",
    cls: "bg-blue-100 text-blue-950 border-blue-300",
  },
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Modal ganti kata sandi
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/auth/users");
      setUsers(res.data.data || []);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await axiosClient.post("/auth/register", {
        nama: form.nama.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });
      showToast(res.data.message, "success");
      setForm(EMPTY_FORM);
      fetchUsers();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    try {
      const res = await axiosClient.patch(`/auth/users/${resetTarget.id}/password`, {
        password_baru: newPassword,
      });
      showToast(res.data.message, "success");
      setResetTarget(null);
      setNewPassword("");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Yakin ingin menghapus akun "${u.nama}" (${u.email})?`)) return;
    try {
      const res = await axiosClient.delete(`/auth/users/${u.id}`);
      showToast(res.data.message, "success");
      fetchUsers();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Buat Akun Baru */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white p-6 rounded-2xl border-2 border-stone-200 shadow-sm space-y-5"
      >
        <div className="flex items-center gap-3 border-b-2 border-stone-100 pb-4">
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
            <UserPlus size={22} />
          </div>
          <div>
            <h2 className="font-bold text-lg text-stone-900">Buat Akun Pengguna Baru</h2>
            <p className="text-sm text-stone-600">
              Hanya Super Admin yang dapat menambahkan akun Pemilik Toko atau Kasir.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-bold text-stone-800 mb-1.5">Nama Lengkap</label>
            <input
              type="text"
              required
              placeholder="Contoh: Ibu Siti (Kasir Pagi)"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full px-3.5 py-3 text-base border-2 border-stone-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-stone-800 mb-1.5">Alamat Email</label>
            <input
              type="email"
              required
              placeholder="kasir2@maharani.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-3 text-base border-2 border-stone-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-stone-800 mb-1.5">
              Kata Sandi (Min. 6 huruf)
            </label>
            <input
              type="password"
              minLength={6}
              required
              placeholder="Minimal 6 karakter"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3.5 py-3 text-base border-2 border-stone-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-stone-800 mb-1.5">Jabatan / Peran</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3.5 py-3 text-base border-2 border-stone-300 rounded-xl bg-white"
            >
              <option value="KASIR">Kasir (Khusus Mesin Kasir)</option>
              <option value="OWNER">Pemilik Toko (Semua Menu Toko)</option>
              <option value="SUPER_ADMIN">Super Admin (Penuh + Kelola Akun)</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white font-bold text-base rounded-xl inline-flex items-center gap-2 transition"
          >
            {submitting && <Loader2 size={18} className="animate-spin" />}
            <span>Simpan Akun Baru</span>
          </button>
        </div>
      </form>

      {/* Tabel Daftar Akun Terdaftar */}
      <div className="bg-white rounded-2xl border-2 border-stone-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b-2 border-stone-100 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={22} className="text-emerald-700" />
            <h3 className="font-bold text-lg text-stone-900">
              Daftar Akun Terdaftar ({users.length} akun)
            </h3>
          </div>
          <button
            onClick={fetchUsers}
            className="px-4 py-2.5 text-sm font-bold border-2 border-stone-300 rounded-xl hover:bg-stone-100 inline-flex items-center gap-2"
          >
            <RefreshCw size={16} /> Muat Ulang
          </button>
        </div>

        {loading ? (
          <div className="p-10 flex justify-center items-center gap-3 text-stone-600 text-base">
            <Loader2 size={24} className="animate-spin text-emerald-700" /> Memuat daftar akun...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead className="bg-stone-100 text-stone-800 text-sm uppercase">
                <tr>
                  <th className="px-5 py-3.5">Nama Pengguna</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Peran</th>
                  <th className="px-5 py-3.5">Dibuat Pada</th>
                  <th className="px-5 py-3.5 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-stone-100">
                {users.map((u) => {
                  const badge = ROLE_BADGE[u.role] || {
                    text: u.role,
                    cls: "bg-stone-100 text-stone-800 border-stone-300",
                  };
                  const isSelf = u.id === currentUser?.id;

                  return (
                    <tr key={u.id} className="hover:bg-stone-50">
                      <td className="px-5 py-4 font-bold text-stone-900">
                        {u.nama}{" "}
                        {isSelf && (
                          <span className="text-xs font-semibold text-emerald-700">(Anda)</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-stone-700">{u.email}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block text-sm font-bold px-3 py-1 rounded-full border ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-stone-600">
                        {formatWaktu(u.created_at)}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => {
                              setResetTarget(u);
                              setNewPassword("");
                            }}
                            className="px-3.5 py-2 text-sm font-bold rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 inline-flex items-center gap-1.5"
                          >
                            <KeyRound size={16} /> Ganti Sandi
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="px-3.5 py-2 text-sm font-bold rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 inline-flex items-center gap-1.5"
                            >
                              <Trash2 size={16} /> Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ganti Kata Sandi */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl border-2 border-stone-200"
          >
            <div className="flex items-center justify-between border-b-2 border-stone-100 pb-3">
              <div>
                <h3 className="font-bold text-lg text-stone-900">Ganti Kata Sandi</h3>
                <p className="text-sm text-stone-600">
                  Akun: <strong>{resetTarget.nama}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1.5 text-stone-500 hover:text-stone-900"
              >
                <X size={22} />
              </button>
            </div>

            <div>
              <label className="block text-sm font-bold text-stone-800 mb-1.5">
                Kata Sandi Baru (Minimal 6 karakter)
              </label>
              <input
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ketik kata sandi baru"
                className="w-full px-4 py-3 text-base border-2 border-stone-300 rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-5 py-3 text-sm font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="px-5 py-3 bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white text-sm font-bold rounded-xl inline-flex items-center gap-2"
              >
                {resetting && <Loader2 size={16} className="animate-spin" />}
                <span>Simpan Kata Sandi</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}