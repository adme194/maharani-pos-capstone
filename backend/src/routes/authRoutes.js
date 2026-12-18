const express = require("express");
const authController = require("../controllers/authController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} = require("../validators/authValidator");

const router = express.Router();

router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.getMe);

// Khusus Super Admin
router.get("/users", authenticate, authorizeRoles("SUPER_ADMIN"), authController.getAllUsers);
router.post(
  "/register",
  authenticate,
  authorizeRoles("SUPER_ADMIN"),
  validate(registerSchema),
  authController.registerUser
);
router.patch(
  "/users/:id/password",
  authenticate,
  authorizeRoles("SUPER_ADMIN"),
  validate(resetPasswordSchema),
  authController.resetUserPassword
);
router.delete(
  "/users/:id",
  authenticate,
  authorizeRoles("SUPER_ADMIN"),
  authController.deleteUser
);

module.exports = router;