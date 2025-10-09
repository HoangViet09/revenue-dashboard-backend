/**
 * Revenue service - Business logic for revenue data operations
 */

import { RevenueData, IRevenueDataDocument } from "../models/RevenueData";
import { Event, IEventDocument } from "../models/Event";
import { WeekData, DailyRevenueData } from "../types";
import { DateUtils } from "../utils/dateUtils";
import { DataFormatter } from "../utils/dataFormatter";
import { AppError } from "../middleware/errorHandler";

export class RevenueService {
    /**
     * Get current week revenue data
     */
    static async getCurrentWeekData(): Promise<WeekData> {
        try {
            const weekStart = DateUtils.getWeekStart();
            const weekEnd = DateUtils.getWeekEnd();

            const [revenueData, events] = await Promise.all([
                RevenueData.findByDateRange(weekStart, weekEnd),
                Event.findByDateRange(weekStart, weekEnd),
            ]);

            return DataFormatter.formatWeekData(revenueData, events);
        } catch (error) {
            throw new AppError("Failed to fetch current week data", 500);
        }
    }

    /**
     * Get previous week revenue data
     */
    static async getPreviousWeekData(): Promise<WeekData> {
        try {
            const weekStart = DateUtils.getPreviousWeekStart();
            const weekEnd = DateUtils.getPreviousWeekEnd();

            const [revenueData, events] = await Promise.all([
                RevenueData.findByDateRange(weekStart, weekEnd),
                Event.findByDateRange(weekStart, weekEnd),
            ]);

            return DataFormatter.formatWeekData(revenueData, events);
        } catch (error) {
            throw new AppError("Failed to fetch previous week data", 500);
        }
    }

    /**
     * Get revenue data for a specific week
     */
    static async getWeekData(
        weekStart: Date,
        weekEnd: Date
    ): Promise<WeekData> {
        try {
            const [revenueData, events] = await Promise.all([
                RevenueData.findByDateRange(weekStart, weekEnd),
                Event.findByDateRange(weekStart, weekEnd),
            ]);

            return DataFormatter.formatWeekData(revenueData, events);
        } catch (error) {
            throw new AppError("Failed to fetch week data", 500);
        }
    }

    /**
     * Get revenue data by date range
     */
    static async getRevenueDataByDateRange(
        startDate: Date,
        endDate: Date
    ): Promise<WeekData> {
        try {
            // Validate date range
            if (startDate >= endDate) {
                throw new AppError("Start date must be before end date", 400);
            }

            const daysDifference = DateUtils.getDaysDifference(
                startDate,
                endDate
            );
            if (daysDifference > 365) {
                throw new AppError("Date range cannot exceed 365 days", 400);
            }

            const [revenueData, events] = await Promise.all([
                RevenueData.findByDateRange(startDate, endDate),
                Event.findByDateRange(startDate, endDate),
            ]);

            return DataFormatter.formatWeekData(revenueData, events);
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to fetch revenue data", 500);
        }
    }

    /**
     * Get revenue data for a specific date
     */
    static async getRevenueDataByDate(
        date: Date
    ): Promise<DailyRevenueData | null> {
        try {
            const startOfDay = DateUtils.getStartOfDay(date);
            const endOfDay = DateUtils.getEndOfDay(date);

            const [revenueData, events] = await Promise.all([
                RevenueData.findOne({
                    date: { $gte: startOfDay, $lte: endOfDay },
                }),
                Event.findByDate(date),
            ]);

            if (!revenueData) {
                return null;
            }

            return DataFormatter.formatDailyRevenueData(revenueData, events);
        } catch (error) {
            throw new AppError("Failed to fetch revenue data for date", 500);
        }
    }

    /**
     * Create or update revenue data for a specific date
     */
    static async upsertRevenueData(
        date: Date,
        data: Partial<IRevenueDataDocument>
    ): Promise<IRevenueDataDocument> {
        try {
            const startOfDay = DateUtils.getStartOfDay(date);
            const endOfDay = DateUtils.getEndOfDay(date);

            const sanitizedData = DataFormatter.sanitizeRevenueData(data);
            sanitizedData.date = startOfDay;

            const revenueData = await RevenueData.findOneAndUpdate(
                { date: { $gte: startOfDay, $lte: endOfDay } },
                sanitizedData,
                { upsert: true, new: true, runValidators: true }
            );

            return revenueData;
        } catch (error) {
            throw new AppError("Failed to save revenue data", 500);
        }
    }

