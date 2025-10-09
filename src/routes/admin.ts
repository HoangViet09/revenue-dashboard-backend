/**
 * Admin routes - Admin-only endpoints for data management
 */

import { Router, Request, Response } from "express";
import { AuthService } from "../services/authService";
import { RevenueService } from "../services/revenueService";
import { EventService } from "../services/eventService";
import { authenticateToken, requireAdmin } from "../middleware/auth";
import {
  validateUser,
  validateEvent,
  validateDateRange,
  validatePagination,
  validateObjectId,
  handleValidationErrors,
} from "../middleware/validation";
import { asyncHandler } from "../middleware/errorHandler";
import { DateUtils } from "../utils/dateUtils";
import { ApiResponse } from "../types";

const router = Router();

// Apply authentication and admin middleware to all routes
router.use(authenticateToken);
router.use(requireAdmin);

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get admin dashboard overview
 * @access  Private (Admin only)
 */
router.get(
  "/dashboard",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const [revenueStats, eventStats, userStats] = await Promise.all([
      RevenueService.getRevenueStatistics(
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        new Date()
      ),
      EventService.getEventStatistics(
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        new Date()
      ),
      AuthService.getAllUsers(1, 5), // Get first 5 users
    ]);

    res.json({
      success: true,
      data: {
        revenue: revenueStats,
        events: eventStats,
        users: userStats,
        summary: {
          totalUsers: userStats.pagination.total,
          recentEvents: eventStats.totalEvents,
          totalRevenue: revenueStats.totalRevenue,
        },
      },
      message: "Admin dashboard data retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with pagination
 * @access  Private (Admin only)
 */
router.get(
  "/users",
  validatePagination(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { page = 1, limit = 10 } = req.query;

    const data = await AuthService.getAllUsers(
      parseInt(page as string),
      parseInt(limit as string)
    );

    res.json({
      success: true,
      data,
      message: "Users retrieved successfully",
    });
  })
);

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin only)
 */
router.get(
  "/users/:id",
  validateObjectId("id"),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;

    const user = await AuthService.getUserById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      data: user,
      message: "User retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/admin/users
 * @desc    Create a new user (admin only)
 * @access  Private (Admin only)
 */
router.post(
  "/users",
  validateUser(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const result = await AuthService.register(req.body);
    res.status(201).json(result);
  })
);

/**
 * @route   PUT /api/admin/users/:id
 * @desc    Update user information
 * @access  Private (Admin only)
 */
router.put(
  "/users/:id",
  validateObjectId("id"),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;
    const { name, email, role } = req.body;

    const user = await AuthService.updateUser(id, { name, email });

    if (role && role !== user?.role) {
      // Update role if provided and different
      const updatedUser = await AuthService.updateUserRole(id, role);
      return res.json({
        success: true,
        data: updatedUser,
        message: "User updated successfully",
      });
    } else {
      return res.json({
        success: true,
        data: user,
        message: "User updated successfully",
      });
    }
  })
);

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete a user
 * @access  Private (Admin only)
 */
router.delete(
  "/users/:id",
  validateObjectId("id"),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;
    const deleted = await AuthService.deleteUser(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      message: "User deleted successfully",
    });
  })
);

/**
 * @route   GET /api/admin/revenue
 * @desc    Get all revenue data with advanced filtering
 * @access  Private (Admin only)
 */
router.get(
  "/revenue",
  validatePagination(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      sortBy = "date",
      sortOrder = "desc",
    } = req.query;

    let data;

    if (startDate && endDate) {
      const start = DateUtils.parseDate(startDate as string);
      const end = DateUtils.parseDate(endDate as string);
      data = await RevenueService.getRevenueDataByDateRange(start, end);
    } else {
      data = await RevenueService.getAllRevenueData(
        parseInt(page as string),
        parseInt(limit as string),
        sortBy as string,
        sortOrder as "asc" | "desc"
      );
    }

    return res.json({
      success: true,
      data,
      message: "Revenue data retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/admin/revenue/bulk
 * @desc    Create or update multiple revenue records
 * @access  Private (Admin only)
 */
router.post(
  "/revenue/bulk",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { records } = req.body;

    if (!Array.isArray(records)) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Records must be an array",
      });
    }

    const results = await RevenueService.bulkUpsertRevenueData(records);

    return res.status(201).json({
      success: true,
      data: results,
      message: `${results.length} revenue records processed successfully`,
    });
  })
);

