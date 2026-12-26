interface ToggleProps {
  label?: string;
  description?: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export default function Toggle({ label, description, enabled, onChange, disabled }: ToggleProps) {
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      disabled={disabled}
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${enabled ? "bg-brand" : "bg-line-strong"} ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );

  if (!label) return control;

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-app px-4 py-3">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        {description && <p className="text-xs text-faint">{description}</p>}
      </div>
      {control}
    </div>
  );
}
