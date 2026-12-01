const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, next) => {
  console.error("[ERROR]", err);

  // Format JSON pada request body rusak
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Format JSON pada body permintaan tidak valid.",
    });
  }

  // Error Prisma umum
  if (err.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: `Data sudah terdaftar (duplikat pada kolom: ${err.meta?.target?.join(", ") || "unik"}).`,
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Data yang dicari tidak ditemukan di database.",
    });
  }

  if (err.code === "P2003") {
    return res.status(400).json({
      success: false,
      message: "Relasi data tidak valid atau data masih digunakan oleh tabel lain.",
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Terjadi kesalahan internal pada server.",
  });
};

module.exports = { notFoundHandler, errorHandler };