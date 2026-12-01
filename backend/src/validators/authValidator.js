const Joi = require("joi");

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.email": "Format email tidak valid.",
    "string.empty": "Email wajib diisi.",
    "any.required": "Email wajib diisi.",
  }),
  password: Joi.string().min(6).required().messages({
    "string.min": "Password minimal 6 karakter.",
    "string.empty": "Password wajib diisi.",
    "any.required": "Password wajib diisi.",
  }),
});

const registerSchema = Joi.object({
  nama: Joi.string().trim().min(3).max(100).required().messages({
    "string.min": "Nama minimal 3 karakter.",
    "any.required": "Nama wajib diisi.",
  }),
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.email": "Format email tidak valid.",
    "any.required": "Email wajib diisi.",
  }),
  password: Joi.string().min(6).max(64).required().messages({
    "string.min": "Password minimal 6 karakter.",
    "any.required": "Password wajib diisi.",
  }),
  role: Joi.string().valid("OWNER", "KASIR").required().messages({
    "any.only": "Role hanya boleh OWNER atau KASIR.",
    "any.required": "Role wajib dipilih.",
  }),
});

module.exports = { loginSchema, registerSchema };