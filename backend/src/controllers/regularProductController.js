const prisma = require("../config/prisma");

const generateNextRegularId = async () => {
  const existing = await prisma.produkReguler.findMany({
    select: { id_produk: true },
  });
  const used = new Set(existing.map((p) => p.id_produk));
  let num = existing.length + 1;
  while (used.has(`REG-${String(num).padStart(3, "0")}`)) {
    num += 1;
  }
  return `REG-${String(num).padStart(3, "0")}`;
};

const enrichProduct = (p) => ({
  ...p,
  tipe_stok: "REGULER",
  margin_per_pcs: p.harga_jual - p.harga_beli,
  status_stok:
    p.stok_aktif === 0
      ? "HABIS"
      : p.stok_aktif <= p.stok_minimum
      ? "MENIPIS"
      : "AMAN",
});

const getAllRegularProducts = async (req, res, next) => {
  try {
    const { search, kategori, only_low_stock } = req.query;
    const where = {};

    if (search) {
      where.OR = [
        { nama_produk: { contains: search, mode: "insensitive" } },
        { kode_sku: { contains: search, mode: "insensitive" } },
      ];
    }
    if (kategori) {
      where.kategori = kategori;
    }

    const products = await prisma.produkReguler.findMany({
      where,
      orderBy: { id_produk: "asc" },
    });

    let enriched = products.map(enrichProduct);
    if (only_low_stock === "true") {
      enriched = enriched.filter((p) => p.stok_aktif <= p.stok_minimum);
    }

    return res.status(200).json({
      success: true,
      message: "Daftar produk reguler (stok milik toko) berhasil diambil.",
      total: enriched.length,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
};

const createRegularProduct = async (req, res, next) => {
  try {
    const id_produk = req.body.id_produk || (await generateNextRegularId());

    const created = await prisma.produkReguler.create({
      data: {
        ...req.body,
        id_produk,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Produk reguler baru berhasil ditambahkan.",
      data: enrichProduct(created),
    });
  } catch (err) {
    next(err);
  }
};

const updateRegularProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await prisma.produkReguler.update({
      where: { id_produk: id },
      data: req.body,
    });

    return res.status(200).json({
      success: true,
      message: "Data produk reguler berhasil diperbarui.",
      data: enrichProduct(updated),
    });
  } catch (err) {
    next(err);
  }
};

const adjustRegularStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { mode, jumlah } = req.body;

    if (mode === "TAMBAH" && jumlah <= 0) {
      return res.status(400).json({
        success: false,
        message: "Jumlah restock (mode TAMBAH) harus lebih dari 0.",
      });
    }

    const updated = await prisma.produkReguler.update({
      where: { id_produk: id },
      data:
        mode === "TAMBAH"
          ? { stok_aktif: { increment: jumlah } }
          : { stok_aktif: jumlah },
    });

    return res.status(200).json({
      success: true,
      message:
        mode === "TAMBAH"
          ? `Stok ${updated.nama_produk} berhasil ditambah sebanyak ${jumlah} pcs.`
          : `Stock opname ${updated.nama_produk} berhasil disesuaikan menjadi ${jumlah} pcs.`,
      data: enrichProduct(updated),
    });
  } catch (err) {
    next(err);
  }
};

const deleteRegularProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.produkReguler.delete({
      where: { id_produk: id },
    });

    return res.status(200).json({
      success: true,
      message: `Produk reguler ${id} berhasil dihapus.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllRegularProducts,
  createRegularProduct,
  updateRegularProduct,
  adjustRegularStock,
  deleteRegularProduct,
};