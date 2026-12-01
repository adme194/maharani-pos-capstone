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
} from "lucide-react";

export default function Sidebar({
  user,
  activeMenu,
  setActiveMenu,
  isOpen,
  onClose,
  onOpenGuide,
  onLogout,
}) {
  const ownerMenus = [
    { id: "dashboard", label: "Dashboard & AI Copilot", icon: LayoutDashboard },
    { id: "pos", label: "Kasir POS (Multi-Item)", icon: ShoppingCart },
    { id: "regular", label: "Produk Reguler (Toko)", icon: Package },
    { id: "consignment", label: "Konsinyasi & Batch", icon: PackageCheck },
    { id: "suppliers", label: "Master Supplier", icon: Users },
    { id: "settlement", label: "Rekonsiliasi & Tagihan", icon: FileSpreadsheet },
  ];

  const kasirMenus = [
    { id: "pos", label: "Kasir POS (Multi-Item)", icon: ShoppingCart },
  ];

  const menus = user?.role === "OWNER" ? ownerMenus : kasirMenus;

  const handleSelectMenu = (id) => {
    setActiveMenu(id);
    onClose();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 w-64">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 p-2 rounded-lg text-slate-950">
            <Store size={20} />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight">Maharani POS</h1>
            <p className="text-xs text-slate-400">Reguler & Konsinyasi</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-1 text-slate-400 hover:text-white"
          aria-label="Tutup menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/40">
        <p className="text-xs font-semibold text-white truncate">{user?.nama}</p>
        <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
          {user?.role}
        </span>
      </div>

      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
        {menus.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectMenu(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition text-left ${
                isActive
                  ? "bg-slate-800 text-amber-400 font-semibold border border-slate-700"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-slate-800 space-y-2">
        <button
          onClick={() => {
            onClose();
            onOpenGuide();
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-amber-300 transition"
        >
          <BookOpen size={15} />
          <span>Panduan Penggunaan UMKM</span>
        </button>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 transition"
        >
          <LogOut size={15} />
          <span>Keluar Akun</span>
        </button>

        <p className="text-[11px] text-slate-500 pt-1 px-1">
          Tim Capstone A26-CS097
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}