const Joi = require("joi");

const copilotSchema = Joi.object({
  pertanyaan: Joi.string().trim().min(3).max(500).required().messages({
    "string.min": "Pertanyaan minimal 3 karakter.",
    "string.max": "Pertanyaan maksimal 500 karakter.",
    "any.required": "Pertanyaan untuk AI Copilot wajib diisi.",
  }),
  fitur: Joi.string()
    .valid("COPILOT_CHAT", "EXPIRY_ALERT", "SETTLEMENT_SUMMARY")
    .default("COPILOT_CHAT")
    .messages({
      "any.only": "Fitur harus COPILOT_CHAT, EXPIRY_ALERT, atau SETTLEMENT_SUMMARY.",
    }),
});

module.exports = { copilotSchema };