    /**
     * Delete revenue data for a specific date
     */
    static async deleteRevenueData(date: Date): Promise<boolean> {
        try {
            const startOfDay = DateUtils.getStartOfDay(date);
            const endOfDay = DateUtils.getEndOfDay(date);

            const result = await RevenueData.deleteOne({
                date: { $gte: startOfDay, $lte: endOfDay },
            });

            return result.deletedCount > 0;
        } catch (error) {
            throw new AppError("Failed to delete revenue data", 500);
        }
    }

    /**
     * Get revenue statistics for a date range
     */
    static async getRevenueStatistics(startDate: Date, endDate: Date) {
        try {
            const revenueData = await RevenueData.findByDateRange(
                startDate,
                endDate
            );

            if (revenueData.length === 0) {
                return {
                    totalRevenue: 0,
                    averagePerDay: 0,
                    totalCovers: 0,
                    totalDays: 0,
                    highestDay: null,
                    lowestDay: null,
                };
            }

            const totalRevenue = revenueData.reduce(
                (sum: number, day: IRevenueDataDocument) => {
                    return sum + day.posRevenue + day.eatclubRevenue;
                },
                0
            );

            const totalCovers = revenueData.reduce(
                (sum: number, day: IRevenueDataDocument) => sum + day.covers,
                0
            );
            const averagePerDay = totalRevenue / revenueData.length;

            const highestDay = revenueData.reduce(
                (max: IRevenueDataDocument, day: IRevenueDataDocument) => {
                    const dayTotal = day.posRevenue + day.eatclubRevenue;
                    const maxTotal = max.posRevenue + max.eatclubRevenue;
                    return dayTotal > maxTotal ? day : max;
                }
            );

            const lowestDay = revenueData.reduce(
                (min: IRevenueDataDocument, day: IRevenueDataDocument) => {
                    const dayTotal = day.posRevenue + day.eatclubRevenue;
                    const minTotal = min.posRevenue + min.eatclubRevenue;
                    return dayTotal < minTotal ? day : min;
                }
            );

            return {
                totalRevenue: Math.round(totalRevenue),
                averagePerDay: Math.round(averagePerDay),
                totalCovers,
                totalDays: revenueData.length,
                highestDay: {
                    date: DateUtils.formatDateISO(highestDay.date),
                    revenue: highestDay.posRevenue + highestDay.eatclubRevenue,
                },
                lowestDay: {
                    date: DateUtils.formatDateISO(lowestDay.date),
                    revenue: lowestDay.posRevenue + lowestDay.eatclubRevenue,
                },
            };
        } catch (error) {
            throw new AppError("Failed to calculate revenue statistics", 500);
        }
    }

    /**
     * Get revenue trends (daily changes)
     */
    static async getRevenueTrends(startDate: Date, endDate: Date) {
        try {
            const revenueData = await RevenueData.findByDateRange(
                startDate,
                endDate
            );

            if (revenueData.length < 2) {
                return [];
            }

            const sortedData = revenueData.sort(
                (a: IRevenueDataDocument, b: IRevenueDataDocument) =>
                    a.date.getTime() - b.date.getTime()
            );
            const trends = [];

            for (let i = 1; i < sortedData.length; i++) {
                const current = sortedData[i];
                const previous = sortedData[i - 1];

                const currentTotal =
                    current.posRevenue + current.eatclubRevenue;
                const previousTotal =
                    previous.posRevenue + previous.eatclubRevenue;

                const change = currentTotal - previousTotal;
                const changePercent = DataFormatter.calculatePercentageChange(
                    currentTotal,
                    previousTotal
                );

                trends.push({
                    date: DateUtils.formatDateISO(current.date),
                    dayOfWeek: DateUtils.getDayOfWeek(current.date),
                    currentRevenue: currentTotal,
                    previousRevenue: previousTotal,
                    change,
                    changePercent: DataFormatter.roundToDecimals(
                        changePercent,
                        1
                    ),
                    isPositive: change > 0,
                    isNegative: change < 0,
                });
            }

            return trends;
        } catch (error) {
            throw new AppError("Failed to calculate revenue trends", 500);
        }
    }

