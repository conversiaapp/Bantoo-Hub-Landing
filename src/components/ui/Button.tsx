import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

// Same variants and metrics as bantoo-frontend/src/components/ui/Button.jsx.
const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-hover disabled:bg-line disabled:text-faint",
  secondary: "border border-line bg-white text-body hover:border-line-strong hover:text-ink disabled:opacity-50 dark:bg-surface",
  danger: "bg-danger text-white hover:opacity-90 disabled:opacity-50",
  ghost: "text-body hover:bg-app hover:text-ink disabled:opacity-50",
  subtle: "bg-brand/10 text-brand hover:bg-brand/20 disabled:opacity-50",
  success: "bg-success text-white hover:opacity-90 disabled:opacity-50",
};

const SIZES = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-11 gap-2 px-6 text-sm",
};

const BASE =
  "inline-flex items-center justify-center rounded-lg font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  loading?: boolean;
  icon?: ReactNode;
}

export default function Button({ variant = "primary", size = "md", type = "button", loading, icon, className = "", children, disabled, ...props }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || loading} className={`${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`} {...props}>
      {loading ? <Loader2 size={size === "sm" ? 14 : 16} className="animate-spin" /> : icon}
      {children}
    </button>
  );
}

const ICON_TONES = {
  neutral: "hover:border-line-strong hover:text-ink",
  brand: "hover:border-brand hover:text-brand",
  danger: "hover:border-danger hover:text-danger",
};

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: keyof typeof ICON_TONES;
  size?: number;
}

export function IconButton({ tone = "brand", size = 36, className = "", children, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      style={{ height: size, width: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-line bg-white text-body transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-surface ${ICON_TONES[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
