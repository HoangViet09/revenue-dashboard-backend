/**
 * Application configuration
 */

import dotenv from "dotenv";

// Load environment variables
dotenv.config();

interface Config {
  server: {
    port: number;
    nodeEnv: string;
    apiBaseUrl: string;
  };
  database: {
    mongodbUri: string;
    mongodbTestUri: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  cors: {
    origin: string;
  };
}

const config: Config = {
  server: {
    port: parseInt(process.env.PORT || "3001", 10),
    nodeEnv: process.env.NODE_ENV || "development",
    apiBaseUrl: process.env.API_BASE_URL || "http://localhost:3001/api",
  },
  database: {
    mongodbUri:
      process.env.MONGODB_URI || "mongodb://localhost:27017/revenue_dashboard",
    mongodbTestUri:
      process.env.MONGODB_TEST_URI ||
      "mongodb://localhost:27017/revenue_dashboard_test",
  },
  jwt: {
    secret:
      process.env.JWT_SECRET ||
      "your-super-secret-jwt-key-change-this-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  },
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  },
};

// Validate required environment variables
const requiredEnvVars = ["JWT_SECRET"];

const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error("❌ Missing required environment variables:", missingEnvVars);
  process.exit(1);
}

export { config };




