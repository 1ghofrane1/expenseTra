/**
 * ── Toast Component ──
 * A simple notification that auto-fades.
 */

export default function Toast({ message, type = "success" }) {
    return <div className={`toast ${type}`}>{message}</div>;
}
