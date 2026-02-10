/**
 * ── ExpenseTable Component ──
 * Sortable table displaying all expenses.
 * Supports sorting by date and amount columns.
 */

import { useState, useMemo } from "react";

export default function ExpenseTable({ expenses, loading, onEdit, onDelete }) {
    // ── Sorting State ──
    const [sortField, setSortField] = useState("date");
    const [sortDir, setSortDir] = useState("desc"); // "asc" or "desc"

    // Toggle sort direction or change field
    const handleSort = (field) => {
        if (sortField === field) {
            setSortDir(sortDir === "asc" ? "desc" : "asc");
        } else {
            setSortField(field);
            setSortDir("desc");
        }
    };

    // Sort expenses (memoized for performance)
    const sorted = useMemo(() => {
        return [...expenses].sort((a, b) => {
            let valA, valB;
            if (sortField === "date") {
                valA = new Date(a.date);
                valB = new Date(b.date);
            } else if (sortField === "amount") {
                valA = Number(a.amount);
                valB = Number(b.amount);
            } else {
                return 0;
            }
            return sortDir === "asc" ? valA - valB : valB - valA;
        });
    }, [expenses, sortField, sortDir]);

    // Sort indicator arrow
    const arrow = (field) => {
        if (sortField !== field) return "";
        return sortDir === "asc" ? " ↑" : " ↓";
    };

    // Category CSS class (for badge)
    const catClass = (cat) => (cat || "other").toLowerCase().replace(/\s+/g, "");

    if (loading) {
        return <div className="loading">Loading expenses...</div>;
    }

    return (
        <section className="expense-table-section">
            <h2>📋 All Expenses ({expenses.length})</h2>

            {expenses.length === 0 ? (
                <div className="empty-state">
                    <div className="icon">📭</div>
                    <p>No expenses found. Add your first one above!</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th
                                    className={sortField === "date" ? "sorted" : ""}
                                    onClick={() => handleSort("date")}
                                >
                                    Date{arrow("date")}
                                </th>
                                <th>Title</th>
                                <th>Category</th>
                                <th
                                    className={sortField === "amount" ? "sorted" : ""}
                                    onClick={() => handleSort("amount")}
                                >
                                    Amount{arrow("amount")}
                                </th>
                                <th>Notes</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sorted.map((exp) => (
                                <tr key={exp.id}>
                                    <td>{new Date(exp.date).toLocaleDateString("en-US")}</td>
                                    <td>{exp.title}</td>
                                    <td>
                                        <span className={`cat-badge ${catClass(exp.category)}`}>
                                            {exp.category}
                                        </span>
                                    </td>
                                    <td className="amount">
                                        ${Number(exp.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                    </td>
                                    <td style={{ color: "var(--text-secondary)" }}>
                                        {exp.notes || "—"}
                                    </td>
                                    <td>
                                        <div className="actions-cell">
                                            <button
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => onEdit(exp)}
                                                title="Edit"
                                            >
                                                ✏️
                                            </button>
                                            <button
                                                className="btn btn-danger btn-sm"
                                                onClick={() => onDelete(exp.id)}
                                                title="Delete"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
