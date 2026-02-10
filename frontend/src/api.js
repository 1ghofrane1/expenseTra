/**
 * ── API Helper ──
 * Centralizes all HTTP calls to the backend.
 * Uses the VITE_API_BASE_URL environment variable.
 */

// Read the backend URL from env (set in .env or docker-compose)
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

/**
 * Generic fetch wrapper with error handling.
 */
async function request(path, options = {}) {
    const res = await fetch(`${BASE_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
    }

    return res.json();
}

// ── Expense API Methods ──

/** Fetch all expenses, with optional filters: { from, to, category } */
export function getExpenses(filters = {}) {
    const params = new URLSearchParams();
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    if (filters.category) params.set("category", filters.category);
    const qs = params.toString();
    return request(`/api/expenses${qs ? `?${qs}` : ""}`);
}

/** Fetch a single expense by ID */
export function getExpense(id) {
    return request(`/api/expenses/${id}`);
}

/** Create a new expense */
export function createExpense(data) {
    return request("/api/expenses", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/** Update an existing expense */
export function updateExpense(id, data) {
    return request(`/api/expenses/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

/** Delete an expense */
export function deleteExpense(id) {
    return request(`/api/expenses/${id}`, { method: "DELETE" });
}

/** Fetch summary (totals by category + overall) */
export function getSummary(filters = {}) {
    const params = new URLSearchParams();
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    const qs = params.toString();
    return request(`/api/summary${qs ? `?${qs}` : ""}`);
}
