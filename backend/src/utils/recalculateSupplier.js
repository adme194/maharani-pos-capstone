/**
 * Menghitung ulang seluruh kolom agregat pada tabel Master_Supplier
 * berdasarkan data terkini di tabel Konsinyasi_dan_Tagihan.
 * Parameter `db` bisa berupa instance prisma utama atau client transaksi (`tx`).
 */
const recalculateSupplier = async (db, id_supplier) => {
  const agg = await db.konsinyasiDanTagihan.aggregate({
    where: { id_supplier },
    _count: { _all: true },
    _sum: {
      qty_setor_awal: true,
      qty_terjual_pos: true,
      qty_barang_sisa: true,
      total_tagihan_supplier: true,
      tagihan_terbayar: true,
      sisa_hutang_tagihan: true,
    },
  });

  return db.masterSupplier.update({
    where: { id_supplier },
    data: {
      total_batch_setor: agg._count._all || 0,
      total_qty_setor_pcs: agg._sum.qty_setor_awal || 0,
      total_qty_terjual_pcs: agg._sum.qty_terjual_pos || 0,
      total_qty_sisa_pcs: agg._sum.qty_barang_sisa || 0,
      total_tagihan_supplier_rp: agg._sum.total_tagihan_supplier || 0,
      total_tagihan_terbayar_rp: agg._sum.tagihan_terbayar || 0,
      sisa_hutang_aktif_rp: agg._sum.sisa_hutang_tagihan || 0,
    },
  });
};

module.exports = recalculateSupplier;