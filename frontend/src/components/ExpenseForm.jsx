/**
 * ── ExpenseForm Component ──
 * Form for creating or editing an expense.
 * Switches between "Add" and "Edit" mode based on props.
 */

import { useState, useEffect } from "react";

// Initial empty form state
const EMPTY_FORM = {
    title: "",
    amount: "",
    category: "Food",
    date: new Date().toISOString().split("T")[0], // Today's date
    notes: "",
};

export default function ExpenseForm({ categories, onSubmit, editingExpense, onCancel }) {
    const [form, setForm] = useState(EMPTY_FORM);

    // When editingExpense changes, populate the form
    useEffect(() => {
        if (editingExpense) {
            setForm({
                title: editingExpense.title || "",
                amount: editingExpense.amount || "",
                category: editingExpense.category || "Food",
                date: editingExpense.date
                    ? editingExpense.date.split("T")[0] // Handle ISO date strings
                    : "",
                notes: editingExpense.notes || "",
            });
        } else {
            setForm(EMPTY_FORM);
        }
    }, [editingExpense]);

    const handleChange = (key, value) => {
        setForm({ ...form, [key]: value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Validate required fields
        if (!form.title.trim() || !form.amount || !form.date) {
            alert("Please fill in title, amount, and date.");
            return;
        }

        onSubmit({
            ...form,
            amount: parseFloat(form.amount),
        });

        // Reset form if creating (not editing)
        if (!editingExpense) {
            setForm(EMPTY_FORM);
        }
    };

    return (
        <section className="expense-form-section card">
            <h2>{editingExpense ? "✏️ Edit Expense" : "➕ Add New Expense"}</h2>
            <form className="expense-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="exp-title">Title *</label>
                    <input
                        id="exp-title"
                        type="text"
                        placeholder="e.g., Lunch at cafe"
                        value={form.title}
                        onChange={(e) => handleChange("title", e.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="exp-amount">Amount *</label>
                    <input
                        id="exp-amount"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={form.amount}
                        onChange={(e) => handleChange("amount", e.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="exp-category">Category</label>
                    <select
                        id="exp-category"
                        value={form.category}
                        onChange={(e) => handleChange("category", e.target.value)}
                    >
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="exp-date">Date *</label>
                    <input
                        id="exp-date"
                        type="date"
                        value={form.date}
                        onChange={(e) => handleChange("date", e.target.value)}
                        required
                    />
                </div>

                <div className="form-group full-width">
                    <label htmlFor="exp-notes">Notes</label>
                    <input
                        id="exp-notes"
                        type="text"
                        placeholder="Optional notes..."
                        value={form.notes}
                        onChange={(e) => handleChange("notes", e.target.value)}
                    />
                </div>

                <div className="form-actions">
                    <button type="submit" className="btn btn-primary">
                        {editingExpense ? "Save Changes" : "Add Expense"}
                    </button>
                    {editingExpense && (
                        <button type="button" className="btn btn-ghost" onClick={onCancel}>
                            Cancel
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
}
