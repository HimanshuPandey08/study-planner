"use client";

export function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  disabled = false,
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium transition-colors rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer";

  const variants = {
    primary:
      "bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] shadow-xs",
    secondary:
      "bg-[var(--surface)] dark:bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--surface-secondary)] dark:hover:bg-[var(--surface-track)] hover:border-[var(--border-hover)]",
    ghost:
      "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]",
    danger:
      "bg-[#E5486D] dark:bg-[#DF5276] text-white hover:bg-[#D1365B] shadow-xs",
    subtleDanger:
      "bg-[var(--accent-pink)]/12 text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/20 border border-[var(--accent-pink)]/25",
  };

  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
    icon: "h-9 w-9 p-0",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${
        sizes[size] || sizes.md
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