/**
 * @route   DELETE /api/admin/revenue/bulk
 * @desc    Delete multiple revenue records
 * @access  Private (Admin only)
 */
router.delete(
  "/revenue/bulk",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { dates } = req.body;

    if (!Array.isArray(dates)) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Dates must be an array",
      });
    }

    const results = await RevenueService.bulkDeleteRevenueData(dates);

    return res.json({
      success: true,
      data: results,
      message: `${results.deletedCount} revenue records deleted successfully`,
    });
  })
);

/**
 * @route   GET /api/admin/revenue/:date
 * @desc    Get revenue record by date
 * @access  Private (Admin only)
 */
router.get(
  "/revenue/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;

    const targetDate = DateUtils.parseDate(date);
    const revenue = await RevenueService.getRevenueDataByDate(targetDate);

    if (!revenue) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "Revenue record not found for the specified date",
      });
    }

    return res.json({
      success: true,
      data: revenue,
      message: "Revenue record retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/admin/revenue
 * @desc    Create a new revenue record
 * @access  Private (Admin only)
 */
router.post(
  "/revenue",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date, posRevenue, eatclubRevenue, labourCosts, covers } = req.body;

    if (
      !date ||
      posRevenue === undefined ||
      eatclubRevenue === undefined ||
      labourCosts === undefined ||
      covers === undefined
    ) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message:
          "Date, posRevenue, eatclubRevenue, labourCosts, and covers are required",
      });
    }

    const targetDate = DateUtils.parseDate(date);
    const totalRevenue = parseFloat(posRevenue) + parseFloat(eatclubRevenue);
    const netRevenue = totalRevenue - parseFloat(labourCosts);

    const revenueData = {
      date: targetDate,
      posRevenue: parseFloat(posRevenue),
      eatclubRevenue: parseFloat(eatclubRevenue),
      labourCosts: parseFloat(labourCosts),
      covers: parseInt(covers),
      totalRevenue: totalRevenue,
      netRevenue: netRevenue,
    };

    const result = await RevenueService.upsertRevenueData(
      targetDate,
      revenueData
    );

    return res.status(201).json({
      success: true,
      data: result,
      message: "Revenue record created successfully",
    });
  })
);

/**
 * @route   PUT /api/admin/revenue/:date
 * @desc    Update revenue record by date
 * @access  Private (Admin only)
 */
router.put(
  "/revenue/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;
    const { posRevenue, eatclubRevenue, labourCosts, covers } = req.body;

    const targetDate = DateUtils.parseDate(date);
    const updateData: any = {};

    if (posRevenue !== undefined)
      updateData.posRevenue = parseFloat(posRevenue);
    if (eatclubRevenue !== undefined)
      updateData.eatclubRevenue = parseFloat(eatclubRevenue);
    if (labourCosts !== undefined)
      updateData.labourCosts = parseFloat(labourCosts);
    if (covers !== undefined) updateData.covers = parseInt(covers);

    // Recalculate totals if any revenue fields are updated
    if (
      posRevenue !== undefined ||
      eatclubRevenue !== undefined ||
      labourCosts !== undefined
    ) {
      const currentPosRevenue =
        updateData.posRevenue !== undefined ? updateData.posRevenue : 0;
      const currentEatclubRevenue =
        updateData.eatclubRevenue !== undefined ? updateData.eatclubRevenue : 0;
      const currentLabourCosts =
        updateData.labourCosts !== undefined ? updateData.labourCosts : 0;

      updateData.totalRevenue = currentPosRevenue + currentEatclubRevenue;
      updateData.netRevenue = updateData.totalRevenue - currentLabourCosts;
    }

    const result = await RevenueService.upsertRevenueData(
      targetDate,
      updateData
    );

    return res.json({
      success: true,
      data: result,
      message: "Revenue record updated successfully",
    });
  })
);

/**
 * @route   DELETE /api/admin/revenue/:date
 * @desc    Delete revenue record by date
 * @access  Private (Admin only)
 */
router.delete(
  "/revenue/:date",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { date } = req.params;

    const targetDate = DateUtils.parseDate(date);
    const deleted = await RevenueService.deleteRevenueData(targetDate);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "Revenue record not found for the specified date",
      });
    }

    return res.json({
      success: true,
      message: "Revenue record deleted successfully",
    });
  })
);

/**
 * @route   GET /api/admin/events
 * @desc    Get all events with advanced filtering
 * @access  Private (Admin only)
 */
