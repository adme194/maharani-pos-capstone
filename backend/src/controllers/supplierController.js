const prisma = require("../config/prisma");

const formatSupplier = (s) => ({
  ...s,
  persen_komisi_toko: Number(s.persen_komisi_toko),
});

const generateNextSupplierId = async () => {
  const existing = await prisma.masterSupplier.findMany({
    select: { id_supplier: true },
  });
  const used = new Set(existing.map((item) => item.id_supplier));
  let num = existing.length + 1;
  while (used.has(`SUP-${String(num).padStart(2, "0")}`)) {
    num += 1;
  }
  return `SUP-${String(num).padStart(2, "0")}`;
};

const getAllSuppliers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const where = search
      ? {
          OR: [
            { nama_supplier: { contains: search, mode: "insensitive" } },
            { kota_asal: { contains: search, mode: "insensitive" } },
            { daftar_barang_disetor: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const suppliers = await prisma.masterSupplier.findMany({
      where,
      orderBy: { id_supplier: "asc" },
    });

    return res.status(200).json({
      success: true,
      message: "Daftar mitra supplier berhasil diambil.",
      total: suppliers.length,
      data: suppliers.map(formatSupplier),
    });
  } catch (err) {
    next(err);
  }
};

const getSupplierById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const supplier = await prisma.masterSupplier.findUnique({
      where: { id_supplier: id },
      include: {
        batches: {
          orderBy: { tgl_setor_barang: "desc" },
          take: 20,
        },
      },
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: `Supplier dengan ID ${id} tidak ditemukan.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Detail supplier berhasil diambil.",
      data: formatSupplier(supplier),
    });
  } catch (err) {
    next(err);
  }
};

const createSupplier = async (req, res, next) => {
  try {
    const id_supplier = req.body.id_supplier || (await generateNextSupplierId());

    const created = await prisma.masterSupplier.create({
      data: {
        ...req.body,
        id_supplier,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Mitra supplier baru berhasil ditambahkan.",
      data: formatSupplier(created),
    });
  } catch (err) {
    next(err);
  }
};

const updateSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;

    const updated = await prisma.$transaction(async (tx) => {
      const sup = await tx.masterSupplier.update({
        where: { id_supplier: id },
        data: req.body,
      });

      // Sinkronkan nama_supplier pada tabel Konsinyasi_dan_Tagihan jika nama diubah
      await tx.konsinyasiDanTagihan.updateMany({
        where: { id_supplier: id },
        data: { nama_supplier: sup.nama_supplier },
      });

      return sup;
    });

    return res.status(200).json({
      success: true,
      message: "Data mitra supplier berhasil diperbarui.",
      data: formatSupplier(updated),
    });
  } catch (err) {
    next(err);
  }
};

const deleteSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.masterSupplier.delete({
      where: { id_supplier: id },
    });

    return res.status(200).json({
      success: true,
      message: `Supplier ${id} berhasil dihapus.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};