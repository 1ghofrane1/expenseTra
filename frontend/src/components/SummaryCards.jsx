/**
 * ── SummaryCards Component ──
 * Displays total spent, expense count, and top category.
 */

export default function SummaryCards({ summary }) {
    // Find the top category (highest total)
    const topCategory =
        summary.by_category.length > 0
            ? summary.by_category.reduce((max, c) =>
                c.total_amount > max.total_amount ? c : max
            )
            : null;

    return (
        <div className="summary-grid">
            {/* Total Spent */}
            <div className="summary-card">
                <div className="label">Total Spent</div>
                <div className="value accent">
                    ${summary.total_amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </div>
            </div>

            {/* Expense Count */}
            <div className="summary-card">
                <div className="label">Expenses</div>
                <div className="value">{summary.count}</div>
            </div>

            {/* Top Category */}
            <div className="summary-card">
                <div className="label">Top Category</div>
                <div className="value" style={{ fontSize: "1.3rem" }}>
                    {topCategory ? topCategory.category : "—"}
                </div>
            </div>

            {/* Average */}
            <div className="summary-card">
                <div className="label">Average</div>
                <div className="value">
                    $
                    {summary.count > 0
                        ? (summary.total_amount / summary.count).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                        })
                        : "0.00"}
                </div>
            </div>
        </div>
    );
}
