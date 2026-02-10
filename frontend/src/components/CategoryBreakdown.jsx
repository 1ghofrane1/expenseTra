/**
 * ── CategoryBreakdown Component ──
 * Visual horizontal bar chart showing spending per category.
 */

// Map category names to CSS classes for coloring
const barClass = {
    Food: "bar-food",
    Transport: "bar-transport",
    Shopping: "bar-shopping",
    Bills: "bar-bills",
    Other: "bar-other",
};

export default function CategoryBreakdown({ categories, total }) {
    if (!categories || categories.length === 0) return null;

    // The longest bar should fill 100%
    const maxAmount = Math.max(...categories.map((c) => c.total_amount));

    return (
        <div className="category-breakdown card">
            <h3>Spending by Category</h3>
            <div className="category-bars">
                {categories.map((cat) => (
                    <div className="category-bar" key={cat.category}>
                        <span className="cat-label">{cat.category}</span>
                        <div className="bar-track">
                            <div
                                className={`bar-fill ${barClass[cat.category] || "bar-other"}`}
                                style={{
                                    width: maxAmount > 0 ? `${(cat.total_amount / maxAmount) * 100}%` : "0%",
                                }}
                            />
                        </div>
                        <span className="cat-amount">
                            ${cat.total_amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
