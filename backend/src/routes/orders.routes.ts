import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createGuestOrder,
  trackOrder,
  getOrders,
  getOrderById,
  updateFulfillment,
  approvePayment,
} from "../controllers/orders.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

// Rate limiter for guest order placement (5 requests per hour per IP)
const guestOrderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: {
    success: false,
    error: "Too many guest orders created from this IP, please try again in an hour.",
  },
});

// Public routes for guest ordering and tracking
router.post("/guest", guestOrderLimiter, createGuestOrder);
router.post("/track", trackOrder);

// Protected Admin routes: Orders management, fulfillment updates, and payment approval
router.get("/", requireAdmin, getOrders);
router.get("/:id", requireAdmin, getOrderById);
router.patch("/:id/fulfillment", requireAdmin, updateFulfillment);
router.post("/:id/approve-payment", requireAdmin, approvePayment);

export default router;
