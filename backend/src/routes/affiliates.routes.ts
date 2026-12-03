import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  recordClick,
  getAffiliateStats,
  submitApplication,
  submitWithdrawal,
} from "../controllers/affiliates.controller.js";
import { getApplicationStatusForUser } from "../controllers/admin.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

// Rate limiter for affiliate partner applications (5 requests per hour per IP)
const affiliateApplyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: {
    success: false,
    error: "Too many affiliate applications submitted from this IP, please try again in an hour.",
  },
});

router.post("/click", recordClick);
router.get("/stats/:identifier", requireAuth, getAffiliateStats);
router.post("/apply", requireAuth, affiliateApplyLimiter, submitApplication);
router.get("/application-status/:userId", requireAuth, getApplicationStatusForUser);
router.post("/withdraw", requireAuth, submitWithdrawal);

export default router;
