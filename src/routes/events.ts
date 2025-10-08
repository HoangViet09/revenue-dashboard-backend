/**
 * Events routes
 */

import { Router, Request, Response } from "express";
import { EventService } from "../services/eventService";
import {
  authenticateToken,
  requireUser,
  requireAdmin,
} from "../middleware/auth";
import {
  validateDateRange,
  validateEvent,
  validatePagination,
  validateObjectId,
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
 * @route   GET /api/events
 * @desc    Get events with pagination
 * @access  Private
 */
router.get(
  "/",
  validatePagination(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const {
      page = 1,
      limit = 10,
      sortBy = "date",
      sortOrder = "desc",
    } = req.query;

    const data = await EventService.getEventsPaginated(
      parseInt(page as string),
      parseInt(limit as string),
      sortBy as string,
      sortOrder as "asc" | "desc"
    );

    res.json({
      success: true,
      data,
      message: "Events retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/events/date/:date
 * @desc    Get events for a specific date
 * @access  Private
 */
router.get(
  "/date/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;
    const targetDate = DateUtils.parseDate(date);

    const data = await EventService.getEventsByDate(targetDate);

    res.json({
      success: true,
      data,
      message: "Events retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/events/range
 * @desc    Get events for a date range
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

    const data = await EventService.getEventsByDateRange(start, end);

    res.json({
      success: true,
      data,
      message: "Events retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/events/type/:type
 * @desc    Get events by type (positive or negative)
 * @access  Private
 */
router.get(
  "/type/:type",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { type } = req.params;

    if (type !== "positive" && type !== "negative") {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: 'Type must be either "positive" or "negative"',
      });
    }

    const data = await EventService.getEventsByType(
      type as "positive" | "negative"
    );

    return res.json({
      success: true,
      data,
      message: "Events retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/events/:id
 * @desc    Get event by ID
 * @access  Private
 */
router.get(
  "/:id",
  validateObjectId("id"),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;

    const data = await EventService.getEventById(id);

    if (!data) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "Event not found",
      });
    }

    return res.json({
      success: true,
      data,
      message: "Event retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/events
 * @desc    Create a new event
 * @access  Private (Admin only)
 */
router.post(
  "/",
  requireAdmin,
  validateEvent(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const data = await EventService.createEvent(req.body);

    res.status(201).json({
      success: true,
      data,
      message: "Event created successfully",
    });
  })
);

/**
 * @route   PUT /api/events/:id
 * @desc    Update an event
 * @access  Private (Admin only)
 */
router.put(
  "/:id",
  requireAdmin,
  validateObjectId("id"),
  validateEvent(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;

    const data = await EventService.updateEvent(id, req.body);

    res.json({
      success: true,
      data,
      message: "Event updated successfully",
    });
  })
);

/**
 * @route   DELETE /api/events/:id
 * @desc    Delete an event
 * @access  Private (Admin only)
 */
router.delete(
  "/:id",
  requireAdmin,
  validateObjectId("id"),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;

    const deleted = await EventService.deleteEvent(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "Event not found",
      });
    }

    return res.json({
      success: true,
      message: "Event deleted successfully",
    });
  })
);

/**
 * @route   GET /api/events/statistics
 * @desc    Get event statistics
 * @access  Private
 */
router.get(
  "/statistics",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { startDate, endDate } = req.query;

    let start: Date | undefined;
    let end: Date | undefined;

    if (startDate && endDate) {
      start = DateUtils.parseDate(startDate as string);
      end = DateUtils.parseDate(endDate as string);
    }

    const data = await EventService.getEventStatistics(start, end);

    res.json({
      success: true,
      data,
      message: "Event statistics retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/events/monthly/:year
 * @desc    Get events grouped by month for a specific year
 * @access  Private
 */
router.get(
  "/monthly/:year",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { year } = req.params;
    const yearNumber = parseInt(year);

    if (isNaN(yearNumber) || yearNumber < 1900 || yearNumber > 2100) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Year must be a valid number between 1900 and 2100",
      });
    }

    const data = await EventService.getEventsByMonth(yearNumber);

    return res.json({
      success: true,
      data,
      message: "Monthly events retrieved successfully",
    });
  })
);

export default router;
