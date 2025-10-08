/**
 * Test MongoDB Connection Script
 * This script tests the MongoDB connection and displays connection status
 */

const mongoose = require("mongoose");
require("dotenv").config();

const config = {
  mongodbUri:
    process.env.MONGODB_URI || "mongodb://localhost:27017/revenue_dashboard",
  timeout: 5000,
};

async function testConnection() {
  console.log("🧪 Testing MongoDB Connection...");
  console.log("================================");
  console.log(`URI: ${config.mongodbUri}`);
  console.log(`Timeout: ${config.timeout}ms`);
  console.log("");

  try {
    // Connect to MongoDB
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: config.timeout,
      bufferCommands: false,
    });

    console.log("✅ MongoDB connection successful!");
    console.log("");

    // Get connection info
    const connection = mongoose.connection;
    console.log("📊 Connection Details:");
    console.log(`   Host: ${connection.host}`);
    console.log(`   Port: ${connection.port}`);
    console.log(`   Database: ${connection.name}`);
    console.log(`   Ready State: ${connection.readyState}`);
    console.log("");

    // Test database operations
    console.log("🔍 Testing Database Operations...");

    // Check if collections exist
    const collections = await connection.db.listCollections().toArray();
    console.log(`   Collections found: ${collections.length}`);

    if (collections.length > 0) {
      console.log("   Collection names:");
      collections.forEach((col) => {
        console.log(`     - ${col.name}`);
      });
    } else {
      console.log("   No collections found (database is empty)");
    }
    console.log("");

    // Test basic operations
    const testCollection = connection.db.collection("test");
    const testDoc = { test: true, timestamp: new Date() };

    // Insert test document
    await testCollection.insertOne(testDoc);
    console.log("✅ Insert operation successful");

    // Find test document
    const foundDoc = await testCollection.findOne({ test: true });
    console.log("✅ Find operation successful");

    // Delete test document
    await testCollection.deleteOne({ test: true });
    console.log("✅ Delete operation successful");

    console.log("");
    console.log("🎉 All database operations successful!");
  } catch (error) {
    console.log("❌ MongoDB connection failed!");
    console.log("");
    console.log("Error Details:");
    console.log(`   Type: ${error.name}`);
    console.log(`   Message: ${error.message}`);
    console.log("");

    if (error.message.includes("ECONNREFUSED")) {
      console.log("💡 Troubleshooting:");
      console.log("   - Make sure MongoDB is running");
      console.log("   - Check if port 27017 is accessible");
      console.log("   - Verify MongoDB service is started");
    } else if (error.message.includes("authentication failed")) {
      console.log("💡 Troubleshooting:");
      console.log("   - Check username and password in connection string");
      console.log("   - Verify database user has proper permissions");
      console.log("   - Check authSource parameter");
    } else if (error.message.includes("timeout")) {
      console.log("💡 Troubleshooting:");
      console.log("   - Check network connectivity");
      console.log("   - Verify MongoDB is accessible from this machine");
      console.log("   - Check firewall settings");
    }

    process.exit(1);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log("");
    console.log("🔌 Connection closed");
  }
}

// Run the test
testConnection().catch(console.error);
