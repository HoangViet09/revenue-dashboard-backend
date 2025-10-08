/**
 * Authentication middleware
 */

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/config";
import { User } from "../models/User";
import { ApiResponse, JWTPayload } from "../types";

export const authenticateToken = async (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization as string;
    const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Access token is required",
      });
      return;
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;

    // Get user from database
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Invalid token - user not found",
      });
      return;
    }

    // Add user to request object
    (req as any).user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Invalid token",
      });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Token has expired",
      });
      return;
    }

    console.error("Authentication error:", error);
    res.status(500).json({
      success: false,
      error: "Internal Server Error",
      message: "Authentication failed",
    });
  }
};

export const requireAdmin = (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
): void => {
  const user = (req as any).user;
  if (!user) {
    res.status(401).json({
      success: false,
      error: "Unauthorized",
      message: "Authentication required",
    });
    return;
  }

  if (user.role !== "admin") {
    res.status(403).json({
      success: false,
      error: "Forbidden",
      message: "Admin access required",
    });
    return;
  }

  next();
};

export const requireUser = (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
): void => {
  const user = (req as any).user;
  if (!user) {
    res.status(401).json({
      success: false,
      error: "Unauthorized",
      message: "Authentication required",
    });
    return;
  }

  next();
};
