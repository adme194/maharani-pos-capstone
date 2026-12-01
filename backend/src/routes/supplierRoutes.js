const express = require("express");
const supplierController = require("../controllers/supplierController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const { createSupplierSchema, updateSupplierSchema } = require("../validators/supplierValidator");

const router = express.Router();

router.use(authenticate);

router.get("/", authorizeRoles("OWNER", "KASIR"), supplierController.getAllSuppliers);
router.get("/:id", authorizeRoles("OWNER", "KASIR"), supplierController.getSupplierById);
router.post("/", authorizeRoles("OWNER"), validate(createSupplierSchema), supplierController.createSupplier);
router.put("/:id", authorizeRoles("OWNER"), validate(updateSupplierSchema), supplierController.updateSupplier);
router.delete("/:id", authorizeRoles("OWNER"), supplierController.deleteSupplier);

module.exports = router;