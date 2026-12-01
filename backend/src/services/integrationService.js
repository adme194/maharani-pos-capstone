const axios = require("axios");
const prisma = require("../config/prisma");

// Ambil ringkasan kondisi bisnis terkini langsung dari PostgreSQL
const buildLiveBusinessContext = async () => {
  const [batches, regularProducts, suppliers] = await Promise.all([
    prisma.konsinyasiDanTagihan.findMany(),
    prisma.produkReguler.findMany(),
    prisma.masterSupplier.findMany({ orderBy: { sisa_hutang_aktif_rp: "desc" } }),
  ]);

  const activeBatches = batches
    .filter((b) => b.qty_barang_sisa > 0)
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
    .sort((a, b) => a.sell_through_rate - b.sell_through_rate);

  const lowStockRegular = regularProducts
    .filter((p) => p.stok_aktif <= p.stok_minimum)
    .map((p) => ({
      id_produk: p.id_produk,
      nama_produk: p.nama_produk,
      stok_aktif: p.stok_aktif,
      stok_minimum: p.stok_minimum,
    }));

  const suppliersWithDebt = suppliers
    .filter((s) => s.sisa_hutang_aktif_rp > 0)
    .map((s) => ({
      id_supplier: s.id_supplier,
      nama_supplier: s.nama_supplier,
      siklus_tagihan: s.siklus_tagihan,
      sisa_hutang_aktif_rp: s.sisa_hutang_aktif_rp,
    }));

  const totalHutang = suppliersWithDebt.reduce((sum, s) => sum + s.sisa_hutang_aktif_rp, 0);

  return {
    total_batch_aktif: activeBatches.length,
    slow_moving_batches: activeBatches.slice(0, 5),
    low_stock_regular: lowStockRegular,
    suppliers_with_debt: suppliersWithDebt.slice(0, 5),
    total_hutang_supplier_rp: totalHutang,
  };
};

// Hitung prediksi kuota titipan cadangan dari data historis 120+ batch di PostgreSQL
const computeFallbackPredictions = async () => {
  const batches = await prisma.konsinyasiDanTagihan.findMany();
  const skuMap = new Map();

  for (const b of batches) {
    if (!skuMap.has(b.kode_sku)) {
      skuMap.set(b.kode_sku, {
        kode_sku: b.kode_sku,
        nama_produk: b.nama_produk,
        kategori: b.kategori,
        id_supplier: b.id_supplier,
        nama_supplier: b.nama_supplier,
        total_batch: 0,
        total_setor: 0,
        total_terjual: 0,
        total_retur: 0,
        total_sisa: 0,
      });
    }
    const entry = skuMap.get(b.kode_sku);
    entry.total_batch += 1;
    entry.total_setor += b.qty_setor_awal;
    entry.total_terjual += b.qty_terjual_pos;
    entry.total_retur += b.qty_retur_rusak;
    entry.total_sisa += b.qty_barang_sisa;
  }

  return Array.from(skuMap.values())
    .map((item) => {
      const sellThrough =
        item.total_setor > 0 ? Number(((item.total_terjual / item.total_setor) * 100).toFixed(1)) : 0;
      const returnRate =
        item.total_setor > 0 ? Number(((item.total_retur / item.total_setor) * 100).toFixed(1)) : 0;
      const avgSetor = Math.round(item.total_setor / item.total_batch);
      const avgTerjual = Math.round(item.total_terjual / item.total_batch);

      let rekomendasiKuota;
      let statusRekomendasi;
      if (sellThrough >= 70) {
        rekomendasiKuota = Math.max(avgSetor + 2, Math.ceil(avgTerjual * 1.2));
        statusRekomendasi = "NAIKKAN_KUOTA";
      } else if (sellThrough >= 50) {
        rekomendasiKuota = Math.max(5, Math.ceil(avgTerjual * 1.05));
        statusRekomendasi = "PERTAHANKAN";
      } else {
        rekomendasiKuota = Math.max(4, Math.ceil(avgTerjual * 0.85));
        statusRekomendasi = "KURANGI_KUOTA";
      }

      return {
        kode_sku: item.kode_sku,
        nama_produk: item.nama_produk,
        kategori: item.kategori,
        id_supplier: item.id_supplier,
        nama_supplier: item.nama_supplier,
        total_batch: item.total_batch,
        rata_rata_setor: avgSetor,
        rata_rata_terjual: avgTerjual,
        sell_through_rate: sellThrough,
        return_rate: returnRate,
        rekomendasi_kuota: rekomendasiKuota,
        selisih_kuota: rekomendasiKuota - avgSetor,
        status_rekomendasi: statusRekomendasi,
      };
    })
    .sort((a, b) => b.sell_through_rate - a.sell_through_rate);
};

