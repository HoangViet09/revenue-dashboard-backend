/**
 * Authentication service - Business logic for user authentication
 */

import jwt from "jsonwebtoken";
import { User, IUserDocument } from "../models/User";
import { LoginRequest, LoginResponse, JWTPayload } from "../types";
import { config } from "../config/config";
import { AppError } from "../middleware/errorHandler";

export class AuthService {
    /**
     * Generate JWT token
     */
    static generateToken(user: IUserDocument): string {
        const payload: JWTPayload = {
            userId: user._id!.toString(),
            email: user.email,
            role: user.role,
        };

        return jwt.sign(payload, config.jwt.secret, {
            expiresIn: config.jwt.expiresIn,
        } as jwt.SignOptions);
    }

    /**
     * Verify JWT token
     */
    static verifyToken(token: string): JWTPayload {
        try {
            return jwt.verify(token, config.jwt.secret) as JWTPayload;
        } catch (error) {
            if (error instanceof jwt.JsonWebTokenError) {
                throw new AppError("Invalid token", 401);
            }
            if (error instanceof jwt.TokenExpiredError) {
                throw new AppError("Token has expired", 401);
            }
            throw new AppError("Token verification failed", 401);
        }
    }

    /**
     * User login
     */
    static async login(loginData: LoginRequest): Promise<LoginResponse> {
        try {
            const { email, password } = loginData;

            // Find user by email
            const user = await User.findOne({ email }).select("+password");
            if (!user) {
                throw new AppError("Invalid email or password", 401);
            }

            // Check password
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                throw new AppError("Invalid email or password", 401);
            }

            // Generate token
            const token = this.generateToken(user);

            // Remove password from user object
            const userWithoutPassword = user.toJSON() as any;

            return {
                success: true,
                data: {
                    user: userWithoutPassword,
                    token,
                },
                message: "Login successful",
            };
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Login failed", 500);
        }
    }

    /**
     * User registration
     */
    static async register(userData: {
        email: string;
        password: string;
        name: string;
        role?: "admin" | "user";
    }): Promise<LoginResponse> {
        try {
            const { email, password, name, role = "user" } = userData;

            // Check if user already exists
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                throw new AppError("User with this email already exists", 400);
            }

            // Create new user
            const user = new User({
                email,
                password,
                name,
                role,
            });

            await user.save();

            // Generate token
            const token = this.generateToken(user);

            // Remove password from user object
            const userWithoutPassword = user.toJSON() as any;

            return {
                success: true,
                data: {
                    user: userWithoutPassword,
                    token,
                },
                message: "Registration successful",
            };
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            if (
                error instanceof Error &&
                error.message.includes("duplicate key")
            ) {
                throw new AppError("User with this email already exists", 400);
            }
            throw new AppError("Registration failed", 500);
        }
    }

    /**
     * Get user by ID
     */
    static async getUserById(userId: string): Promise<IUserDocument | null> {
        try {
            const user = await User.findById(userId);
            return user;
        } catch (error) {
            throw new AppError("Failed to fetch user", 500);
        }
    }

    /**
     * Update user profile
     */
    static async updateUser(
        userId: string,
        updateData: {
            name?: string;
            email?: string;
        }
    ): Promise<IUserDocument | null> {
        try {
            const user = await User.findByIdAndUpdate(userId, updateData, {
                new: true,
                runValidators: true,
            });

            if (!user) {
                throw new AppError("User not found", 404);
            }

            return user;
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to update user", 500);
        }
    }

    /**
     * Change user password
     */
    static async changePassword(
        userId: string,
        currentPassword: string,
        newPassword: string
    ): Promise<boolean> {
        try {
            const user = await User.findById(userId).select("+password");
            if (!user) {
                throw new AppError("User not found", 404);
            }

            // Verify current password
            const isCurrentPasswordValid = await user.comparePassword(
                currentPassword
            );
            if (!isCurrentPasswordValid) {
                throw new AppError("Current password is incorrect", 400);
            }

            // Update password
            user.password = newPassword;
            await user.save();

            return true;
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to change password", 500);
        }
    }

    /**
     * Delete user account
     */
    static async deleteUser(userId: string): Promise<boolean> {
        try {
            const result = await User.findByIdAndDelete(userId);
            return result !== null;
        } catch (error) {
            throw new AppError("Failed to delete user", 500);
        }
    }

    /**
     * Get all users (admin only)
     */
    static async getAllUsers(page: number = 1, limit: number = 10) {
        try {
            const skip = (page - 1) * limit;

            const [users, total] = await Promise.all([
                User.find()
                    .select("-password")
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit),
                User.countDocuments(),
            ]);

            const totalPages = Math.ceil(total / limit);

            return {
                users,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1,
                },
            };
        } catch (error) {
            throw new AppError("Failed to fetch users", 500);
        }
    }

    /**
     * Refresh token
     */
    static async refreshToken(userId: string): Promise<{ token: string }> {
        try {
            const user = await User.findById(userId);
            if (!user) {
                throw new AppError("User not found", 404);
            }

            const token = this.generateToken(user);

            return { token };
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to refresh token", 500);
        }
    }

    /**
     * Update user role (admin only)
     */
    static async updateUserRole(
        userId: string,
        role: "admin" | "user"
    ): Promise<IUserDocument | null> {
        try {
            const user = await User.findByIdAndUpdate(
                userId,
                { role },
                { new: true, runValidators: true }
            );

            if (!user) {
                throw new AppError("User not found", 404);
            }

            return user;
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to update user role", 500);
        }
    }
}
