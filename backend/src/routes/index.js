const express = require("express");
const prisma = require("../config/prisma");
const authRoutes = require("./authRoutes");
const supplierRoutes = require("./supplierRoutes");
const regularProductRoutes = require("./regularProductRoutes");
const consignmentRoutes = require("./consignmentRoutes");
const transactionRoutes = require("./transactionRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const aiRoutes = require("./aiRoutes");

const router = express.Router();

router.get("/health", async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      message: "API Maharani POS aktif & terhubung ke database PostgreSQL.",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.use("/auth", authRoutes);
router.use("/suppliers", supplierRoutes);
router.use("/products/regular", regularProductRoutes);
router.use("/consignments", consignmentRoutes);
router.use("/transactions", transactionRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/ai", aiRoutes);

module.exports = router;