export function Card({ children, className = "", padding = "p-5" }) {
  return (
    <div
      className={`bg-white border border-[#E9ECF3] rounded-2xl shadow-[0_1px_3px_rgba(32,37,56,0.04)] ${padding} ${className}`}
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
        <h2 className="text-base font-semibold text-[#202538] tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[#788197]">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
