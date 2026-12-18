const jwt = require("jsonwebtoken");

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Akses ditolak. Silakan masuk menggunakan akun Anda terlebih dahulu.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Sesi login sudah habis atau tidak valid. Silakan masuk ulang.",
    });
  }
};

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Sesi login tidak ditemukan.",
    });
  }

  if (req.user.role === "SUPER_ADMIN" || allowedRoles.includes(req.user.role)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: `Akses dilarang. Fitur ini hanya untuk peran: ${allowedRoles.join(", ")}.`,
  });
};

module.exports = { authenticate, authorizeRoles };