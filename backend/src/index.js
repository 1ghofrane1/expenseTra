/**
 * ── Expense Tracker Backend ──
 * Main entry point for the Express server.
 * Connects to PostgreSQL and exposes REST API + Prometheus metrics.
 */

// Load environment variables from .env file (for local development)
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

// Import our custom modules
const { connectDB } = require("./db");
const expenseRoutes = require("./routes/expenses");
const { metricsMiddleware, metricsEndpoint } = require("./metrics");

// ── Create Express App ──
const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──
// Enable CORS so the frontend can call the backend from a different origin
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// Log every HTTP request to the console (helpful for debugging)
app.use(morgan("combined"));

// Track Prometheus metrics for every request
app.use(metricsMiddleware);

// ── Routes ──

// Health check endpoint – used by Kubernetes probes and monitoring
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Prometheus metrics endpoint – scraped by Prometheus
app.get("/metrics", metricsEndpoint);

// Expense CRUD routes – mounted under /api/expenses and /api/summary
app.use("/api", expenseRoutes);

// ── Start Server ──
async function start() {
  try {
    // Connect to PostgreSQL (will retry a few times if DB is not ready yet)
    await connectDB();
    console.log("✅ Connected to PostgreSQL");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Backend server running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
}

start();
