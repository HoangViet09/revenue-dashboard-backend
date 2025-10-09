/**
 * Event service - Business logic for event operations
 */

import { Event, IEventDocument } from "../models/Event";
import { EventImpact, EventImpactType } from "../types";
import { DateUtils } from "../utils/dateUtils";
import { DataFormatter } from "../utils/dataFormatter";
import { AppError } from "../middleware/errorHandler";

export class EventService {
    /**
     * Get events for a specific date
     */
    static async getEventsByDate(date: Date): Promise<EventImpact[]> {
        try {
            const events = await Event.findByDate(date);
            return DataFormatter.formatEvents(events);
        } catch (error) {
            throw new AppError("Failed to fetch events for date", 500);
        }
    }

    /**
     * Get events for a date range
     */
    static async getEventsByDateRange(
        startDate: Date,
        endDate: Date
    ): Promise<EventImpact[]> {
        try {
            const events = await Event.findByDateRange(startDate, endDate);
            return DataFormatter.formatEvents(events);
        } catch (error) {
            throw new AppError("Failed to fetch events for date range", 500);
        }
    }

    /**
     * Get events by type
     */
    static async getEventsByType(
        type: EventImpactType
    ): Promise<EventImpact[]> {
        try {
            const events = await Event.findByType(type);
            return DataFormatter.formatEvents(events);
        } catch (error) {
            throw new AppError("Failed to fetch events by type", 500);
        }
    }

    /**
     * Create a new event
     */
    static async createEvent(
        data: Partial<IEventDocument>
    ): Promise<IEventDocument> {
        try {
            const sanitizedData = DataFormatter.sanitizeEventData(data);

            if (
                !sanitizedData.date ||
                !sanitizedData.type ||
                sanitizedData.impact === undefined
            ) {
                throw new AppError(
                    "Missing required fields: date, type, and impact",
                    400
                );
            }

            const event = new Event(sanitizedData);
            await event.save();

            return event;
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to create event", 500);
        }
    }

    /**
     * Update an existing event
     */
    static async updateEvent(
        eventId: string,
        data: Partial<IEventDocument>
    ): Promise<IEventDocument | null> {
        try {
            const sanitizedData = DataFormatter.sanitizeEventData(data);

            const event = await Event.findByIdAndUpdate(
                eventId,
                sanitizedData,
                {
                    new: true,
                    runValidators: true,
                }
            );

            if (!event) {
                throw new AppError("Event not found", 404);
            }

            return event;
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError("Failed to update event", 500);
        }
    }

    /**
     * Delete an event
     */
    static async deleteEvent(eventId: string): Promise<boolean> {
        try {
            const result = await Event.findByIdAndDelete(eventId);
            return result !== null;
        } catch (error) {
            throw new AppError("Failed to delete event", 500);
        }
    }

    /**
     * Get event by ID
     */
    static async getEventById(eventId: string): Promise<IEventDocument | null> {
        try {
            const event = await Event.findById(eventId);
            return event;
        } catch (error) {
            throw new AppError("Failed to fetch event", 500);
        }
    }

