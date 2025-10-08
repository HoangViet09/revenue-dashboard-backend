/**
 * TypeScript interfaces and types for Revenue Dashboard Backend
 */

// Event impact types for chart indicators
export type EventImpactType = "positive" | "negative";

// Event data structure
export interface EventImpact {
  type: EventImpactType;
  impact: number; // Impact percentage or amount
  description?: string;
}

// Daily revenue data structure
export interface DailyRevenueData {
  date: string; // ISO date string (YYYY-MM-DD)
  dayOfWeek: string; // Mon, Tue, Wed, etc.
  posRevenue: number; // Point of Sale revenue
  eatclubRevenue: number; // Eatclub platform revenue
  labourCosts: number; // Labor costs
  covers: number; // Number of customers served
  events?: EventImpact[]; // Optional event impacts for the day
}

// Weekly summary data for KPI cards
export interface WeeklySummary {
  totalRevenue: number;
  averagePerDay: number;
  totalCovers: number;
}

// Complete week data structure
export interface WeekData {
  weekStart: string; // ISO date string for Monday
  weekEnd: string; // ISO date string for Sunday
  dailyData: DailyRevenueData[];
  summary: WeeklySummary;
}

// API response structures
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface CurrentWeekResponse {
  success: boolean;
  data: WeekData;
  message?: string;
}

export interface PreviousWeekResponse {
  success: boolean;
  data: WeekData;
  message?: string;
}

export interface DashboardDataResponse {
  success: boolean;
  data: {
    currentWeek: WeekData;
    previousWeek: WeekData;
  };
  message?: string;
}

// Database models interfaces
export interface IRevenueData {
  _id?: string;
  date: Date;
  posRevenue: number;
  eatclubRevenue: number;
  labourCosts: number;
  covers: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IEvent {
  _id?: string;
  date: Date;
  type: EventImpactType;
  impact: number;
  description?: string;
  createdAt?: Date;
}

// User authentication interfaces
export interface IUser {
  _id?: string;
  email: string;
  password: string;
  name: string;
  role: "admin" | "user";
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  data?: {
    user: Omit<IUser, "password">;
    token: string;
  };
  message?: string;
}

// JWT payload interface
export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// Request/Response types for routes
export interface DateRangeQuery {
  startDate: string;
  endDate: string;
}

export interface AuthenticatedRequest {
  user?: Omit<IUser, "password">;
  headers: any;
  params: any;
  query: any;
  body: any;
  method: string;
  url: string;
  originalUrl: string;
  ip: string;
  get: (name: string) => string | undefined;
}

// Error types
export interface ApiError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

// Validation types
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

// Pagination types
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
