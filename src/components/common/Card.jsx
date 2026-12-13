export function Card({ children, className = "", padding = "p-5" }) {
  return (
    <div
      className={`bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl shadow-[var(--card-shadow)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = "" }) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 mb-4 ${className}`}
    >
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-[var(--text-primary)] tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
