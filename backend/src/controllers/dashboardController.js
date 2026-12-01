const prisma = require("../config/prisma");
const { getPredictionsFromDsOrFallback } = require("../services/integrationService");

const getDashboardSummary = async (req, res, next) => {
  try {
    const [
      konsinyasiAgg,
      regulerList,
      supplierCount,
      trxByTipe,
      trxByPayment,
      activeBatches,
      topDebtSuppliers,
    ] = await Promise.all([
      prisma.konsinyasiDanTagihan.aggregate({
        _count: { _all: true },
        _sum: {
          qty_barang_sisa: true,
          qty_terjual_pos: true,
          qty_retur_rusak: true,
          total_tagihan_supplier: true,
          laba_komisi_toko: true,
          tagihan_terbayar: true,
          sisa_hutang_tagihan: true,
        },
      }),
      prisma.produkReguler.findMany({ orderBy: { stok_aktif: "asc" } }),
      prisma.masterSupplier.count(),
      prisma.dataTransaksi.groupBy({
        by: ["tipe_stok"],
        _count: { _all: true },
        _sum: { total_amount: true, quantity: true },
      }),
      prisma.dataTransaksi.groupBy({
        by: ["payment_method"],
        _count: { _all: true },
        _sum: { total_amount: true },
      }),
      prisma.konsinyasiDanTagihan.findMany({
        where: { qty_barang_sisa: { gt: 0 } },
        orderBy: [{ tgl_batas_ambil: "asc" }, { qty_barang_sisa: "desc" }],
      }),
      prisma.masterSupplier.findMany({
        where: { sisa_hutang_aktif_rp: { gt: 0 } },
        orderBy: { sisa_hutang_aktif_rp: "desc" },
        take: 5,
        select: {
          id_supplier: true,
          nama_supplier: true,
          siklus_tagihan: true,
          sisa_hutang_aktif_rp: true,
        },
      }),
    ]);

    const regulerTrx = trxByTipe.find((t) => t.tipe_stok === "REGULER") || {
      _count: { _all: 0 },
      _sum: { total_amount: 0, quantity: 0 },
    };
    const konsinyasiTrx = trxByTipe.find((t) => t.tipe_stok === "KONSINYASI") || {
      _count: { _all: 0 },
      _sum: { total_amount: 0, quantity: 0 },
    };

    const totalStokReguler = regulerList.reduce((sum, p) => sum + p.stok_aktif, 0);
    const lowStockReguler = regulerList
      .filter((p) => p.stok_aktif <= p.stok_minimum)
      .map((p) => ({
        id_produk: p.id_produk,
        kode_sku: p.kode_sku,
        nama_produk: p.nama_produk,
        stok_aktif: p.stok_aktif,
        stok_minimum: p.stok_minimum,
      }));

    const slowMovingBatches = activeBatches
      .map((b) => ({
        no_batch: b.no_batch,
        kode_sku: b.kode_sku,
        nama_produk: b.nama_produk,
        nama_supplier: b.nama_supplier,
        qty_setor_awal: b.qty_setor_awal,
        qty_terjual_pos: b.qty_terjual_pos,
        qty_barang_sisa: b.qty_barang_sisa,
        tgl_batas_ambil: b.tgl_batas_ambil,
        sell_through_rate:
          b.qty_setor_awal > 0
            ? Number(((b.qty_terjual_pos / b.qty_setor_awal) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => a.sell_through_rate - b.sell_through_rate)
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      message: "Ringkasan dashboard berhasil diambil.",
      data: {
        kpi_konsinyasi: {
          total_mitra_supplier: supplierCount,
          total_batch: konsinyasiAgg._count._all || 0,
          total_stok_fisik_pcs: konsinyasiAgg._sum.qty_barang_sisa || 0,
          total_terjual_pcs: konsinyasiAgg._sum.qty_terjual_pos || 0,
          total_retur_pcs: konsinyasiAgg._sum.qty_retur_rusak || 0,
          total_tagihan_supplier_rp: konsinyasiAgg._sum.total_tagihan_supplier || 0,
          total_terbayar_rp: konsinyasiAgg._sum.tagihan_terbayar || 0,
          total_sisa_hutang_rp: konsinyasiAgg._sum.sisa_hutang_tagihan || 0,
          total_laba_komisi_rp: konsinyasiAgg._sum.laba_komisi_toko || 0,
        },
        kpi_reguler: {
          total_jenis_produk: regulerList.length,
          total_stok_fisik_pcs: totalStokReguler,
          jumlah_produk_menipis: lowStockReguler.length,
          total_omzet_rp: regulerTrx._sum.total_amount || 0,
          total_terjual_pcs: regulerTrx._sum.quantity || 0,
        },
        perbandingan_penjualan: {
          reguler: {
            jumlah_transaksi: regulerTrx._count._all || 0,
            total_unit: regulerTrx._sum.quantity || 0,
            total_omzet_rp: regulerTrx._sum.total_amount || 0,
          },
          konsinyasi: {
            jumlah_transaksi: konsinyasiTrx._count._all || 0,
            total_unit: konsinyasiTrx._sum.quantity || 0,
            total_omzet_rp: konsinyasiTrx._sum.total_amount || 0,
          },
        },
        metode_pembayaran: trxByPayment.map((m) => ({
          payment_method: m.payment_method,
          jumlah_transaksi: m._count._all,
          total_amount: m._sum.total_amount || 0,
        })),
        peringatan: {
          produk_reguler_menipis: lowStockReguler,
          batch_konsinyasi_lambat: slowMovingBatches,
          prioritas_hutang_supplier: topDebtSuppliers,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

const getDashboardPredictions = async (req, res, next) => {
  try {
    const result = await getPredictionsFromDsOrFallback();

    return res.status(200).json({
      success: true,
      message: "Data analisis & prediksi kuota titipan berhasil diambil.",
      sumber: result.sumber,
      warning: result.warning,
      total: result.predictions.length,
      data: result.predictions,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardSummary,
  getDashboardPredictions,
};