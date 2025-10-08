/**
 * Revenue routes
 */

import { Router, Request, Response } from "express";
import { RevenueService } from "../services/revenueService";
import { authenticateToken, requireUser } from "../middleware/auth";
import {
  validateDateRange,
  validatePagination,
  handleValidationErrors,
} from "../middleware/validation";
import { asyncHandler } from "../middleware/errorHandler";
import { DateUtils } from "../utils/dateUtils";
import { ApiResponse } from "../types";

// Extend Express Request interface
interface AuthenticatedRequest extends Request {
  user?: any;
}

const router = Router();

// Apply authentication middleware to all routes
// router.use(authenticateToken);
// router.use(requireUser);

/**
 * @route   GET /api/revenue/current-week
 * @desc    Get current week revenue data
 * @access  Private
 */
router.get(
  "/current-week",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const data = await RevenueService.getCurrentWeekData();
    res.json({
      success: true,
      data,
      message: "Current week data retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/revenue/previous-week
 * @desc    Get previous week revenue data
 * @access  Private
 */
router.get(
  "/previous-week",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const data = await RevenueService.getPreviousWeekData();
    res.json({
      success: true,
      data,
      message: "Previous week data retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/revenue/dashboard
 * @desc    Get combined dashboard data (current and previous week)
 * @access  Private
 */
router.get(
  "/dashboard",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const [currentWeek, previousWeek] = await Promise.all([
      RevenueService.getCurrentWeekData(),
      RevenueService.getPreviousWeekData(),
    ]);

    res.json({
      success: true,
      data: {
        currentWeek,
        previousWeek,
      },
      message: "Dashboard data retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/revenue/range
 * @desc    Get revenue data by date range
 * @access  Private
 */
router.get(
  "/range",
  validateDateRange(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { startDate, endDate } = req.query;

    const start = DateUtils.parseDate(startDate as string);
    const end = DateUtils.parseDate(endDate as string);

    const data = await RevenueService.getRevenueDataByDateRange(start, end);

    res.json({
      success: true,
      data,
      message: "Revenue data retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/revenue/date/:date
 * @desc    Get revenue data for a specific date
 * @access  Private
 */
router.get(
  "/date/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;
    const targetDate = DateUtils.parseDate(date);

    const data = await RevenueService.getRevenueDataByDate(targetDate);

    if (!data) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "No revenue data found for the specified date",
      });
    }

    return res.json({
      success: true,
      data,
      message: "Revenue data retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/revenue
 * @desc    Create or update revenue data for a specific date
 * @access  Private
 */
router.post(
  "/",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date, ...revenueData } = req.body;

    if (!date) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Date is required",
      });
    }

    const targetDate = DateUtils.parseDate(date);
    const data = await RevenueService.upsertRevenueData(
      targetDate,
      revenueData
    );

    return res.status(201).json({
      success: true,
      data,
      message: "Revenue data saved successfully",
    });
  })
);

/**
 * @route   PUT /api/revenue/:date
 * @desc    Update revenue data for a specific date
 * @access  Private
 */
router.put(
  "/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;
    const targetDate = DateUtils.parseDate(date);

    const data = await RevenueService.upsertRevenueData(targetDate, req.body);

    res.json({
      success: true,
      data,
      message: "Revenue data updated successfully",
    });
  })
);

/**
 * @route   DELETE /api/revenue/:date
 * @desc    Delete revenue data for a specific date
 * @access  Private
 */
router.delete(
  "/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;
    const targetDate = DateUtils.parseDate(date);

    const deleted = await RevenueService.deleteRevenueData(targetDate);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "No revenue data found for the specified date",
      });
    }

    return res.json({
      success: true,
      message: "Revenue data deleted successfully",
    });
  })
);

/**
 * @route   GET /api/revenue/statistics
 * @desc    Get revenue statistics for a date range
 * @access  Private
 */
router.get(
  "/statistics",
  validateDateRange(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { startDate, endDate } = req.query;

    const start = DateUtils.parseDate(startDate as string);
    const end = DateUtils.parseDate(endDate as string);

    const data = await RevenueService.getRevenueStatistics(start, end);

    res.json({
      success: true,
      data,
      message: "Revenue statistics retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/revenue/trends
 * @desc    Get revenue trends for a date range
 * @access  Private
 */
router.get(
  "/trends",
  validateDateRange(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { startDate, endDate } = req.query;

    const start = DateUtils.parseDate(startDate as string);
    const end = DateUtils.parseDate(endDate as string);

    const data = await RevenueService.getRevenueTrends(start, end);

    res.json({
      success: true,
      data,
      message: "Revenue trends retrieved successfully",
    });
  })
);

export default router;
