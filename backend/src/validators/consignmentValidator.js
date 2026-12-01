const Joi = require("joi");

const createConsignmentSchema = Joi.object({
  id_supplier: Joi.string().trim().uppercase().required().messages({
    "any.required": "ID supplier wajib dipilih.",
  }),
  kode_sku: Joi.string().trim().uppercase().min(3).max(15).required().messages({
    "any.required": "Kode SKU produk wajib diisi.",
  }),
  nama_produk: Joi.string().trim().min(3).max(100).required().messages({
    "any.required": "Nama produk wajib diisi.",
  }),
  kategori: Joi.string().trim().min(2).max(50).required().messages({
    "any.required": "Kategori produk wajib diisi.",
  }),
  tgl_setor_barang: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required()
    .messages({
      "string.pattern.base": "Format tanggal setor harus YYYY-MM-DD (contoh: 2026-12-01).",
      "any.required": "Tanggal setor barang wajib diisi.",
    }),
  tgl_batas_ambil: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .messages({
      "string.pattern.base": "Format tanggal batas ambil harus YYYY-MM-DD.",
    }),
  periode_rekon: Joi.string().trim().max(30).optional(),
  qty_setor_awal: Joi.number().integer().min(1).required().messages({
    "number.min": "Jumlah setor awal harus minimal 1 pcs.",
    "any.required": "Jumlah setor awal wajib diisi.",
  }),
  harga_setor_supplier: Joi.number().integer().min(100).required().messages({
    "number.min": "Harga setor supplier minimal Rp 100.",
    "any.required": "Harga setor supplier wajib diisi.",
  }),
  harga_jual_pos: Joi.number()
    .integer()
    .min(Joi.ref("harga_setor_supplier"))
    .required()
    .messages({
      "number.min": "Harga jual POS tidak boleh lebih rendah dari harga setor supplier.",
      "any.required": "Harga jual POS wajib diisi.",
    }),
});

const returConsignmentSchema = Joi.object({
  qty_retur_tambah: Joi.number().integer().min(0).required().messages({
    "number.min": "Jumlah retur/ambil sisa tidak boleh negatif.",
    "any.required": "Jumlah retur/ambil sisa wajib diisi (isi 0 jika hanya ubah status tindak lanjut).",
  }),
  tindak_lanjut_sisa: Joi.string()
    .valid(
      "Retur / Tarik ke Supplier",
      "Roll-over (Lanjut Periode Berikutnya)",
      "Habis Terjual"
    )
    .required()
    .messages({
      "any.only":
        "Tindak lanjut sisa harus: Retur / Tarik ke Supplier, Roll-over (Lanjut Periode Berikutnya), atau Habis Terjual.",
      "any.required": "Status tindak lanjut sisa wajib dipilih.",
    }),
});

const settlementPaymentSchema = Joi.object({
  nominal_bayar: Joi.number().integer().min(1).required().messages({
    "number.min": "Nominal pembayaran harus lebih dari Rp 0.",
    "any.required": "Nominal pembayaran wajib diisi.",
  }),
  metode_pembayaran: Joi.string()
    .valid("Tunai", "Transfer Bank", "QRIS Bisnis")
    .required()
    .messages({
      "any.only": "Metode pembayaran harus: Tunai, Transfer Bank, atau QRIS Bisnis.",
      "any.required": "Metode pembayaran wajib dipilih.",
    }),
  tgl_bayar_tagihan: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .messages({
      "string.pattern.base": "Format tanggal bayar harus YYYY-MM-DD.",
    }),
});

module.exports = {
  createConsignmentSchema,
  returConsignmentSchema,
  settlementPaymentSchema,
};