    /**
     * Get all revenue data with pagination (admin only)
     */
    static async getAllRevenueData(
        page: number = 1,
        limit: number = 50,
        sortBy: string = "date",
        sortOrder: "asc" | "desc" = "desc"
    ) {
        try {
            const skip = (page - 1) * limit;
            const sort: any = {};
            sort[sortBy] = sortOrder === "asc" ? 1 : -1;

            const [data, total] = await Promise.all([
                RevenueData.find().sort(sort).skip(skip).limit(limit),
                RevenueData.countDocuments(),
            ]);

            const totalPages = Math.ceil(total / limit);

            return {
                data,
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
            throw new AppError("Failed to fetch revenue data", 500);
        }
    }

    /**
     * Bulk upsert revenue data (admin only)
     */
    static async bulkUpsertRevenueData(records: any[]) {
        try {
            const results = [];

            for (const record of records) {
                const { date, ...revenueData } = record;
                const targetDate = DateUtils.parseDate(date);

                const result = await this.upsertRevenueData(
                    targetDate,
                    revenueData
                );
                results.push(result);
            }

            return results;
        } catch (error) {
            throw new AppError("Failed to bulk upsert revenue data", 500);
        }
    }

    /**
     * Bulk delete revenue data (admin only)
     */
    static async bulkDeleteRevenueData(dates: string[]) {
        try {
            const parsedDates = dates.map((date) => DateUtils.parseDate(date));

            const result = await RevenueData.deleteMany({
                date: { $in: parsedDates },
            });

            return {
                deletedCount: result.deletedCount,
                dates: parsedDates,
            };
        } catch (error) {
            throw new AppError("Failed to bulk delete revenue data", 500);
        }
    }

    /**
     * Get revenue analytics (admin only)
     */
    static async getRevenueAnalytics(startDate: Date, endDate: Date) {
        try {
            const [revenueData, statistics, trends] = await Promise.all([
                RevenueData.findByDateRange(startDate, endDate),
                this.getRevenueStatistics(startDate, endDate),
                this.getRevenueTrends(startDate, endDate),
            ]);

            // Calculate additional analytics
            const totalRevenue = revenueData.reduce(
                (sum, day) => sum + day.posRevenue + day.eatclubRevenue,
                0
            );
            const totalLabourCosts = revenueData.reduce(
                (sum, day) => sum + day.labourCosts,
                0
            );
            const totalCovers = revenueData.reduce(
                (sum, day) => sum + day.covers,
                0
            );
            const totalPosRevenue = revenueData.reduce(
                (sum, day) => sum + day.posRevenue,
                0
            );
            const totalEatclubRevenue = revenueData.reduce(
                (sum, day) => sum + day.eatclubRevenue,
                0
            );

            const dailyAverages = {
                posRevenue:
                    revenueData.length > 0
                        ? totalPosRevenue / revenueData.length
                        : 0,
                eatclubRevenue:
                    revenueData.length > 0
                        ? totalEatclubRevenue / revenueData.length
                        : 0,
                labourCosts:
                    revenueData.length > 0
                        ? totalLabourCosts / revenueData.length
                        : 0,
                covers:
                    revenueData.length > 0
                        ? totalCovers / revenueData.length
                        : 0,
                totalRevenue:
                    revenueData.length > 0
                        ? totalRevenue / revenueData.length
                        : 0,
                netRevenue:
                    revenueData.length > 0
                        ? (totalRevenue - totalLabourCosts) / revenueData.length
                        : 0,
            };

            const performanceMetrics = {
                bestDay: revenueData.reduce((best, current) =>
                    current.posRevenue + current.eatclubRevenue >
                    best.posRevenue + best.eatclubRevenue
                        ? current
                        : best
                ),
                worstDay: revenueData.reduce((worst, current) =>
                    current.posRevenue + current.eatclubRevenue <
                    worst.posRevenue + worst.eatclubRevenue
                        ? current
                        : worst
                ),
                totalDays: revenueData.length,
                daysWithData: revenueData.filter(
                    (d) => d.posRevenue > 0 || d.eatclubRevenue > 0
                ).length,
            };

            return {
                summary: statistics,
                dailyAverages,
                performanceMetrics,
                trends: trends.slice(-7), // Last 7 days of trends
                period: {
                    startDate: DateUtils.formatDateISO(startDate),
                    endDate: DateUtils.formatDateISO(endDate),
                    days: Math.ceil(
                        (endDate.getTime() - startDate.getTime()) /
                            (1000 * 60 * 60 * 24)
                    ),
                },
            };
        } catch (error) {
            throw new AppError("Failed to get revenue analytics", 500);
        }
    }
}
