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
    "inline-flex items-center justify-center gap-2 font-medium transition-colors rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3]/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer";

  const variants = {
    primary:
      "bg-[#4F7DF3] text-white hover:bg-[#3E6AE1] shadow-xs",
    secondary:
      "bg-white text-[#202538] border border-[#E9ECF3] hover:bg-[#F7F8FC] hover:border-[#D5DBE9]",
    ghost:
      "bg-transparent text-[#788197] hover:text-[#202538] hover:bg-[#F1F4FA]",
    danger:
      "bg-[#E5486D] text-white hover:bg-[#D1365B] shadow-xs",
    subtleDanger:
      "bg-[#EC78A8]/12 text-[#C84B7F] hover:bg-[#EC78A8]/20 border border-[#EC78A8]/25",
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
