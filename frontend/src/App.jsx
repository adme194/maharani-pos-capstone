import { useState, useEffect } from "react";
import { Menu, Loader2, BookOpen } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import Sidebar from "./components/Sidebar";
import ToastContainer from "./components/ToastContainer";
import UserGuideModal from "./components/UserGuideModal";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PosPage from "./pages/PosPage";
import RegularProductsPage from "./pages/RegularProductsPage";
import ConsignmentPage from "./pages/ConsignmentPage";
import SuppliersPage from "./pages/SuppliersPage";
import SettlementPage from "./pages/SettlementPage";
import UsersPage from "./pages/UsersPage";

const PAGE_TITLES = {
  dashboard: {
    title: "Beranda & Bantuan Toko",
    subtitle: "Ringkasan stok toko sendiri, barang titipan, sisa hutang pemasok, dan asisten pintar",
  },
  pos: {
    title: "Mesin Kasir",
    subtitle: "Catat belanja pembeli (bisa campur barang titipan dan barang toko) — stok otomatis berkurang",
  },
  regular: {
    title: "Barang Milik Toko",
    subtitle: "Daftar produk yang dibeli atau diproduksi sendiri oleh toko beserta jumlah stoknya",
  },
  consignment: {
    title: "Barang Titipan (Konsinyasi)",
    subtitle: "Catat barang titipan baru yang datang dan catat barang sisa yang diambil kembali oleh pemasok",
  },
  suppliers: {
    title: "Daftar Pemasok",
    subtitle: "Data pemilik barang titipan, potongan komisi toko, jadwal bayar, dan nomor rekening",
  },
  settlement: {
    title: "Tagihan Pemasok",
    subtitle: "Hitung otomatis berapa rupiah yang wajib dibayarkan ke pemasok dan catat pembayarannya",
  },
  users: {
    title: "Kelola Akun Pengguna (Super Admin)",
    subtitle: "Tambah akun Pemilik Toko atau Kasir, atur ulang kata sandi, dan kelola akses masuk",
  },
};

export default function App() {
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();

  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (user?.role === "KASIR") {
      setActiveMenu("pos");
    } else if (user?.role === "OWNER" || user?.role === "SUPER_ADMIN") {
      setActiveMenu("dashboard");
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    showToast("Anda berhasil keluar dari aplikasi.", "info");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center gap-3 text-stone-700">
        <Loader2 size={36} className="animate-spin text-emerald-700" />
        <p className="text-base font-semibold">Sedang menyiapkan aplikasi...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <ToastContainer />
        <LoginPage />
      </>
    );
  }

  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const isManager = user.role === "SUPER_ADMIN" || user.role === "OWNER";
  const currentHeader = PAGE_TITLES[activeMenu] || PAGE_TITLES.dashboard;

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col lg:flex-row text-stone-900">
      <ToastContainer />

      {/* Header Atas Khusus HP */}
      <div className="lg:hidden sticky top-0 z-30 bg-emerald-800 text-white px-4 py-3.5 flex items-center justify-between shadow-md">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 inline-flex items-center gap-2 text-sm font-bold"
          aria-label="Buka menu"
        >
          <Menu size={22} />
          <span>Menu</span>
        </button>
        <span className="font-bold text-base">Kasir Maharani</span>
        <button
          onClick={() => setGuideOpen(true)}
          className="p-2 rounded-xl bg-amber-400 text-stone-950 font-bold"
          aria-label="Cara pakai"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <Sidebar
        user={user}
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenGuide={() => setGuideOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <header className="mb-6 pb-4 border-b-2 border-stone-200">
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
            {currentHeader.title}
          </h1>
          <p className="text-sm sm:text-base text-stone-600 mt-1">
            {currentHeader.subtitle}
          </p>
        </header>

        {activeMenu === "dashboard" && isManager && <DashboardPage />}
        {activeMenu === "pos" && <PosPage />}
        {activeMenu === "regular" && isManager && <RegularProductsPage />}
        {activeMenu === "consignment" && isManager && <ConsignmentPage />}
        {activeMenu === "suppliers" && isManager && <SuppliersPage />}
        {activeMenu === "settlement" && isManager && <SettlementPage />}
        {activeMenu === "users" && isSuperAdmin && <UsersPage />}
      </main>

      <UserGuideModal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        userRole={user.role}
      />
    </div>
  );
}