    /**
     * Get events with pagination
     */
    static async getEventsPaginated(
        page: number = 1,
        limit: number = 10,
        sortBy: string = "date",
        sortOrder: "asc" | "desc" = "desc"
    ) {
        try {
            const skip = (page - 1) * limit;
            const sort: any = {};
            sort[sortBy] = sortOrder === "asc" ? 1 : -1;

            const [events, total] = await Promise.all([
                Event.find().sort(sort).skip(skip).limit(limit),
                Event.countDocuments(),
            ]);

            const totalPages = Math.ceil(total / limit);

            return {
                events: DataFormatter.formatEvents(events),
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
            throw new AppError("Failed to fetch paginated events", 500);
        }
    }

    /**
     * Get event statistics
     */
    static async getEventStatistics(startDate?: Date, endDate?: Date) {
        try {
            const filter: any = {};

            if (startDate && endDate) {
                filter.date = {
                    $gte: startDate,
                    $lte: endDate,
                };
            }

            const [totalEvents, positiveEvents, negativeEvents] =
                await Promise.all([
                    Event.countDocuments(filter),
                    Event.countDocuments({ ...filter, type: "positive" }),
                    Event.countDocuments({ ...filter, type: "negative" }),
                ]);

            const averageImpact = await Event.aggregate([
                { $match: filter },
                { $group: { _id: null, avgImpact: { $avg: "$impact" } } },
            ]);

            return {
                totalEvents,
                positiveEvents,
                negativeEvents,
                averageImpact:
                    averageImpact.length > 0
                        ? DataFormatter.roundToDecimals(
                              averageImpact[0].avgImpact,
                              2
                          )
                        : 0,
                positivePercentage:
                    totalEvents > 0
                        ? DataFormatter.roundToDecimals(
                              (positiveEvents / totalEvents) * 100,
                              1
                          )
                        : 0,
                negativePercentage:
                    totalEvents > 0
                        ? DataFormatter.roundToDecimals(
                              (negativeEvents / totalEvents) * 100,
                              1
                          )
                        : 0,
            };
        } catch (error) {
            throw new AppError("Failed to calculate event statistics", 500);
        }
    }

    /**
     * Get events grouped by month
     */
    static async getEventsByMonth(year: number) {
        try {
            const startDate = new Date(year, 0, 1);
            const endDate = new Date(year, 11, 31, 23, 59, 59, 999);

            const events = await Event.aggregate([
                {
                    $match: {
                        date: { $gte: startDate, $lte: endDate },
                    },
                },
                {
                    $group: {
                        _id: { $month: "$date" },
                        count: { $sum: 1 },
                        positiveCount: {
                            $sum: {
                                $cond: [{ $eq: ["$type", "positive"] }, 1, 0],
                            },
                        },
                        negativeCount: {
                            $sum: {
                                $cond: [{ $eq: ["$type", "negative"] }, 1, 0],
                            },
                        },
                        averageImpact: { $avg: "$impact" },
                    },
                },
                {
                    $sort: { _id: 1 },
                },
            ]);

            const monthNames = [
                "January",
                "February",
                "March",
                "April",
                "May",
                "June",
                "July",
                "August",
                "September",
                "October",
                "November",
                "December",
            ];

            return events.map((event) => ({
                month: monthNames[event._id - 1],
                monthNumber: event._id,
                count: event.count,
                positiveCount: event.positiveCount,
                negativeCount: event.negativeCount,
                averageImpact: DataFormatter.roundToDecimals(
                    event.averageImpact,
                    2
                ),
            }));
        } catch (error) {
            throw new AppError("Failed to fetch events by month", 500);
        }
    }

    /**
     * Bulk create events (admin only)
     */
    static async bulkCreateEvents(events: any[]) {
        try {
            const results = [];

            for (const eventData of events) {
                const event = await this.createEvent(eventData);
                results.push(event);
            }

            return results;
        } catch (error) {
            throw new AppError("Failed to bulk create events", 500);
        }
    }

    /**
     * Get event analytics (admin only)
     */
    static async getEventAnalytics(startDate: Date, endDate: Date) {
        try {
            const [events, statistics] = await Promise.all([
                Event.findByDateRange(startDate, endDate),
                this.getEventStatistics(startDate, endDate),
            ]);

            // Calculate additional analytics
            const impactDistribution = {
                high: events.filter((e) => Math.abs(e.impact) >= 50).length,
                medium: events.filter(
                    (e) => Math.abs(e.impact) >= 20 && Math.abs(e.impact) < 50
                ).length,
                low: events.filter((e) => Math.abs(e.impact) < 20).length,
            };

            const dailyEventCount = events.reduce((acc, event) => {
                const dateKey = DateUtils.formatDateISO(event.date);
                acc[dateKey] = (acc[dateKey] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            const mostActiveDay = Object.entries(dailyEventCount).reduce(
                (max, [date, count]) =>
                    count > max.count ? { date, count } : max,
                { date: "", count: 0 }
            );

            return {
                summary: statistics,
                impactDistribution,
                dailyEventCount,
                mostActiveDay,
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
            throw new AppError("Failed to get event analytics", 500);
        }
    }
}
