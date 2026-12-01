const express = require("express");
const regularProductController = require("../controllers/regularProductController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const {
  createRegularProductSchema,
  updateRegularProductSchema,
  adjustStockSchema,
} = require("../validators/regularProductValidator");

const router = express.Router();

router.use(authenticate);

router.get("/", authorizeRoles("OWNER", "KASIR"), regularProductController.getAllRegularProducts);
router.post("/", authorizeRoles("OWNER"), validate(createRegularProductSchema), regularProductController.createRegularProduct);
router.put("/:id", authorizeRoles("OWNER"), validate(updateRegularProductSchema), regularProductController.updateRegularProduct);
router.patch("/:id/stock", authorizeRoles("OWNER"), validate(adjustStockSchema), regularProductController.adjustRegularStock);
router.delete("/:id", authorizeRoles("OWNER"), regularProductController.deleteRegularProduct);

module.exports = router;