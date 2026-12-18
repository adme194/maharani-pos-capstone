const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email atau kata sandi salah.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email atau kata sandi salah.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        nama: user.nama,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Berhasil masuk ke aplikasi.",
      data: {
        token,
        user: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        created_at: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Akun tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profil pengguna berhasil diambil.",
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: [{ role: "desc" }, { created_at: "asc" }],
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        created_at: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Daftar akun pengguna berhasil diambil.",
      total: users.length,
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

const registerUser = async (req, res, next) => {
  try {
    const { nama, email, password, role } = req.body;
    const password_hash = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: { nama, email, password_hash, role },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        created_at: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: `Akun baru "${newUser.nama}" (${newUser.role}) berhasil dibuat.`,
      data: newUser,
    });
  } catch (err) {
    next(err);
  }
};

const resetUserPassword = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "ID akun tidak valid.",
      });
    }

    const password_hash = await bcrypt.hash(req.body.password_baru, 10);

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { password_hash },
      select: { id: true, nama: true, email: true, role: true },
    });

    return res.status(200).json({
      success: true,
      message: `Kata sandi untuk "${updated.nama}" berhasil diperbarui.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "ID akun tidak valid.",
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Anda tidak dapat menghapus akun Super Admin yang sedang aktif dipakai.",
      });
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    return res.status(200).json({
      success: true,
      message: "Akun pengguna berhasil dihapus.",
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  login,
  getMe,
  getAllUsers,
  registerUser,
  resetUserPassword,
  deleteUser,
};