const express = require("express");
const consignmentController = require("../controllers/consignmentController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const {
  createConsignmentSchema,
  returConsignmentSchema,
  settlementPaymentSchema,
} = require("../validators/consignmentValidator");

const router = express.Router();

router.use(authenticate);

router.get("/", authorizeRoles("OWNER", "KASIR"), consignmentController.getAllConsignments);
router.get("/:no_batch", authorizeRoles("OWNER", "KASIR"), consignmentController.getConsignmentById);
router.post("/", authorizeRoles("OWNER"), validate(createConsignmentSchema), consignmentController.createConsignment);
router.patch("/:no_batch/retur", authorizeRoles("OWNER"), validate(returConsignmentSchema), consignmentController.recordReturOrPickup);
router.patch("/:no_batch/settlement", authorizeRoles("OWNER"), validate(settlementPaymentSchema), consignmentController.recordSettlementPayment);

module.exports = router;