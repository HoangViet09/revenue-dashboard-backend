/**
 * Seed data script for development and testing
 */

import dotenv from "dotenv";
import { database } from "../config/database";
import { RevenueData } from "../models/RevenueData";
import { Event } from "../models/Event";
import { User } from "../models/User";
import { DateUtils } from "../utils/dateUtils";

// Load environment variables
dotenv.config();

// Sample revenue data generator
const generateRevenueData = (startDate: Date, days: number) => {
  const data = [];

  for (let i = 0; i < days; i++) {
    const date = DateUtils.addDays(startDate, i);
    const dayOfWeek = date.getDay();

    // Generate realistic revenue data based on day of week
    let basePosRevenue = 1500;
    let baseEatclubRevenue = 200;
    let baseLabourCosts = 500;
    let baseCovers = 80;

    // Weekend boost
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      basePosRevenue *= 1.3;
      baseEatclubRevenue *= 1.2;
      baseLabourCosts *= 1.1;
      baseCovers *= 1.4;
    }

    // Add some randomness
    const posRevenue = Math.round(basePosRevenue + (Math.random() - 0.5) * 400);
    const eatclubRevenue = Math.round(
      baseEatclubRevenue + (Math.random() - 0.5) * 100
    );
    const labourCosts = Math.round(
      baseLabourCosts + (Math.random() - 0.5) * 100
    );
    const covers = Math.round(baseCovers + (Math.random() - 0.5) * 20);

    data.push({
      date: DateUtils.getStartOfDay(date),
      posRevenue: Math.max(0, posRevenue),
      eatclubRevenue: Math.max(0, eatclubRevenue),
      labourCosts: Math.max(0, labourCosts),
      covers: Math.max(0, covers),
    });
  }

  return data;
};

// Sample events generator
const generateEvents = (startDate: Date, days: number) => {
  const events = [];
  const eventTypes = ["positive", "negative"];
  const eventDescriptions = {
    positive: [
      "Special promotion day",
      "Holiday celebration",
      "Local event boost",
      "Marketing campaign success",
      "Good weather day",
    ],
    negative: [
      "Bad weather impact",
      "Competitor opening nearby",
      "Staff shortage",
      "Equipment malfunction",
      "Road construction nearby",
    ],
  };

  for (let i = 0; i < days; i++) {
    const date = DateUtils.addDays(startDate, i);

    // 20% chance of having an event on any given day
    if (Math.random() < 0.2) {
      const type = eventTypes[Math.floor(Math.random() * eventTypes.length)];
      const descriptions =
        eventDescriptions[type as keyof typeof eventDescriptions];
      const description =
        descriptions[Math.floor(Math.random() * descriptions.length)];
      const impact =
        type === "positive"
          ? Math.random() * 30 + 5 // 5-35% positive impact
          : -(Math.random() * 25 + 5); // -5 to -30% negative impact

      events.push({
        date: DateUtils.getStartOfDay(date),
        type,
        impact: Math.round(impact * 10) / 10, // Round to 1 decimal
        description,
      });
    }
  }

  return events;
};

// Sample users
const sampleUsers = [
  {
    email: "admin@revenue-dashboard.com",
    password: "admin123",
    name: "Admin User",
    role: "admin",
  },
  {
    email: "user@revenue-dashboard.com",
    password: "user123",
    name: "Regular User",
    role: "user",
  },
  {
    email: "manager@revenue-dashboard.com",
    password: "manager123",
    name: "Manager User",
    role: "user",
  },
];

const seedDatabase = async () => {
  try {
    console.log("🌱 Starting database seeding...");

    // Connect to database
    await database.connect();

    // Clear existing data
    console.log("🗑️  Clearing existing data...");
    await Promise.all([
      RevenueData.deleteMany({}),
      Event.deleteMany({}),
      User.deleteMany({}),
    ]);

    // Generate data for the last 3 months
    const endDate = new Date();
    const startDate = DateUtils.subtractDays(endDate, 90);
    const days = DateUtils.getDaysDifference(startDate, endDate);

    console.log(`📊 Generating revenue data for ${days} days...`);
    const revenueData = generateRevenueData(startDate, days);
    await RevenueData.insertMany(revenueData);

    console.log("🎉 Generating events...");
    const events = generateEvents(startDate, days);
    if (events.length > 0) {
      await Event.insertMany(events);
    }

    console.log("👥 Creating sample users...");
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
    }

    console.log("✅ Database seeding completed successfully!");
    console.log(`📈 Created ${revenueData.length} revenue records`);
    console.log(`🎯 Created ${events.length} events`);
    console.log(`👤 Created ${sampleUsers.length} users`);

    console.log("\n🔑 Sample login credentials:");
    console.log("Admin: admin@revenue-dashboard.com / admin123");
    console.log("User: user@revenue-dashboard.com / user123");
    console.log("Manager: manager@revenue-dashboard.com / manager123");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  } finally {
    await database.disconnect();
    process.exit(0);
  }
};

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase();
}

export { seedDatabase };




