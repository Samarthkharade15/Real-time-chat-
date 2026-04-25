// ADD THIS FILE — src/routes/translation.route.js
import express from "express";
import { handleMessageWebhook, translateOnDemand } from "../controllers/translation.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

// Stream webhook (no auth — verified by signature inside controller)
// router.post("/webhook", handleMessageWebhook);

router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  handleMessageWebhook
);



// On-demand translation for existing messages
router.post("/translate", protectRoute, translateOnDemand);

export default router;