router.get(
  "/events",
  validatePagination(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      type,
      sortBy = "date",
      sortOrder = "desc",
    } = req.query;

    let data;

    if (startDate && endDate) {
      const start = DateUtils.parseDate(startDate as string);
      const end = DateUtils.parseDate(endDate as string);
      data = await EventService.getEventsByDateRange(start, end);
    } else if (type) {
      data = await EventService.getEventsByType(
        type as "positive" | "negative"
      );
    } else {
      data = await EventService.getEventsPaginated(
        parseInt(page as string),
        parseInt(limit as string),
        sortBy as string,
        sortOrder as "asc" | "desc"
      );
    }

    return res.json({
      success: true,
      data,
      message: "Events retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/admin/events/bulk
 * @desc    Create multiple events
 * @access  Private (Admin only)
 */
router.post(
  "/events/bulk",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { events } = req.body;

    if (!Array.isArray(events)) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Events must be an array",
      });
    }

    const results = await EventService.bulkCreateEvents(events);

    return res.status(201).json({
      success: true,
      data: results,
      message: `${results.length} events created successfully`,
    });
  })
);

/**
 * @route   GET /api/admin/events/:id
 * @desc    Get event by ID
 * @access  Private (Admin only)
 */
router.get(
  "/events/:id",
  validateObjectId("id"),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;

    const event = await EventService.getEventById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "Event not found",
      });
    }

    return res.json({
      success: true,
      data: event,
      message: "Event retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/admin/events
 * @desc    Create a new event
 * @access  Private (Admin only)
 */
router.post(
  "/events",
  validateEvent(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const result = await EventService.createEvent(req.body);

    return res.status(201).json({
      success: true,
      data: result,
      message: "Event created successfully",
    });
  })
);

/**
 * @route   PUT /api/admin/events/:id
 * @desc    Update event by ID
 * @access  Private (Admin only)
 */
router.put(
  "/events/:id",
  validateObjectId("id"),
  validateEvent(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { id } = req.params;

    const result = await EventService.updateEvent(id, req.body);

    if (!result) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "Event not found",
      });
    }

    return res.json({
      success: true,
      data: result,
      message: "Event updated successfully",
    });
  })
);

/**
 * @route   DELETE /api/admin/events/:id
 * @desc    Delete event by ID
 * @access  Private (Admin only)
 */
router.delete(
  "/events/:id",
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
 * @route   GET /api/admin/analytics
 * @desc    Get comprehensive analytics data
 * @access  Private (Admin only)
 */
router.get(
  "/analytics",
  validateDateRange(),
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { startDate, endDate } = req.query;

    const start = DateUtils.parseDate(startDate as string);
    const end = DateUtils.parseDate(endDate as string);

    const [revenueAnalytics, eventAnalytics, trends] = await Promise.all([
      RevenueService.getRevenueAnalytics(start, end),
      EventService.getEventAnalytics(start, end),
      RevenueService.getRevenueTrends(start, end),
    ]);

    return res.json({
      success: true,
      data: {
        revenue: revenueAnalytics,
        events: eventAnalytics,
        trends,
        period: {
          startDate: start,
          endDate: end,
        },
      },
      message: "Analytics data retrieved successfully",
    });
  })
);

/**
 * @route   POST /api/admin/export
 * @desc    Export data in various formats
 * @access  Private (Admin only)
 */
router.post(
  "/export",
  asyncHandler(async (req: Request, res: Response<ApiResponse>) => {
    const { type, format, startDate, endDate } = req.body;

    if (!type || !format) {
      return res.status(400).json({
        success: false,
        error: "Bad Request",
        message: "Type and format are required",
      });
    }

    let data;
    let filename;

    const start = startDate
      ? DateUtils.parseDate(startDate)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? DateUtils.parseDate(endDate) : new Date();

    switch (type) {
      case "revenue":
        data = await RevenueService.getRevenueDataByDateRange(start, end);
        filename = `revenue-export-${Date.now()}`;
        break;
      case "events":
        data = await EventService.getEventsByDateRange(start, end);
        filename = `events-export-${Date.now()}`;
        break;
      default:
        return res.status(400).json({
          success: false,
          error: "Bad Request",
          message: "Invalid export type",
        });
    }

    return res.json({
      success: true,
      data: {
        filename,
        format,
        recordCount: Array.isArray(data) ? data.length : 0,
        downloadUrl: `/api/admin/export/download/${filename}.${format}`,
      },
      message: "Export prepared successfully",
    });
  })
);

export default router;
