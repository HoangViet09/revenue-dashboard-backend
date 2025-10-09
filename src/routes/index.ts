/**
 * Main routes index
 */

import { Router } from "express";
import authRoutes from "./auth";
import revenueRoutes from "./revenue";
import eventRoutes from "./events";
import adminRoutes from "./admin";

const router = Router();

// Health check endpoint
router.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "Revenue Dashboard API is running",
        timestamp: new Date().toISOString(),
        version: "1.0.0",
    });
});

// API routes
router.use("/auth", authRoutes);
router.use("/revenue", revenueRoutes);
router.use("/events", eventRoutes);
router.use("/admin", adminRoutes);

export default router;
<<<<<<< HEAD




=======
>>>>>>> 0c63e989f4090418baea8bf2adf2f50b37a19d83
