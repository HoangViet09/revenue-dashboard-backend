/**
 * Data formatting utilities
 */

import {
  WeekData,
  DailyRevenueData,
  WeeklySummary,
  EventImpact,
} from "../types";
import { DateUtils } from "./dateUtils";
import { IRevenueDataDocument } from "../models/RevenueData";
import { IEventDocument } from "../models/Event";

export class DataFormatter {
  /**
   * Format revenue data for API response
   */
  static formatWeekData(
    revenueData: IRevenueDataDocument[],
    events: IEventDocument[] = []
  ): WeekData {
    if (revenueData.length === 0) {
      throw new Error("No revenue data found for the specified period");
    }

    // Sort revenue data by date
    const sortedRevenueData = revenueData.sort(
      (a, b) => a.date.getTime() - b.date.getTime()
    );

    // Get week start and end dates
    const weekStart = DateUtils.getWeekStart(sortedRevenueData[0].date);
    const weekEnd = DateUtils.getWeekEnd(sortedRevenueData[0].date);

    // Create a map of events by date for quick lookup
    const eventsByDate = new Map<string, EventImpact[]>();
    events.forEach((event) => {
      const dateKey = DateUtils.formatDateISO(event.date);
      if (!eventsByDate.has(dateKey)) {
        eventsByDate.set(dateKey, []);
      }
      eventsByDate.get(dateKey)!.push({
        type: event.type,
        impact: event.impact,
        description: event.description,
      });
    });

    // Format daily data
    const dailyData: DailyRevenueData[] = sortedRevenueData.map((revenue) => {
      const dateKey = DateUtils.formatDateISO(revenue.date);
      const dayEvents = eventsByDate.get(dateKey) || [];

      return {
        date: DateUtils.formatDateISO(revenue.date),
        dayOfWeek: DateUtils.getDayOfWeek(revenue.date),
        posRevenue: revenue.posRevenue,
        eatclubRevenue: revenue.eatclubRevenue,
        labourCosts: revenue.labourCosts,
        covers: revenue.covers,
        events: dayEvents.length > 0 ? dayEvents : undefined,
      };
    });

    // Calculate summary
    const summary = this.calculateWeeklySummary(dailyData);

    return {
      weekStart: DateUtils.formatDateISO(weekStart),
      weekEnd: DateUtils.formatDateISO(weekEnd),
      dailyData,
      summary,
    };
  }

  /**
   * Calculate weekly summary from daily data
   */
  static calculateWeeklySummary(dailyData: DailyRevenueData[]): WeeklySummary {
    const totalRevenue = dailyData.reduce((sum, day) => {
      return sum + day.posRevenue + day.eatclubRevenue;
    }, 0);

    const totalCovers = dailyData.reduce((sum, day) => {
      return sum + day.covers;
    }, 0);

    const averagePerDay =
      dailyData.length > 0 ? totalRevenue / dailyData.length : 0;

    return {
      totalRevenue: Math.round(totalRevenue),
      averagePerDay: Math.round(averagePerDay),
      totalCovers,
    };
  }

  /**
   * Format single day revenue data
   */
  static formatDailyRevenueData(
    revenue: IRevenueDataDocument,
    events: IEventDocument[] = []
  ): DailyRevenueData {
    const dayEvents: EventImpact[] = events.map((event) => ({
      type: event.type,
      impact: event.impact,
      description: event.description,
    }));

    return {
      date: DateUtils.formatDateISO(revenue.date),
      dayOfWeek: DateUtils.getDayOfWeek(revenue.date),
      posRevenue: revenue.posRevenue,
      eatclubRevenue: revenue.eatclubRevenue,
      labourCosts: revenue.labourCosts,
      covers: revenue.covers,
      events: dayEvents.length > 0 ? dayEvents : undefined,
    };
  }

  /**
   * Format events for API response
   */
  static formatEvents(events: IEventDocument[]): EventImpact[] {
    return events.map((event) => ({
      type: event.type,
      impact: event.impact,
      description: event.description,
    }));
  }

  /**
   * Calculate percentage change between two values
   */
  static calculatePercentageChange(current: number, previous: number): number {
    if (previous === 0) {
      return current > 0 ? 100 : 0;
    }
    return ((current - previous) / previous) * 100;
  }

  /**
   * Format currency values
   */
  static formatCurrency(amount: number, currency: string = "USD"): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Format number with commas
   */
  static formatNumber(num: number): string {
    return new Intl.NumberFormat("en-US").format(num);
  }

  /**
   * Round to specified decimal places
   */
  static roundToDecimals(num: number, decimals: number = 2): number {
    return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
  }

  /**
   * Calculate growth rate
   */
  static calculateGrowthRate(
    current: number,
    previous: number
  ): {
    percentage: number;
    isPositive: boolean;
    isNegative: boolean;
  } {
    const percentage = this.calculatePercentageChange(current, previous);
    return {
      percentage: this.roundToDecimals(percentage, 1),
      isPositive: percentage > 0,
      isNegative: percentage < 0,
    };
  }

  /**
   * Generate comparison data between two periods
   */
  static generateComparisonData(
    current: WeeklySummary,
    previous: WeeklySummary
  ) {
    return {
      totalRevenue: {
        current: current.totalRevenue,
        previous: previous.totalRevenue,
        changePercent: this.calculatePercentageChange(
          current.totalRevenue,
          previous.totalRevenue
        ),
      },
      averagePerDay: {
        current: current.averagePerDay,
        previous: previous.averagePerDay,
        changePercent: this.calculatePercentageChange(
          current.averagePerDay,
          previous.averagePerDay
        ),
      },
      totalCovers: {
        current: current.totalCovers,
        previous: previous.totalCovers,
        changePercent: this.calculatePercentageChange(
          current.totalCovers,
          previous.totalCovers
        ),
      },
    };
  }

  /**
   * Validate and sanitize revenue data
   */
  static sanitizeRevenueData(data: any): Partial<IRevenueDataDocument> {
    const sanitized: Partial<IRevenueDataDocument> = {};

    if (data.date) {
      sanitized.date = new Date(data.date);
    }

    if (typeof data.posRevenue === "number" && data.posRevenue >= 0) {
      sanitized.posRevenue = data.posRevenue;
    }

    if (typeof data.eatclubRevenue === "number" && data.eatclubRevenue >= 0) {
      sanitized.eatclubRevenue = data.eatclubRevenue;
    }

    if (typeof data.labourCosts === "number" && data.labourCosts >= 0) {
      sanitized.labourCosts = data.labourCosts;
    }

    if (typeof data.covers === "number" && data.covers >= 0) {
      sanitized.covers = data.covers;
    }

    return sanitized;
  }

  /**
   * Validate and sanitize event data
   */
  static sanitizeEventData(data: any): Partial<IEventDocument> {
    const sanitized: Partial<IEventDocument> = {};

    if (data.date) {
      sanitized.date = new Date(data.date);
    }

    if (data.type === "positive" || data.type === "negative") {
      sanitized.type = data.type;
    }

    if (
      typeof data.impact === "number" &&
      data.impact >= -100 &&
      data.impact <= 100
    ) {
      sanitized.impact = data.impact;
    }

    if (
      typeof data.description === "string" &&
      data.description.length <= 500
    ) {
      sanitized.description = data.description.trim();
    }

    return sanitized;
  }
}




