const Joi = require("joi");

const cartItemSchema = Joi.object({
  tipe_stok: Joi.string().valid("REGULER", "KONSINYASI").required().messages({
    "any.only": "tipe_stok harus REGULER atau KONSINYASI.",
    "any.required": "tipe_stok wajib diisi.",
  }),
  id_produk_reguler: Joi.when("tipe_stok", {
    is: "REGULER",
    then: Joi.string().trim().uppercase().required().messages({
      "any.required": "id_produk_reguler wajib diisi untuk produk REGULER.",
    }),
    otherwise: Joi.string().allow(null, "").optional(),
  }),
  no_batch: Joi.when("tipe_stok", {
    is: "KONSINYASI",
    then: Joi.string().trim().uppercase().required().messages({
      "any.required": "no_batch wajib diisi untuk produk KONSINYASI.",
    }),
    otherwise: Joi.string().allow(null, "").optional(),
  }),
  quantity: Joi.number().integer().min(1).required().messages({
    "number.min": "Jumlah pembelian minimal 1 pcs.",
    "any.required": "Jumlah pembelian wajib diisi.",
  }),
  discount_applied: Joi.number().min(0).max(0.5).default(0).messages({
    "number.min": "Diskon tidak boleh negatif.",
    "number.max": "Diskon maksimal 0.50 (50%).",
  }),
});

const createTransactionSchema = Joi.object({
  payment_method: Joi.string()
    .valid("Tunai", "QRIS", "Kartu Debit", "Transfer Bank")
    .required()
    .messages({
      "any.only": "Metode bayar harus: Tunai, QRIS, Kartu Debit, atau Transfer Bank.",
      "any.required": "Metode pembayaran wajib dipilih.",
    }),
  location: Joi.string().trim().min(2).max(50).default("Ponorogo"),
  customer_id: Joi.string().trim().max(15).default("CUST-UMUM"),
  age: Joi.number().integer().min(0).max(120).default(0),
  gender: Joi.string().valid("Laki-laki", "Perempuan", "Tidak Disebutkan").default("Tidak Disebutkan"),
  items: Joi.array().items(cartItemSchema).min(1).required().messages({
    "array.min": "Keranjang belanja minimal berisi 1 produk.",
    "any.required": "Daftar item belanja wajib diisi.",
  }),
});

module.exports = { createTransactionSchema };