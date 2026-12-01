const Joi = require("joi");

const createRegularProductSchema = Joi.object({
  id_produk: Joi.string().trim().uppercase().max(15).optional(),
  kode_sku: Joi.string().trim().uppercase().min(3).max(15).required().messages({
    "any.required": "Kode SKU wajib diisi (contoh: SKU-206).",
  }),
  nama_produk: Joi.string().trim().min(3).max(100).required().messages({
    "string.min": "Nama produk minimal 3 karakter.",
    "any.required": "Nama produk wajib diisi.",
  }),
  kategori: Joi.string().trim().min(2).max(50).required().messages({
    "any.required": "Kategori produk wajib diisi.",
  }),
  harga_beli: Joi.number().integer().min(100).required().messages({
    "number.min": "Harga beli minimal Rp 100.",
    "any.required": "Harga beli/modal wajib diisi.",
  }),
  harga_jual: Joi.number().integer().min(Joi.ref("harga_beli")).required().messages({
    "number.min": "Harga jual tidak boleh lebih rendah dari harga beli.",
    "any.required": "Harga jual wajib diisi.",
  }),
  stok_aktif: Joi.number().integer().min(0).default(0).messages({
    "number.min": "Stok awal tidak boleh negatif.",
  }),
  stok_minimum: Joi.number().integer().min(1).default(5).messages({
    "number.min": "Batas stok minimum minimal 1 pcs.",
  }),
});

const updateRegularProductSchema = createRegularProductSchema.fork(["id_produk"], (field) =>
  field.forbidden()
);

const adjustStockSchema = Joi.object({
  mode: Joi.string().valid("TAMBAH", "SET_OPNAME").required().messages({
    "any.only": "Mode penyesuaian hanya boleh TAMBAH (restock) atau SET_OPNAME (stok fisik).",
    "any.required": "Mode penyesuaian stok wajib dipilih.",
  }),
  jumlah: Joi.number().integer().min(0).required().messages({
    "number.min": "Jumlah stok tidak boleh negatif.",
    "any.required": "Jumlah stok wajib diisi.",
  }),
});

module.exports = {
  createRegularProductSchema,
  updateRegularProductSchema,
  adjustStockSchema,
};