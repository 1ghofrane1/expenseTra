/**
 * ── App Component ──
 * Root component that wires together the dashboard:
 * summary cards, filters, expense form, and expense table.
 */

import { useState, useEffect, useCallback } from "react";
import { getExpenses, getSummary, createExpense, updateExpense, deleteExpense } from "./api";
import SummaryCards from "./components/SummaryCards";
import CategoryBreakdown from "./components/CategoryBreakdown";
import Filters from "./components/Filters";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseTable from "./components/ExpenseTable";
import Toast from "./components/Toast";

// Default category options
const CATEGORIES = ["Food", "Transport", "Shopping", "Bills", "Other"];

export default function App() {
    // ── State ──
    const [expenses, setExpenses] = useState([]);
    const [summary, setSummary] = useState({ total_amount: 0, count: 0, by_category: [] });
    const [loading, setLoading] = useState(true);

    // Filters
    const [filters, setFilters] = useState({ from: "", to: "", category: "" });

    // Form – when editingExpense is set, the form is in "edit" mode
    const [editingExpense, setEditingExpense] = useState(null);

    // Toast notification
    const [toast, setToast] = useState(null);

    // ── Show a toast message ──
    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // ── Fetch data from backend ──
    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [expData, sumData] = await Promise.all([
                getExpenses(filters),
                getSummary(filters),
            ]);
            setExpenses(expData);
            setSummary(sumData);
        } catch (err) {
            showToast(`Failed to load data: ${err.message}`, "error");
        } finally {
            setLoading(false);
        }
    }, [filters]);

    // Fetch when filters change
    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ── Handlers ──

    const handleCreate = async (data) => {
        try {
            await createExpense(data);
            showToast("Expense created!");
            fetchData();
        } catch (err) {
            showToast(`Error: ${err.message}`, "error");
        }
    };

    const handleUpdate = async (data) => {
        try {
            await updateExpense(editingExpense.id, data);
            showToast("Expense updated!");
            setEditingExpense(null);
            fetchData();
        } catch (err) {
            showToast(`Error: ${err.message}`, "error");
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this expense?")) return;
        try {
            await deleteExpense(id);
            showToast("Expense deleted!");
            fetchData();
        } catch (err) {
            showToast(`Error: ${err.message}`, "error");
        }
    };

    const handleEdit = (expense) => {
        setEditingExpense(expense);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCancelEdit = () => {
        setEditingExpense(null);
    };

    // ── Render ──
    return (
        <div className="app-container">
            {/* Header */}
            <header className="app-header">
                <h1>💰 Expense Tracker</h1>
                <p>Track, categorize, and visualize your spending</p>
            </header>

            {/* Summary Cards */}
            <SummaryCards summary={summary} />

            {/* Category Breakdown */}
            <CategoryBreakdown categories={summary.by_category} total={summary.total_amount} />

            {/* Filters */}
            <Filters
                filters={filters}
                onChange={setFilters}
                categories={CATEGORIES}
            />

            {/* Add / Edit Expense Form */}
            <ExpenseForm
                categories={CATEGORIES}
                onSubmit={editingExpense ? handleUpdate : handleCreate}
                editingExpense={editingExpense}
                onCancel={handleCancelEdit}
            />

            {/* Expense Table */}
            <ExpenseTable
                expenses={expenses}
                loading={loading}
                onEdit={handleEdit}
                onDelete={handleDelete}
            />

            {/* Toast */}
            {toast && <Toast message={toast.message} type={toast.type} />}
        </div>
    );
}
