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

const PAGE_TITLES = {
  dashboard: {
    title: "Dashboard Ringkasan, Prediksi & AI Copilot",
    subtitle: "Pemisahan performa stok reguler toko dan stok konsinyasi mitra secara real-time",
  },
  pos: {
    title: "Kasir Point of Sale (Multi-Item)",
    subtitle: "Transaksi campuran stok reguler & konsinyasi dengan pemotongan stok otomatis",
  },
  regular: {
    title: "Manajemen Produk Reguler (Stok Milik Toko)",
    subtitle: "Kelola katalog produk sendiri, harga modal, harga jual, dan restock/opname",
  },
  consignment: {
    title: "Manajemen Batch Konsinyasi (Drop-off & Retur)",
    subtitle: "Catat barang titipan masuk, batas tanggal ambil, dan pengambilan sisa/retur",
  },
  suppliers: {
    title: "Master Data Mitra Pemasok UMKM",
    subtitle: "Daftar mitra konsinyasi, komisi toko, siklus tagihan, dan rekening pembayaran",
  },
  settlement: {
    title: "Rekonsiliasi & Pelunasan Tagihan Pemasok",
    subtitle: "Hitung tagihan bersih per batch, catat cicilan/pelunasan, dan ekspor CSV",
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
    } else if (user?.role === "OWNER") {
      setActiveMenu("dashboard");
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    showToast("Anda telah keluar dari sistem.", "info");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 size={32} className="animate-spin text-amber-500" />
        <p className="text-sm font-medium">Memeriksa sesi login...</p>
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

  const currentHeader = PAGE_TITLES[activeMenu] || PAGE_TITLES.dashboard;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row text-slate-900">
      <ToastContainer />

      {/* Mobile Top Navbar */}
      <div className="lg:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-1.5 rounded-lg hover:bg-slate-800"
          aria-label="Buka menu navigasi"
        >
          <Menu size={22} />
        </button>
        <span className="font-bold text-sm">Maharani POS ({user.role})</span>
        <button
          onClick={() => setGuideOpen(true)}
          className="p-1.5 rounded-lg text-amber-400 hover:bg-slate-800"
          aria-label="Panduan penggunaan"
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
        <header className="mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {currentHeader.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {currentHeader.subtitle}
          </p>
        </header>

        {activeMenu === "dashboard" && user.role === "OWNER" && <DashboardPage />}
        {activeMenu === "pos" && <PosPage />}
        {activeMenu === "regular" && user.role === "OWNER" && <RegularProductsPage />}
        {activeMenu === "consignment" && user.role === "OWNER" && <ConsignmentPage />}
        {activeMenu === "suppliers" && user.role === "OWNER" && <SuppliersPage />}
        {activeMenu === "settlement" && user.role === "OWNER" && <SettlementPage />}
      </main>

      <UserGuideModal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        userRole={user.role}
      />
    </div>
  );
}