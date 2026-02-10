/**
 * ── Database Connection Module ──
 * Creates a PostgreSQL connection pool using the `pg` library.
 * Reads configuration from environment variables.
 */

const { Pool } = require("pg");

// Create a connection pool – this reuses connections efficiently
const pool = new Pool({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    user: process.env.DB_USER || "expense_user",
    password: process.env.DB_PASSWORD || "expense_pass",
    database: process.env.DB_NAME || "expense_db",
});

/**
 * Connects to the database with retry logic.
 * Docker Compose might start the backend before Postgres is ready,
 * so we retry a few times with a delay.
 */
async function connectDB(retries = 10, delay = 3000) {
    for (let i = 0; i < retries; i++) {
        try {
            const client = await pool.connect();
            client.release(); // Release back to the pool immediately
            return; // Success!
        } catch (err) {
            console.log(
                `⏳ Waiting for database... attempt ${i + 1}/${retries} (${err.message})`
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }
    throw new Error("Could not connect to PostgreSQL after multiple retries");
}

module.exports = { pool, connectDB };
