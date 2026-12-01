const prisma = require("../config/prisma");
const recalculateSupplier = require("../utils/recalculateSupplier");

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const formatTransaction = (t) => ({
  ...t,
  discount_applied: Number(t.discount_applied),
});

// Katalog siap jual untuk Kasir POS (memisahkan REGULER vs KONSINYASI aktif)
const getPosCatalog = async (req, res, next) => {
  try {
    const [regularProducts, rawActiveBatches] = await Promise.all([
      prisma.produkReguler.findMany({
        where: { stok_aktif: { gt: 0 } },
        orderBy: { nama_produk: "asc" },
      }),
      prisma.konsinyasiDanTagihan.findMany({
        where: {
          qty_barang_sisa: { gt: 0 },
          NOT: { tindak_lanjut_sisa: "Retur / Tarik ke Supplier" },
        },
      }),
    ]);

    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    // Prioritaskan batch yang belum melewati batas ambil (FEFO), lalu roll-over terbaru
    const activeBatches = rawActiveBatches.sort((a, b) => {
      const aTime = a.tgl_batas_ambil ? a.tgl_batas_ambil.getTime() : Infinity;
      const bTime = b.tgl_batas_ambil ? b.tgl_batas_ambil.getTime() : Infinity;
      const aFresh = aTime >= todayUtc;
      const bFresh = bTime >= todayUtc;

      if (aFresh && !bFresh) return -1;
      if (!aFresh && bFresh) return 1;
      if (aFresh && bFresh) return aTime - bTime; // FEFO: batas ambil terdekat dulu
      return b.tgl_setor_barang.getTime() - a.tgl_setor_barang.getTime(); // Roll-over terbaru dulu
    });

    return res.status(200).json({
      success: true,
      message: "Katalog siap jual POS (Reguler & Konsinyasi aktif) berhasil diambil.",
      data: {
        reguler: regularProducts.map((p) => ({
          tipe_stok: "REGULER",
          id_produk_reguler: p.id_produk,
          no_batch: null,
          kode_sku: p.kode_sku,
          nama_produk: p.nama_produk,
          kategori: p.kategori,
          harga_jual: p.harga_jual,
          stok_tersedia: p.stok_aktif,
          info_tambahan: "Stok Milik Toko",
        })),
        konsinyasi: activeBatches.map((b) => ({
          tipe_stok: "KONSINYASI",
          id_produk_reguler: null,
          no_batch: b.no_batch,
          kode_sku: b.kode_sku,
          nama_produk: b.nama_produk,
          kategori: b.kategori,
          harga_jual: b.harga_jual_pos,
          stok_tersedia: b.qty_barang_sisa,
          tgl_setor_barang: b.tgl_setor_barang,
          tgl_batas_ambil: b.tgl_batas_ambil,
          info_tambahan: `${b.no_batch} • ${b.nama_supplier}`,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

const getAllTransactions = async (req, res, next) => {
  try {
    const { tipe_stok, no_batch, kode_struk, limit = 50 } = req.query;
    const where = {};

    if (tipe_stok && tipe_stok !== "ALL") where.tipe_stok = tipe_stok;
    if (no_batch) where.no_batch = no_batch;
    if (kode_struk) where.kode_struk = kode_struk;

    const take = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 250);

    const transactions = await prisma.dataTransaksi.findMany({
      where,
      orderBy: { timestamp: "desc" },
      take,
    });

    return res.status(200).json({
      success: true,
      message: "Riwayat transaksi POS berhasil diambil.",
      total: transactions.length,
      data: transactions.map(formatTransaction),
    });
  } catch (err) {
    next(err);
  }
};

const createPosTransaction = async (req, res, next) => {
  try {
    const { payment_method, location, customer_id, age, gender, items } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
      const rand = Math.floor(1000 + Math.random() * 9000);
      const kode_struk = `STR-${stamp}-${rand}`;
      const baseId = Date.now().toString().slice(-6);

      const createdItems = [];
      const affectedSuppliers = new Set();
      let grandTotal = 0;

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        const transaction_id = `TRX-POS-${baseId}-${i + 1}`;

        if (item.tipe_stok === "REGULER") {
          const prod = await tx.produkReguler.findUnique({
            where: { id_produk: item.id_produk_reguler },
          });
          if (!prod) {
            throw createHttpError(404, `Produk reguler ${item.id_produk_reguler} tidak ditemukan.`);
          }
          if (item.quantity > prod.stok_aktif) {
            throw createHttpError(
              400,
              `Stok produk reguler "${prod.nama_produk}" tidak mencukupi. Diminta ${item.quantity}, tersisa ${prod.stok_aktif} pcs.`
            );
          }

          await tx.produkReguler.update({
            where: { id_produk: prod.id_produk },
            data: { stok_aktif: { decrement: item.quantity } },
          });

          const total_amount = Math.round(item.quantity * prod.harga_jual * (1 - item.discount_applied));
          grandTotal += total_amount;

          const trx = await tx.dataTransaksi.create({
            data: {
              transaction_id,
              kode_struk,
              tipe_stok: "REGULER",
              no_batch: null,
              id_produk_reguler: prod.id_produk,
              timestamp: now,
              customer_id,
              age,
              gender,
              location,
              kode_sku: prod.kode_sku,
              product_name: prod.nama_produk,
              category: prod.kategori,
              quantity: item.quantity,
              unit_price: prod.harga_jual,
              discount_applied: item.discount_applied,
              payment_method,
              total_amount,
            },
          });

          createdItems.push(formatTransaction(trx));
        } else {
          // KONSINYASI
          const batch = await tx.konsinyasiDanTagihan.findUnique({
            where: { no_batch: item.no_batch },
          });
          if (!batch) {
            throw createHttpError(404, `Batch konsinyasi ${item.no_batch} tidak ditemukan.`);
          }
          if (item.quantity > batch.qty_barang_sisa) {
            throw createHttpError(
              400,
              `Stok batch titipan ${batch.no_batch} ("${batch.nama_produk}") tidak mencukupi. Diminta ${item.quantity}, tersisa ${batch.qty_barang_sisa} pcs.`
            );
          }

          const newTerjual = batch.qty_terjual_pos + item.quantity;
          const newSisa = Math.max(0, batch.qty_setor_awal - newTerjual - batch.qty_retur_rusak);
          const newTotalTagihan = newTerjual * batch.harga_setor_supplier;
          const newLabaKomisi = newTerjual * batch.komisi_toko_per_pcs;
          const newSisaHutang = Math.max(0, newTotalTagihan - batch.tagihan_terbayar);

          let newStatusTagihan = "Belum Dibayar";
          if (newSisaHutang === 0 && newTotalTagihan > 0) {
            newStatusTagihan = "Lunas";
          } else if (batch.tagihan_terbayar > 0 && newSisaHutang > 0) {
            newStatusTagihan = "Bayar Sebagian (Cicil)";
          }

          const newTindakLanjut =
            newSisa === 0 && batch.qty_retur_rusak === 0
              ? "Habis Terjual"
              : batch.tindak_lanjut_sisa;

          await tx.konsinyasiDanTagihan.update({
            where: { no_batch: batch.no_batch },
            data: {
              qty_terjual_pos: newTerjual,
              qty_barang_sisa: newSisa,
              total_tagihan_supplier: newTotalTagihan,
              laba_komisi_toko: newLabaKomisi,
              sisa_hutang_tagihan: newSisaHutang,
              status_tagihan: newStatusTagihan,
              tindak_lanjut_sisa: newTindakLanjut,
            },
          });

          affectedSuppliers.add(batch.id_supplier);

          const total_amount = Math.round(item.quantity * batch.harga_jual_pos * (1 - item.discount_applied));
          grandTotal += total_amount;

          const trx = await tx.dataTransaksi.create({
            data: {
              transaction_id,
              kode_struk,
              tipe_stok: "KONSINYASI",
              no_batch: batch.no_batch,
              id_produk_reguler: null,
              timestamp: now,
              customer_id,
              age,
              gender,
              location,
              kode_sku: batch.kode_sku,
              product_name: batch.nama_produk,
              category: batch.kategori,
              quantity: item.quantity,
              unit_price: batch.harga_jual_pos,
              discount_applied: item.discount_applied,
              payment_method,
              total_amount,
            },
          });

          createdItems.push(formatTransaction(trx));
        }
      }

      // Sinkronkan agregat seluruh supplier yang batch-nya terjual
      for (const supId of affectedSuppliers) {
        await recalculateSupplier(tx, supId);
      }

      return {
        kode_struk,
        timestamp: now.toISOString(),
        payment_method,
        total_items: createdItems.length,
        grand_total: grandTotal,
        items: createdItems,
      };
    });

    return res.status(201).json({
      success: true,
      message: `Transaksi ${result.kode_struk} berhasil disimpan dan seluruh stok telah dipotong otomatis.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPosCatalog,
  getAllTransactions,
  createPosTransaction,
};