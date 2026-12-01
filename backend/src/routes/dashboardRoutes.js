const express = require("express");
const dashboardController = require("../controllers/dashboardController");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate);

// Hanya OWNER yang boleh melihat analitik keuangan & prediksi
router.get("/summary", authorizeRoles("OWNER"), dashboardController.getDashboardSummary);
router.get("/predictions", authorizeRoles("OWNER"), dashboardController.getDashboardPredictions);

module.exports = router;