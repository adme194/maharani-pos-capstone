const express = require("express");
const authController = require("../controllers/authController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const { loginSchema, registerSchema } = require("../validators/authValidator");

const router = express.Router();

router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.getMe);
router.post(
  "/register",
  authenticate,
  authorizeRoles("OWNER"),
  validate(registerSchema),
  authController.registerUser
);

module.exports = router;