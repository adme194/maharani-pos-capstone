const express = require("express");
const transactionController = require("../controllers/transactionController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const { createTransactionSchema } = require("../validators/transactionValidator");

const router = express.Router();

router.use(authenticate);

router.get("/catalog", authorizeRoles("OWNER", "KASIR"), transactionController.getPosCatalog);
router.get("/", authorizeRoles("OWNER", "KASIR"), transactionController.getAllTransactions);
router.post("/", authorizeRoles("OWNER", "KASIR"), validate(createTransactionSchema), transactionController.createPosTransaction);

module.exports = router;