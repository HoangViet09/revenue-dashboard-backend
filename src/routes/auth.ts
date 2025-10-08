/**
 * Authentication routes
 */

import { Router, Request, Response } from "express";
import { AuthService } from "../services/authService";
import {
  validateLogin,
  validateUser,
  handleValidationErrors,
} from "../middleware/validation";
import { asyncHandler } from "../middleware/errorHandler";
import { ApiResponse } from "../types";

const router = Router();

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  "/login",
  validateLogin(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const result = await AuthService.login(req.body);
    res.json(result);
  })
);

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 */
router.post(
  "/register",
  validateUser(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const result = await AuthService.register(req.body);
    res.status(201).json(result);
  })
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh JWT token
 * @access  Private
 */
router.post(
  "/refresh",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "User ID is required",
      });
    }

    const result = await AuthService.refreshToken(userId);
    return res.json({
      success: true,
      data: result,
      message: "Token refreshed successfully",
    });
  })
);

export default router;
