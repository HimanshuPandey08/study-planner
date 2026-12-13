export function Badge({
  children,
  className = "bg-[var(--surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  dotColor = null,
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${className}`}
    >
      {dotColor && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
