const express = require("express");
const aiController = require("../controllers/aiController");
const validate = require("../middlewares/validateMiddleware");
const { authenticate, authorizeRoles } = require("../middlewares/authMiddleware");
const { copilotSchema } = require("../validators/aiValidator");

const router = express.Router();

router.use(authenticate);

router.post("/copilot", authorizeRoles("OWNER"), validate(copilotSchema), aiController.askCopilot);
router.get("/history", authorizeRoles("OWNER"), aiController.getAiHistory);

module.exports = router;