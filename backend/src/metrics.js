/**
 * ── Prometheus Metrics Module ──
 * Defines custom metrics and middleware for HTTP tracking.
 * Uses the `prom-client` library.
 */

const client = require("prom-client");

// Collect default Node.js metrics (CPU, memory, event loop, etc.)
client.collectDefaultMetrics();

// ── Custom Metrics ──

/**
 * Counter: tracks total HTTP requests, labeled by method, route, and status code.
 * Example PromQL: rate(http_requests_total[5m])
 */
const httpRequestCounter = new client.Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status_code"],
});

/**
 * Histogram: tracks HTTP request duration in seconds.
 * Example PromQL: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
 */
const httpRequestDuration = new client.Histogram({
    name: "http_request_duration_seconds",
    help: "Duration of HTTP requests in seconds",
    labelNames: ["method", "route", "status_code"],
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5], // bucket boundaries
});

/**
 * Counter: tracks how many expenses have been created.
 * Business metric – useful for dashboards.
 */
const expenseCreatedCounter = new client.Counter({
    name: "expense_created_total",
    help: "Total number of expenses created",
});

/**
 * Gauge: tracks the current sum of all expense amounts.
 * Goes up when expenses are added, down when deleted.
 */
const expenseTotalAmount = new client.Gauge({
    name: "expense_total_amount",
    help: "Sum of all expense amounts currently stored",
});

/**
 * Express middleware that records metrics for every request.
 * It measures duration and increments the request counter.
 */
function metricsMiddleware(req, res, next) {
    // Skip tracking the /metrics endpoint itself to avoid noise
    if (req.path === "/metrics") return next();

    const end = httpRequestDuration.startTimer();

    // When the response finishes, record the metrics
    res.on("finish", () => {
        const route = req.route ? req.route.path : req.path;
        const labels = {
            method: req.method,
            route: route,
            status_code: res.statusCode,
        };
        httpRequestCounter.inc(labels);
        end(labels); // Records duration with the same labels
    });

    next();
}

/**
 * Handler for the GET /metrics endpoint.
 * Returns all collected metrics in Prometheus text format.
 */
async function metricsEndpoint(_req, res) {
    res.set("Content-Type", client.register.contentType);
    res.end(await client.register.metrics());
}

module.exports = {
    metricsMiddleware,
    metricsEndpoint,
    expenseCreatedCounter,
    expenseTotalAmount,
};
