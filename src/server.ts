/**
 * Main server file
 */

import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import { config } from "./config/config";
import { database } from "./config/database";
import routes from "./routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

class Server {
  private app: express.Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = config.server.port;
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(helmet());

    // CORS configuration
    this.app.use(
      cors({
        origin: config.cors.origin,
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
      })
    );

    // Rate limiting
    const limiter = rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.maxRequests,
      message: {
        success: false,
        error: "Too Many Requests",
        message: "Too many requests from this IP, please try again later.",
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
    this.app.use("/api/", limiter);

    // Compression middleware
    this.app.use(compression());

    // Logging middleware
    if (config.server.nodeEnv === "development") {
      this.app.use(morgan("dev"));
    } else {
      this.app.use(morgan("combined"));
    }

    // Body parsing middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Trust proxy (for rate limiting behind reverse proxy)
    this.app.set("trust proxy", 1);
  }

  private initializeRoutes(): void {
    // Health check endpoint
    this.app.get("/", (req, res) => {
      res.json({
        success: true,
        message: "Revenue Dashboard API",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        environment: config.server.nodeEnv,
      });
    });

    // API routes
    this.app.use("/api", routes);

    // 404 handler for undefined routes
    this.app.use("*", notFoundHandler);
  }

  private initializeErrorHandling(): void {
    // Global error handler
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Connect to database
      await database.connect();

      // Start server
      this.app.listen(this.port, () => {
        console.log("🚀 Server started successfully!");
        console.log(`📍 Server running on port ${this.port}`);
        console.log(`🌍 Environment: ${config.server.nodeEnv}`);
        console.log(`🔗 API Base URL: ${config.server.apiBaseUrl}`);
        console.log(`📊 Health check: http://localhost:${this.port}/`);
        console.log(
          `📚 API Documentation: http://localhost:${this.port}/api/health`
        );

        if (config.server.nodeEnv === "development") {
          console.log("\n🔑 Sample login credentials:");
          console.log("Admin: admin@revenue-dashboard.com / admin123");
          console.log("User: user@revenue-dashboard.com / user123");
          console.log("\n💡 To seed the database, run: npm run seed");
        }
      });

      // Graceful shutdown
      process.on("SIGTERM", this.shutdown);
      process.on("SIGINT", this.shutdown);
    } catch (error) {
      console.error("❌ Failed to start server:", error);
      process.exit(1);
    }
  }

  private shutdown = async (): Promise<void> => {
    console.log("\n🛑 Shutting down server...");

    try {
      await database.disconnect();
      console.log("✅ Server shutdown completed");
      process.exit(0);
    } catch (error) {
      console.error("❌ Error during shutdown:", error);
      process.exit(1);
    }
  };
}

// Create and start server
const server = new Server();
server.start().catch((error) => {
  console.error("❌ Server startup failed:", error);
  process.exit(1);
});

export default server;


