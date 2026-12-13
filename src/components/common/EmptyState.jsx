export function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center border border-dashed border-[var(--border-subtle)] rounded-2xl bg-[var(--surface-secondary)]/60 ${
        compact ? "py-7 px-4" : "py-12 px-6"
      }`}
    >
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] shadow-2xs flex items-center justify-center text-[var(--text-secondary)] mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
