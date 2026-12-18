const Joi = require("joi");

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.email": "Format email tidak valid.",
    "string.empty": "Email wajib diisi.",
    "any.required": "Email wajib diisi.",
  }),
  password: Joi.string().min(6).required().messages({
    "string.min": "Kata sandi minimal 6 karakter.",
    "string.empty": "Kata sandi wajib diisi.",
    "any.required": "Kata sandi wajib diisi.",
  }),
});

const registerSchema = Joi.object({
  nama: Joi.string().trim().min(3).max(100).required().messages({
    "string.min": "Nama lengkap minimal 3 karakter.",
    "any.required": "Nama lengkap wajib diisi.",
  }),
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.email": "Format email tidak valid.",
    "any.required": "Email wajib diisi.",
  }),
  password: Joi.string().min(6).max(64).required().messages({
    "string.min": "Kata sandi minimal 6 karakter.",
    "any.required": "Kata sandi wajib diisi.",
  }),
  role: Joi.string().valid("SUPER_ADMIN", "OWNER", "KASIR").required().messages({
    "any.only": "Peran hanya boleh SUPER_ADMIN, OWNER, atau KASIR.",
    "any.required": "Peran akun wajib dipilih.",
  }),
});

const resetPasswordSchema = Joi.object({
  password_baru: Joi.string().min(6).max(64).required().messages({
    "string.min": "Kata sandi baru minimal 6 karakter.",
    "any.required": "Kata sandi baru wajib diisi.",
  }),
});

module.exports = { loginSchema, registerSchema, resetPasswordSchema };