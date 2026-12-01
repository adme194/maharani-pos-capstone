const prisma = require("../config/prisma");
const recalculateSupplier = require("../utils/recalculateSupplier");

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const toDateOnly = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);

const addDays = (dateObj, days) => {
  const copy = new Date(dateObj.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
};

const extractCycleDays = (siklusStr) => {
  const match = String(siklusStr || "").match(/\d+/);
  return match ? parseInt(match[0], 10) : 14;
};

const formatPeriodeRekon = (dateObj) => {
  const bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const m = dateObj.getUTCMonth();
  const y = dateObj.getUTCFullYear();
  const nextM = (m + 1) % 12;
  const nextY = m === 11 ? y + 1 : y;
  return `${bulan[m]}-${bulan[nextM]} ${nextY}`;
};

const enrichBatch = (b) => {
  const sellThrough =
    b.qty_setor_awal > 0 ? Number(((b.qty_terjual_pos / b.qty_setor_awal) * 100).toFixed(1)) : 0;

  let hariMenujuBatas = null;
  if (b.tgl_batas_ambil) {
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const batasUtc = b.tgl_batas_ambil.getTime();
    hariMenujuBatas = Math.ceil((batasUtc - todayUtc) / (1000 * 60 * 60 * 24));
  }

  return {
    ...b,
    tipe_stok: "KONSINYASI",
    sell_through_rate: sellThrough,
    hari_menuju_batas_ambil: hariMenujuBatas,
  };
};

const generateNextBatchNo = async (tx) => {
  const all = await tx.konsinyasiDanTagihan.findMany({
    select: { no_batch: true },
  });
  let maxNum = 120;
  for (const item of all) {
    const match = item.no_batch.match(/KON-2026-(\d+)/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `KON-2026-${String(maxNum + 1).padStart(3, "0")}`;
};

const getAllConsignments = async (req, res, next) => {
  try {
    const { id_supplier, status_tagihan, only_active, search } = req.query;
    const where = {};

    if (id_supplier && id_supplier !== "ALL") where.id_supplier = id_supplier;
    if (status_tagihan && status_tagihan !== "ALL") where.status_tagihan = status_tagihan;
    if (only_active === "true") where.qty_barang_sisa = { gt: 0 };
    if (search) {
      where.OR = [
        { no_batch: { contains: search, mode: "insensitive" } },
        { nama_produk: { contains: search, mode: "insensitive" } },
        { kode_sku: { contains: search, mode: "insensitive" } },
        { nama_supplier: { contains: search, mode: "insensitive" } },
      ];
    }

    const batches = await prisma.konsinyasiDanTagihan.findMany({
      where,
      orderBy: [{ tgl_setor_barang: "desc" }, { no_batch: "desc" }],
    });

    const data = batches.map(enrichBatch);
    return res.status(200).json({
      success: true,
      message: "Daftar batch konsinyasi berhasil diambil.",
      total: data.length,
      data,
    });
  } catch (err) {
    next(err);
  }
};

const getConsignmentById = async (req, res, next) => {
  try {
    const { no_batch } = req.params;
    const batch = await prisma.konsinyasiDanTagihan.findUnique({
      where: { no_batch },
      include: {
        supplier: true,
        transaksi: { orderBy: { timestamp: "desc" } },
      },
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: `Batch konsinyasi ${no_batch} tidak ditemukan.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Detail batch konsinyasi berhasil diambil.",
      data: enrichBatch(batch),
    });
  } catch (err) {
    next(err);
  }
};

const createConsignment = async (req, res, next) => {
  try {
    const {
      id_supplier,
      kode_sku,
      nama_produk,
      kategori,
      tgl_setor_barang,
      tgl_batas_ambil,
      periode_rekon,
      qty_setor_awal,
      harga_setor_supplier,
      harga_jual_pos,
    } = req.body;

    const created = await prisma.$transaction(async (tx) => {
      const supplier = await tx.masterSupplier.findUnique({
        where: { id_supplier },
      });
      if (!supplier) {
        throw createHttpError(404, `Supplier ${id_supplier} tidak ditemukan.`);
      }

      const setorDate = toDateOnly(tgl_setor_barang);
      const batasDate = tgl_batas_ambil
        ? toDateOnly(tgl_batas_ambil)
        : addDays(setorDate, extractCycleDays(supplier.siklus_tagihan));

      if (batasDate < setorDate) {
        throw createHttpError(400, "Tanggal batas ambil tidak boleh lebih awal dari tanggal setor.");
      }

      const no_batch = await generateNextBatchNo(tx);
      const komisi_toko_per_pcs = harga_jual_pos - harga_setor_supplier;

      const batch = await tx.konsinyasiDanTagihan.create({
        data: {
          no_batch,
          periode_rekon: periode_rekon || formatPeriodeRekon(setorDate),
          id_supplier: supplier.id_supplier,
          nama_supplier: supplier.nama_supplier,
          kode_sku,
          nama_produk,
          kategori,
          tgl_setor_barang: setorDate,
          tgl_batas_ambil: batasDate,
          qty_setor_awal,
          qty_terjual_pos: 0,
          qty_retur_rusak: 0,
          qty_barang_sisa: qty_setor_awal,
          tindak_lanjut_sisa: "Roll-over (Lanjut Periode Berikutnya)",
          harga_setor_supplier,
          harga_jual_pos,
          komisi_toko_per_pcs,
          total_tagihan_supplier: 0,
          laba_komisi_toko: 0,
          tgl_kirim_tagihan: batasDate,
          tagihan_terbayar: 0,
          sisa_hutang_tagihan: 0,
          tgl_bayar_tagihan: null,
          metode_pembayaran: "Belum Dibayar",
          status_tagihan: "Belum Dibayar",
        },
      });

      await recalculateSupplier(tx, supplier.id_supplier);
      return batch;
    });

    return res.status(201).json({
      success: true,
      message: `Setoran barang titipan ${created.no_batch} berhasil dicatat.`,
      data: enrichBatch(created),
    });
  } catch (err) {
    next(err);
  }
};

const recordReturOrPickup = async (req, res, next) => {
  try {
    const { no_batch } = req.params;
    const { qty_retur_tambah, tindak_lanjut_sisa } = req.body;

    const updated = await prisma.$transaction(async (tx) => {
      const batch = await tx.konsinyasiDanTagihan.findUnique({
        where: { no_batch },
      });
      if (!batch) {
        throw createHttpError(404, `Batch ${no_batch} tidak ditemukan.`);
      }

      if (qty_retur_tambah > batch.qty_barang_sisa) {
        throw createHttpError(
          400,
          `Jumlah retur (${qty_retur_tambah} pcs) melebihi sisa stok aktif batch (${batch.qty_barang_sisa} pcs).`
        );
      }

      const newQtyRetur = batch.qty_retur_rusak + qty_retur_tambah;
      const newQtySisa = Math.max(0, batch.qty_setor_awal - batch.qty_terjual_pos - newQtyRetur);

      const saved = await tx.konsinyasiDanTagihan.update({
        where: { no_batch },
        data: {
          qty_retur_rusak: newQtyRetur,
          qty_barang_sisa: newQtySisa,
          tindak_lanjut_sisa,
        },
      });

      await recalculateSupplier(tx, batch.id_supplier);
      return saved;
    });

    return res.status(200).json({
      success: true,
      message: `Retur / pengambilan sisa untuk batch ${no_batch} berhasil diperbarui.`,
      data: enrichBatch(updated),
    });
  } catch (err) {
    next(err);
  }
};

const recordSettlementPayment = async (req, res, next) => {
  try {
    const { no_batch } = req.params;
    const { nominal_bayar, metode_pembayaran, tgl_bayar_tagihan } = req.body;

    const updated = await prisma.$transaction(async (tx) => {
      const batch = await tx.konsinyasiDanTagihan.findUnique({
        where: { no_batch },
      });
      if (!batch) {
        throw createHttpError(404, `Batch ${no_batch} tidak ditemukan.`);
      }

      if (batch.total_tagihan_supplier <= 0) {
        throw createHttpError(400, "Belum ada unit terjual pada batch ini sehingga belum ada tagihan untuk dibayar.");
      }

      if (batch.sisa_hutang_tagihan <= 0) {
        throw createHttpError(400, `Tagihan batch ${no_batch} sudah lunas.`);
      }

      if (nominal_bayar > batch.sisa_hutang_tagihan) {
        throw createHttpError(
          400,
          `Nominal bayar (Rp ${nominal_bayar.toLocaleString("id-ID")}) melebihi sisa hutang (Rp ${batch.sisa_hutang_tagihan.toLocaleString("id-ID")}).`
        );
      }

      const newTerbayar = batch.tagihan_terbayar + nominal_bayar;
      const newSisaHutang = Math.max(0, batch.total_tagihan_supplier - newTerbayar);
      const newStatus = newSisaHutang === 0 ? "Lunas" : "Bayar Sebagian (Cicil)";
      const bayarDate = tgl_bayar_tagihan
        ? toDateOnly(tgl_bayar_tagihan)
        : toDateOnly(new Date().toISOString().slice(0, 10));

      const saved = await tx.konsinyasiDanTagihan.update({
        where: { no_batch },
        data: {
          tagihan_terbayar: newTerbayar,
          sisa_hutang_tagihan: newSisaHutang,
          status_tagihan: newStatus,
          metode_pembayaran,
          tgl_bayar_tagihan: bayarDate,
        },
      });

      await recalculateSupplier(tx, batch.id_supplier);
      return saved;
    });

    return res.status(200).json({
      success: true,
      message: `Pembayaran tagihan batch ${no_batch} tercatat (${updated.status_tagihan}).`,
      data: enrichBatch(updated),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllConsignments,
  getConsignmentById,
  createConsignment,
  recordReturOrPickup,
  recordSettlementPayment,
};