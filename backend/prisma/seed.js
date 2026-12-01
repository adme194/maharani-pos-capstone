const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

// Parser ringan khusus untuk blok INSERT INTO pada SQL_Dataset.sql
function parseSqlValues(sqlText, tableName) {
  const blockRegex = new RegExp(`INSERT INTO ${tableName}[\\s\\S]*?VALUES\\s*([\\s\\S]*?);`);
  const blockMatch = sqlText.match(blockRegex);
  if (!blockMatch) {
    throw new Error(`Blok INSERT untuk tabel ${tableName} tidak ditemukan di SQL_Dataset.sql`);
  }

  const rowMatches = blockMatch[1].match(/\((?:[^()'"]|'[^']*')*\)/g) || [];
  return rowMatches.map((rowStr) => {
    const inner = rowStr.slice(1, -1);
    const rawFields = inner.match(/'[^']*'|[^,\s][^,]*/g) || [];
    return rawFields.map((raw) => {
      const f = raw.trim();
      if (f === "NULL") return null;
      if (f.startsWith("'") && f.endsWith("'")) return f.slice(1, -1);
      if (f.includes(".")) return parseFloat(f);
      return parseInt(f, 10);
    });
  });
}

function toDateOnly(str) {
  if (!str) return null;
  return new Date(`${str}T00:00:00.000Z`);
}

function toDateTime(str) {
  return new Date(`${str.replace(" ", "T")}Z`);
}

function tambahHari(dateStr, hari) {
  const d = toDateOnly(dateStr);
  d.setUTCDate(d.getUTCDate() + hari);
  return d;
}

function ekstrakHariSiklus(siklusStr) {
  const match = String(siklusStr).match(/\d+/);
  return match ? parseInt(match[0], 10) : 14;
}

async function main() {
  console.log("Mulai proses seeding database Maharani POS...");

  // 1. Seed Users (Owner & Kasir)
  const ownerHash = await bcrypt.hash("owner123", 10);
  const kasirHash = await bcrypt.hash("kasir123", 10);

  await prisma.user.upsert({
    where: { email: "owner@maharani.com" },
    update: {},
    create: {
      nama: "Pemilik Oleh-Oleh Maharani",
      email: "owner@maharani.com",
      password_hash: ownerHash,
      role: "OWNER",
    },
  });

  await prisma.user.upsert({
    where: { email: "kasir@maharani.com" },
    update: {},
    create: {
      nama: "Kasir Utama Maharani",
      email: "kasir@maharani.com",
      password_hash: kasirHash,
      role: "KASIR",
    },
  });
  console.log("✓ Akun login siap (owner@maharani.com / owner123 & kasir@maharani.com / kasir123)");

  // 2. Baca SQL_Dataset.sql
  const sqlPath = path.join(__dirname, "SQL_Dataset.sql");
  if (!fs.existsSync(sqlPath)) {
    throw new Error("File backend/prisma/SQL_Dataset.sql tidak ditemukan! Salin dulu file tersebut ke folder prisma.");
  }
  const sqlText = fs.readFileSync(sqlPath, "utf8");

  // 3. Seed Master_Supplier (8 baris)
  const rawSuppliers = parseSqlValues(sqlText, "Master_Supplier");
  const siklusMap = {};
  const supplierData = rawSuppliers.map((r) => {
    siklusMap[r[0]] = ekstrakHariSiklus(r[8]);
    return {
      id_supplier: r[0],
      nama_supplier: r[1],
      nama_pic: r[2],
      no_whatsapp: r[3],
      kota_asal: r[4],
      spesialisasi_produk: r[5],
      daftar_barang_disetor: r[6],
      persen_komisi_toko: r[7],
      siklus_tagihan: r[8],
      rekening_pembayaran: r[9],
      total_batch_setor: r[10],
      total_qty_setor_pcs: r[11],
      total_qty_terjual_pcs: r[12],
      total_qty_sisa_pcs: r[13],
      total_tagihan_supplier_rp: r[14],
      total_tagihan_terbayar_rp: r[15],
      sisa_hutang_aktif_rp: r[16],
    };
  });

  await prisma.masterSupplier.createMany({
    data: supplierData,
    skipDuplicates: true,
  });
  console.log(`✓ Master_Supplier diproses (${supplierData.length} mitra)`);

  // 4. Seed Konsinyasi_dan_Tagihan (120 baris)
  const rawBatches = parseSqlValues(sqlText, "Konsinyasi_dan_Tagihan");
  const batchData = rawBatches.map((r) => {
    const hariSiklus = siklusMap[r[2]] || 14;
    return {
      no_batch: r[0],
      periode_rekon: r[1],
      id_supplier: r[2],
      nama_supplier: r[3],
      kode_sku: r[4],
      nama_produk: r[5],
      kategori: r[6],
      tgl_setor_barang: toDateOnly(r[7]),
      tgl_batas_ambil: tambahHari(r[7], hariSiklus),
      qty_setor_awal: r[8],
      qty_terjual_pos: r[9],
      qty_retur_rusak: r[10],
      qty_barang_sisa: r[11],
      tindak_lanjut_sisa: r[12],
      harga_setor_supplier: r[13],
      harga_jual_pos: r[14],
      komisi_toko_per_pcs: r[15],
      total_tagihan_supplier: r[16],
      laba_komisi_toko: r[17],
      tgl_kirim_tagihan: toDateOnly(r[18]),
      tagihan_terbayar: r[19],
      sisa_hutang_tagihan: r[20],
      tgl_bayar_tagihan: toDateOnly(r[21]),
      metode_pembayaran: r[22],
      status_tagihan: r[23],
    };
  });

  await prisma.konsinyasiDanTagihan.createMany({
    data: batchData,
    skipDuplicates: true,
  });
  console.log(`✓ Konsinyasi_dan_Tagihan diproses (${batchData.length} batch)`);

  // 5. Seed Produk_Reguler (5 Produk Milik Toko Sendiri)
  const regularProducts = [
    {
      id_produk: "REG-001",
      kode_sku: "SKU-201",
      nama_produk: "Pia Kacang Hijau Maharani (Stok Toko)",
      kategori: "Kue Tradisional",
      harga_beli: 18000,
      harga_jual: 28000,
      stok_aktif: 45,
      stok_minimum: 10,
    },
    {
      id_produk: "REG-002",
      kode_sku: "SKU-202",
      nama_produk: "Madu Mongso Kemasan Toples (Stok Toko)",
      kategori: "Kue Tradisional",
      harga_beli: 25000,
      harga_jual: 38000,
      stok_aktif: 30,
      stok_minimum: 8,
    },
    {
      id_produk: "REG-003",
      kode_sku: "SKU-203",
      nama_produk: "Kerupuk Puli Asli Ponorogo (Stok Toko)",
      kategori: "Makanan Ringan",
      harga_beli: 10000,
      harga_jual: 16000,
      stok_aktif: 60,
      stok_minimum: 15,
    },
    {
      id_produk: "REG-004",
      kode_sku: "SKU-204",
      nama_produk: "Teh Melati Oleh-Oleh Box (Stok Toko)",
      kategori: "Minuman",
      harga_beli: 14000,
      harga_jual: 22000,
      stok_aktif: 24,
      stok_minimum: 5,
    },
    {
      id_produk: "REG-005",
      kode_sku: "SKU-205",
      nama_produk: "Kopi Sachet Khas Reog (Stok Toko)",
      kategori: "Minuman",
      harga_beli: 20000,
      harga_jual: 32000,
      stok_aktif: 4,
      stok_minimum: 10,
    },
  ];

  await prisma.produkReguler.createMany({
    data: regularProducts,
    skipDuplicates: true,
  });
  console.log(`✓ Produk_Reguler diproses (${regularProducts.length} produk milik sendiri)`);

  // 6. Seed Data_Transaksi (200 baris dari SQL_Dataset.sql)
  const rawTrx = parseSqlValues(sqlText, "Data_Transaksi");
  const trxData = rawTrx.map((r) => ({
    transaction_id: r[0],
    kode_struk: r[0],
    tipe_stok: "KONSINYASI",
    no_batch: r[1],
    id_produk_reguler: null,
    timestamp: toDateTime(r[2]),
    customer_id: r[3],
    age: r[4],
    gender: r[5],
    location: r[6],
    kode_sku: r[7],
    product_name: r[8],
    category: r[9],
    quantity: r[10],
    unit_price: r[11],
    discount_applied: r[12],
    payment_method: r[13],
    total_amount: r[14],
  }));

  await prisma.dataTransaksi.createMany({
    data: trxData,
    skipDuplicates: true,
  });
  console.log(`✓ Data_Transaksi diproses (${trxData.length} transaksi historis)`);

  // 7. Seed Contoh Riwayat_AI
  const existingAi = await prisma.riwayatAI.count();
  if (existingAi === 0) {
    await prisma.riwayatAI.createMany({
      data: [
        {
          fitur: "EXPIRY_ALERT",
          prompt_input: "Analisis batch konsinyasi lambat laku periode berjalan",
          hasil_ai: "Batch KON-2026-112 (Kripik Tempe - SUP-C) baru terjual 1 dari 14 pcs (sell-through 7,1%). Disarankan bundling promo di meja kasir atau konfirmasi tarik retur ke Bpk. Budi Santoso.",
          sumber: "FALLBACK_RULE_BASED",
          status: "SUCCESS",
        },
        {
          fitur: "SETTLEMENT_SUMMARY",
          prompt_input: "Ringkasan prioritas pelunasan tagihan mitra siklus mingguan",
          hasil_ai: "Prioritas pelunasan: SUP-D (Bakery Lembang Asri, siklus 7 hari) memiliki batch KON-2026-118 dengan sisa hutang Rp 611.000 yang belum dibayar.",
          sumber: "FALLBACK_RULE_BASED",
          status: "SUCCESS",
        },
      ],
    });
    console.log("✓ Riwayat_AI contoh berhasil ditambahkan");
  }

  console.log("Seeding selesai 100%!");
}

main()
  .catch((err) => {
    console.error("Gagal seeding:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });