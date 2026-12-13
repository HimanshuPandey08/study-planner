export function ProgressBar({
  value = 0,
  color = "var(--accent-blue)",
  height = "h-2.5",
  className = "",
  label = "Progress",
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div
      className={`w-full bg-[var(--surface-track)] rounded-full overflow-hidden ${height} ${className}`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-300 ease-out"
        style={{
          width: `${clamped}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
}
