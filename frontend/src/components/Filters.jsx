/**
 * ── Filters Component ──
 * Date range and category filter controls.
 */

export default function Filters({ filters, onChange, categories }) {
    const handleChange = (key, value) => {
        onChange({ ...filters, [key]: value });
    };

    const clearFilters = () => {
        onChange({ from: "", to: "", category: "" });
    };

    return (
        <div className="filters-bar">
            <div className="filter-group">
                <label htmlFor="filter-from">From</label>
                <input
                    id="filter-from"
                    type="date"
                    value={filters.from}
                    onChange={(e) => handleChange("from", e.target.value)}
                />
            </div>

            <div className="filter-group">
                <label htmlFor="filter-to">To</label>
                <input
                    id="filter-to"
                    type="date"
                    value={filters.to}
                    onChange={(e) => handleChange("to", e.target.value)}
                />
            </div>

            <div className="filter-group">
                <label htmlFor="filter-category">Category</label>
                <select
                    id="filter-category"
                    value={filters.category}
                    onChange={(e) => handleChange("category", e.target.value)}
                >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                        <option key={cat} value={cat}>
                            {cat}
                        </option>
                    ))}
                </select>
            </div>

            <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Clear Filters
            </button>
        </div>
    );
}
