export function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center border border-dashed border-[#E9ECF3] rounded-2xl bg-[#F7F8FC]/60 ${
        compact ? "py-7 px-4" : "py-12 px-6"
      }`}
    >
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-white border border-[#E9ECF3] shadow-2xs flex items-center justify-center text-[#788197] mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#202538]">{title}</h3>
      {description && (
        <p className="mt-1 text-xs text-[#788197] max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