// Panggil layanan prediksi Data Science (dengan fallback statistik real-time)
const getPredictionsFromDsOrFallback = async () => {
  const dsUrl = (process.env.DS_API_URL || "").trim();

  if (dsUrl) {
    try {
      const response = await axios.get(dsUrl, { timeout: 5000 });
      const payload = response.data?.data || response.data?.predictions || response.data;
      if (Array.isArray(payload) && payload.length > 0) {
        return {
          sumber: "DS_MODEL_API",
          warning: null,
          predictions: payload,
        };
      }
    } catch (err) {
      const fallback = await computeFallbackPredictions();
      return {
        sumber: "FALLBACK_STATISTIK_DB",
        warning: `Layanan prediksi Data Science tidak dapat dihubungi (${err.code || err.message}). Menampilkan rekomendasi statistik cadangan dari database.`,
        predictions: fallback,
      };
    }
  }

  const fallback = await computeFallbackPredictions();
  return {
    sumber: "FALLBACK_STATISTIK_DB",
    warning: null,
    predictions: fallback,
  };
};

// Generator jawaban AI cadangan berbasis data nyata dari PostgreSQL
const buildFallbackAiAnswer = (pertanyaan, fitur, ctx) => {
  const q = pertanyaan.toLowerCase();

  if (
    fitur === "SETTLEMENT_SUMMARY" ||
    q.includes("hutang") ||
    q.includes("tagihan") ||
    q.includes("bayar") ||
    q.includes("settlement")
  ) {
    if (ctx.suppliers_with_debt.length === 0) {
      return "Seluruh tagihan konsinyasi mitra supplier saat ini berstatus Lunas (sisa hutang Rp 0).";
    }
    const list = ctx.suppliers_with_debt
      .slice(0, 3)
      .map(
        (s, idx) =>
          `${idx + 1}. ${s.nama_supplier} (${s.siklus_tagihan}) — sisa hutang Rp ${s.sisa_hutang_aktif_rp.toLocaleString("id-ID")}`
      )
      .join("\n");
    return `Total sisa hutang konsinyasi aktif saat ini adalah Rp ${ctx.total_hutang_supplier_rp.toLocaleString("id-ID")}. Prioritas rekonsiliasi & pembayaran:\n${list}\nSaran: Dahulukan mitra dengan siklus tagihan 7 hari (mingguan) sebelum jatuh tempo.`;
  }

  if (q.includes("reguler") || q.includes("stok toko") || q.includes("menipis") || q.includes("restock")) {
    if (ctx.low_stock_regular.length === 0) {
      return "Seluruh produk reguler (stok milik toko) saat ini berada di atas batas stok minimum. Belum ada kebutuhan restock mendesak.";
    }
    const list = ctx.low_stock_regular
      .map((p) => `- ${p.nama_produk}: tersisa ${p.stok_aktif} pcs (minimum ${p.stok_minimum} pcs)`)
      .join("\n");
    return `Terdapat ${ctx.low_stock_regular.length} produk reguler milik toko yang stoknya menipis:\n${list}\nSaran: Segera lakukan pembelian ulang/restock agar tidak kehabisan saat jam ramai.`;
  }

  if (
    fitur === "EXPIRY_ALERT" ||
    q.includes("lambat") ||
    q.includes("retur") ||
    q.includes("sisa") ||
    q.includes("kedaluwarsa") ||
    q.includes("ambil")
  ) {
    if (ctx.slow_moving_batches.length === 0) {
      return "Tidak ada batch konsinyasi aktif yang berisiko menumpuk saat ini.";
    }
    const list = ctx.slow_moving_batches
      .slice(0, 3)
      .map(
        (b, idx) =>
          `${idx + 1}. ${b.no_batch} (${b.nama_produk} - ${b.nama_supplier}): sisa ${b.qty_barang_sisa}/${b.qty_setor_awal} pcs, sell-through ${b.sell_through_rate}%`
      )
      .join("\n");
    return `Ditemukan ${ctx.total_batch_aktif} batch konsinyasi aktif. Daftar 3 batch paling lambat laku yang perlu perhatian:\n${list}\nSaran: Terapkan diskon/bundling 5–10% di meja kasir atau jadwalkan penarikan retur bersama mitra pemasok.`;
  }

  // Ringkasan umum untuk pertanyaan bebas seputar operasional toko
  const topSlow = ctx.slow_moving_batches[0];
  const topDebt = ctx.suppliers_with_debt[0];
  return [
    `Ringkasan kondisi operasional Maharani POS saat ini:`,
    `• Batch konsinyasi aktif: ${ctx.total_batch_aktif} batch.`,
    topSlow
      ? `• Perhatian stok lambat laku: ${topSlow.no_batch} (${topSlow.nama_produk}) tersisa ${topSlow.qty_barang_sisa}/${topSlow.qty_setor_awal} pcs (sell-through ${topSlow.sell_through_rate}%).`
      : `• Tidak ada batch konsinyasi menumpuk.`,
    topDebt
      ? `• Prioritas tagihan pemasok: ${topDebt.nama_supplier} sebesar Rp ${topDebt.sisa_hutang_aktif_rp.toLocaleString("id-ID")} (total semua mitra Rp ${ctx.total_hutang_supplier_rp.toLocaleString("id-ID")}).`
      : `• Semua tagihan mitra sudah lunas.`,
    ctx.low_stock_regular.length > 0
      ? `• Stok reguler milik toko menipis: ${ctx.low_stock_regular.map((p) => p.nama_produk).join(", ")}.`
      : `• Seluruh stok produk reguler milik toko dalam kondisi aman.`,
  ].join("\n");
};

