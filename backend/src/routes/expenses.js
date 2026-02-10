/**
 * ── Expense Routes ──
 * CRUD routes for the Expense entity + summary endpoint.
 * All routes are prefixed with /api (see index.js).
 */

const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");

const { pool } = require("../db");
const { expenseCreatedCounter, expenseTotalAmount } = require("../metrics");

// ────────────────────────────────────────────
// GET /api/expenses  – List expenses with optional filters
// Query params: from, to, category
// ────────────────────────────────────────────
router.get("/expenses", async (req, res) => {
    try {
        const { from, to, category } = req.query;

        // Build the SQL query dynamically based on filters
        let query = "SELECT * FROM expenses WHERE 1=1";
        const params = [];

        if (from) {
            params.push(from);
            query += ` AND date >= $${params.length}`;
        }
        if (to) {
            params.push(to);
            query += ` AND date <= $${params.length}`;
        }
        if (category) {
            params.push(category);
            query += ` AND category = $${params.length}`;
        }

        query += " ORDER BY date DESC";

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error("Error fetching expenses:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// ────────────────────────────────────────────
// GET /api/expenses/:id  – Get a single expense
// ────────────────────────────────────────────
router.get("/expenses/:id", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM expenses WHERE id = $1", [
            req.params.id,
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Expense not found" });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error("Error fetching expense:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// ────────────────────────────────────────────
// POST /api/expenses  – Create a new expense
// ────────────────────────────────────────────
router.post("/expenses", async (req, res) => {
    try {
        const { title, amount, category, date, notes } = req.body;

        // Basic validation
        if (!title || amount == null || !date) {
            return res
                .status(400)
                .json({ error: "title, amount, and date are required" });
        }

        const id = uuidv4();
        const result = await pool.query(
            `INSERT INTO expenses (id, title, amount, category, date, notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [id, title, amount, category || "Other", date, notes || ""]
        );

        // Update Prometheus business metrics
        expenseCreatedCounter.inc();
        expenseTotalAmount.inc(Number(amount));

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error("Error creating expense:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// ────────────────────────────────────────────
// PUT /api/expenses/:id  – Update an existing expense
// ────────────────────────────────────────────
router.put("/expenses/:id", async (req, res) => {
    try {
        const { title, amount, category, date, notes } = req.body;

        // Get old amount to adjust the gauge
        const old = await pool.query("SELECT * FROM expenses WHERE id = $1", [
            req.params.id,
        ]);
        if (old.rows.length === 0) {
            return res.status(404).json({ error: "Expense not found" });
        }

        const result = await pool.query(
            `UPDATE expenses
       SET title = $1, amount = $2, category = $3, date = $4, notes = $5
       WHERE id = $6
       RETURNING *`,
            [
                title || old.rows[0].title,
                amount != null ? amount : old.rows[0].amount,
                category || old.rows[0].category,
                date || old.rows[0].date,
                notes !== undefined ? notes : old.rows[0].notes,
                req.params.id,
            ]
        );

        // Adjust the gauge: subtract old amount, add new amount
        const oldAmount = Number(old.rows[0].amount);
        const newAmount = Number(result.rows[0].amount);
        expenseTotalAmount.dec(oldAmount);
        expenseTotalAmount.inc(newAmount);

        res.json(result.rows[0]);
    } catch (err) {
        console.error("Error updating expense:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// ────────────────────────────────────────────
// DELETE /api/expenses/:id  – Delete an expense
// ────────────────────────────────────────────
router.delete("/expenses/:id", async (req, res) => {
    try {
        const result = await pool.query(
            "DELETE FROM expenses WHERE id = $1 RETURNING *",
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Expense not found" });
        }

        // Decrease the gauge by the deleted amount
        expenseTotalAmount.dec(Number(result.rows[0].amount));

        res.json({ message: "Expense deleted", expense: result.rows[0] });
    } catch (err) {
        console.error("Error deleting expense:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// ────────────────────────────────────────────
// GET /api/summary  – Summary totals by category
// Query params: from, to
// ────────────────────────────────────────────
router.get("/summary", async (req, res) => {
    try {
        const { from, to } = req.query;

        // Build WHERE clause for date filtering
        let whereClause = "WHERE 1=1";
        const params = [];

        if (from) {
            params.push(from);
            whereClause += ` AND date >= $${params.length}`;
        }
        if (to) {
            params.push(to);
            whereClause += ` AND date <= $${params.length}`;
        }

        // Total sum and count
        const totalResult = await pool.query(
            `SELECT COALESCE(SUM(amount), 0) AS total_amount,
              COUNT(*) AS count
       FROM expenses ${whereClause}`,
            params
        );

        // Breakdown by category
        const categoryResult = await pool.query(
            `SELECT category,
              COALESCE(SUM(amount), 0) AS total_amount,
              COUNT(*) AS count
       FROM expenses ${whereClause}
       GROUP BY category
       ORDER BY total_amount DESC`,
            params
        );

        res.json({
            total_amount: Number(totalResult.rows[0].total_amount),
            count: Number(totalResult.rows[0].count),
            by_category: categoryResult.rows.map((r) => ({
                category: r.category,
                total_amount: Number(r.total_amount),
                count: Number(r.count),
            })),
        });
    } catch (err) {
        console.error("Error fetching summary:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

module.exports = router;
