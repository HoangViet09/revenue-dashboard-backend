/**
 * Validation middleware
 */

import { Request, Response, NextFunction } from "express";
import { body, param, query, validationResult } from "express-validator";
import { ApiResponse, ValidationError } from "../types";

// Handle validation errors
export const handleValidationErrors = (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const validationErrors: ValidationError[] = errors.array().map((error) => ({
      field: error.type === "field" ? (error as any).path : "unknown",
      message: error.msg,
      value: error.type === "field" ? (error as any).value : undefined,
    }));

    res.status(400).json({
      success: false,
      error: "Validation Error",
      message: "Invalid input data",
      data: validationErrors,
    });
    return;
  }

  next();
};

// Date validation
export const validateDate = (field: string) => {
  return body(field)
    .isISO8601()
    .withMessage(`${field} must be a valid ISO 8601 date (YYYY-MM-DD)`)
    .custom((value) => {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        throw new Error(`${field} must be a valid date`);
      }
      return true;
    });
};

// Date range validation
export const validateDateRange = () => {
  return [
    query("startDate")
      .isISO8601()
      .withMessage("startDate must be a valid ISO 8601 date (YYYY-MM-DD)")
      .custom((value) => {
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          throw new Error("startDate must be a valid date");
        }
        return true;
      }),
    query("endDate")
      .isISO8601()
      .withMessage("endDate must be a valid ISO 8601 date (YYYY-MM-DD)")
      .custom((value) => {
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          throw new Error("endDate must be a valid date");
        }
        return true;
      })
      .custom((value, { req }) => {
        const startDate = new Date((req.query?.startDate as string) || "");
        const endDate = new Date(value);

        if (endDate <= startDate) {
          throw new Error("endDate must be after startDate");
        }

        // Check if date range is not too large (max 1 year)
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 365) {
          throw new Error("Date range cannot exceed 365 days");
        }

        return true;
      }),
  ];
};

// Revenue data validation
export const validateRevenueData = () => {
  return [
    body("posRevenue")
      .isNumeric()
      .withMessage("posRevenue must be a number")
      .isFloat({ min: 0 })
      .withMessage("posRevenue must be a non-negative number"),
    body("eatclubRevenue")
      .isNumeric()
      .withMessage("eatclubRevenue must be a number")
      .isFloat({ min: 0 })
      .withMessage("eatclubRevenue must be a non-negative number"),
    body("labourCosts")
      .isNumeric()
      .withMessage("labourCosts must be a number")
      .isFloat({ min: 0 })
      .withMessage("labourCosts must be a non-negative number"),
    body("covers")
      .isInt({ min: 0 })
      .withMessage("covers must be a non-negative integer"),
  ];
};

// Event validation
export const validateEvent = () => {
  return [
    body("type")
      .isIn(["positive", "negative"])
      .withMessage('type must be either "positive" or "negative"'),
    body("impact")
      .isNumeric()
      .withMessage("impact must be a number")
      .isFloat({ min: -100, max: 100 })
      .withMessage("impact must be between -100 and 100"),
    body("description")
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage("description must be a string with maximum 500 characters"),
  ];
};

// User validation
export const validateUser = () => {
  return [
    body("email")
      .isEmail()
      .withMessage("email must be a valid email address")
      .normalizeEmail(),
    body("password")
      .isLength({ min: 6 })
      .withMessage("password must be at least 6 characters long"),
    body("name")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage("name must be a string between 1 and 100 characters")
      .trim(),
    body("role")
      .optional()
      .isIn(["admin", "user"])
      .withMessage('role must be either "admin" or "user"'),
  ];
};

// Login validation
export const validateLogin = () => {
  return [
    body("email")
      .isEmail()
      .withMessage("email must be a valid email address")
      .normalizeEmail(),
    body("password").notEmpty().withMessage("password is required"),
  ];
};

// MongoDB ObjectId validation
export const validateObjectId = (paramName: string) => {
  return param(paramName)
    .isMongoId()
    .withMessage(`${paramName} must be a valid MongoDB ObjectId`);
};

// Pagination validation
export const validatePagination = () => {
  return [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("limit must be an integer between 1 and 100"),
    query("sortBy")
      .optional()
      .isString()
      .withMessage("sortBy must be a string"),
    query("sortOrder")
      .optional()
      .isIn(["asc", "desc"])
      .withMessage('sortOrder must be either "asc" or "desc"'),
  ];
};