// Panggil layanan Gen AI (FastAPI/Flask) via Backend + Fallback + simpan konteks
const requestGenAiWithFallback = async ({ pertanyaan, fitur }) => {
  const context = await buildLiveBusinessContext();
  const aiUrl = (process.env.AI_API_URL || "").trim();

  if (aiUrl) {
    try {
      const response = await axios.post(
        aiUrl,
        { query: pertanyaan, fitur, context },
        { timeout: 10000 }
      );
      const answerText =
        response.data?.hasil_ai ||
        response.data?.answer ||
        response.data?.response ||
        response.data?.data?.hasil_ai;

      if (answerText && typeof answerText === "string") {
        return {
          hasil_ai: answerText,
          sumber: "GEN_AI_API",
          status: "SUCCESS",
          warning: null,
          context,
        };
      }
    } catch (err) {
      const fallbackText = buildFallbackAiAnswer(pertanyaan, fitur, context);
      return {
        hasil_ai: fallbackText,
        sumber: "FALLBACK_RULE_BASED",
        status: "FALLBACK",
        warning: `Layanan Gen AI eksternal gagal merespons (${err.code || err.message}). Sistem otomatis menampilkan analisis cadangan berbasis data real-time.`,
        context,
      };
    }
  }

  const fallbackText = buildFallbackAiAnswer(pertanyaan, fitur, context);
  return {
    hasil_ai: fallbackText,
    sumber: "FALLBACK_RULE_BASED",
    status: "SUCCESS",
    warning: null,
    context,
  };
};

module.exports = {
  buildLiveBusinessContext,
  getPredictionsFromDsOrFallback,
  requestGenAiWithFallback,
};