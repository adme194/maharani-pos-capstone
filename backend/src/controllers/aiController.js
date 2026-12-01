const prisma = require("../config/prisma");
const { requestGenAiWithFallback } = require("../services/integrationService");

const askCopilot = async (req, res, next) => {
  try {
    const { pertanyaan, fitur } = req.body;

    const aiResult = await requestGenAiWithFallback({ pertanyaan, fitur });

    // Simpan riwayat hasil AI secara persisten ke tabel Riwayat_AI (Checklist Side Quest)
    const savedHistory = await prisma.riwayatAI.create({
      data: {
        user_id: req.user.id,
        fitur,
        prompt_input: pertanyaan,
        hasil_ai: aiResult.hasil_ai,
        sumber: aiResult.sumber,
        status: aiResult.status,
      },
    });

    return res.status(201).json({
      success: true,
      message:
        aiResult.status === "FALLBACK"
          ? "Analisis cadangan berhasil dibuat (layanan AI eksternal sedang gangguan)."
          : "Respons AI Copilot berhasil dibuat dan disimpan ke riwayat.",
      warning: aiResult.warning,
      data: savedHistory,
    });
  } catch (err) {
    next(err);
  }
};

const getAiHistory = async (req, res, next) => {
  try {
    const { fitur, limit = 20 } = req.query;
    const where = {};
    if (fitur && fitur !== "ALL") where.fitur = fitur;

    const take = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    const history = await prisma.riwayatAI.findMany({
      where,
      orderBy: { created_at: "desc" },
      take,
      include: {
        user: {
          select: { id: true, nama: true, role: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Riwayat hasil layanan AI berhasil diambil.",
      total: history.length,
      data: history,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  askCopilot,
  getAiHistory,
};