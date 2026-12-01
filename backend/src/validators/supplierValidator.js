const Joi = require("joi");

const createSupplierSchema = Joi.object({
  id_supplier: Joi.string().trim().uppercase().max(10).optional(),
  nama_supplier: Joi.string().trim().min(3).max(100).required().messages({
    "string.min": "Nama supplier minimal 3 karakter.",
    "any.required": "Nama supplier wajib diisi.",
  }),
  nama_pic: Joi.string().trim().min(2).max(100).required().messages({
    "any.required": "Nama PIC/penanggung jawab wajib diisi.",
  }),
  no_whatsapp: Joi.string().trim().min(8).max(25).required().messages({
    "any.required": "Nomor WhatsApp wajib diisi.",
  }),
  kota_asal: Joi.string().trim().min(2).max(50).required().messages({
    "any.required": "Kota asal wajib diisi.",
  }),
  spesialisasi_produk: Joi.string().trim().min(2).max(100).required().messages({
    "any.required": "Spesialisasi produk wajib diisi.",
  }),
  daftar_barang_disetor: Joi.string().trim().min(2).required().messages({
    "any.required": "Daftar barang yang disetor wajib diisi.",
  }),
  persen_komisi_toko: Joi.number().min(0.01).max(0.9).required().messages({
    "number.min": "Persentase komisi minimal 0.01 (1%).",
    "number.max": "Persentase komisi maksimal 0.90 (90%).",
    "any.required": "Persentase komisi toko wajib diisi (contoh: 0.25 untuk 25%).",
  }),
  siklus_tagihan: Joi.string().trim().min(3).max(50).required().messages({
    "any.required": "Siklus tagihan wajib diisi (contoh: 14 Hari (Dua Mingguan)).",
  }),
  rekening_pembayaran: Joi.string().trim().min(5).max(100).required().messages({
    "any.required": "Rekening pembayaran wajib diisi.",
  }),
});

const updateSupplierSchema = createSupplierSchema.fork(["id_supplier"], (field) =>
  field.forbidden()
);

module.exports = { createSupplierSchema, updateSupplierSchema };