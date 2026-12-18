import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  PackageCheck,
  Users,
  FileSpreadsheet,
  Store,
  BookOpen,
  LogOut,
  X,
  ShieldCheck,
} from "lucide-react";

const ROLE_DISPLAY = {
  SUPER_ADMIN: {
    label: "Super Admin",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-400",
  },
  OWNER: {
    label: "Pemilik Toko",
    badgeClass: "bg-amber-100 text-amber-950 border-amber-400",
  },
  KASIR: {
    label: "Kasir",
    badgeClass: "bg-blue-100 text-blue-950 border-blue-400",
  },
};

export default function Sidebar({
  user,
  activeMenu,
  setActiveMenu,
  isOpen,
  onClose,
  onOpenGuide,
  onLogout,
}) {
  const managerMenus = [
    { id: "dashboard", label: "Beranda & Bantuan", icon: LayoutDashboard },
    { id: "pos", label: "Mesin Kasir", icon: ShoppingCart },
    { id: "regular", label: "Barang Milik Toko", icon: Package },
    { id: "consignment", label: "Barang Titipan", icon: PackageCheck },
    { id: "suppliers", label: "Daftar Pemasok", icon: Users },
    { id: "settlement", label: "Tagihan Pemasok", icon: FileSpreadsheet },
  ];

  const superAdminMenus = [
    ...managerMenus,
    { id: "users", label: "Kelola Akun", icon: ShieldCheck },
  ];

  const kasirMenus = [
    { id: "pos", label: "Mesin Kasir", icon: ShoppingCart },
  ];

  let menus = kasirMenus;
  if (user?.role === "SUPER_ADMIN") menus = superAdminMenus;
  else if (user?.role === "OWNER") menus = managerMenus;

  const roleInfo = ROLE_DISPLAY[user?.role] || {
    label: user?.role || "Pengguna",
    badgeClass: "bg-stone-100 text-stone-800 border-stone-300",
  };

  const handleSelectMenu = (id) => {
    setActiveMenu(id);
    onClose();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-stone-900 w-72">
      {/* Logo Toko */}
      <div className="p-5 bg-emerald-800 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-400 p-2.5 rounded-xl text-stone-950">
            <Store size={22} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Kasir Maharani</h1>
            <p className="text-xs text-emerald-100">Toko & Barang Titipan</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-1.5 text-emerald-100 hover:text-white"
          aria-label="Tutup menu"
        >
          <X size={24} />
        </button>
      </div>

      {/* Info Pengguna Aktif */}
      <div className="px-5 py-4 border-b-2 border-stone-200 bg-stone-50">
        <p className="text-base font-bold text-stone-900 truncate">{user?.nama}</p>
        <p className="text-xs text-stone-600 truncate mt-0.5">{user?.email}</p>
        <span
          className={`inline-block mt-2 text-xs font-bold px-3 py-1 rounded-full border ${roleInfo.badgeClass}`}
        >
          {roleInfo.label}
        </span>
      </div>

      {/* Daftar Menu Besar & Mudah Dibaca */}
      <nav className="flex-1 p-3.5 space-y-1.5 overflow-y-auto">
        {menus.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectMenu(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-base transition text-left ${
                isActive
                  ? "bg-emerald-700 text-white font-bold shadow-sm"
                  : "text-stone-800 font-semibold hover:bg-stone-100"
              }`}
            >
              <Icon size={21} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Tombol Panduan & Keluar */}
      <div className="p-4 border-t-2 border-stone-200 bg-stone-50 space-y-2.5">
        <button
          onClick={() => {
            onClose();
            onOpenGuide();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 transition"
        >
          <BookOpen size={18} />
          <span>Cara Pakai Aplikasi</span>
        </button>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 transition"
        >
          <LogOut size={18} />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:shrink-0 border-r-2 border-stone-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-stone-950/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50 flex h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}