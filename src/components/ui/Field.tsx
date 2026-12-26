import type { ComponentProps, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

// Same control look as bantoo-frontend/src/components/ui/Field.jsx.
const CONTROL =
  "rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-brand disabled:bg-app disabled:text-faint dark:bg-surface";

export function Field({ label, required, hint, error, className = "", children }: { label?: ReactNode; required?: boolean; hint?: ReactNode; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-faint">
          {label}
          {required && <span className="ml-1 text-danger">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="text-xs text-danger">{error}</p> : hint && <p className="text-xs text-faint">{hint}</p>}
    </div>
  );
}

export function Input({ className = "", fullWidth = true, ...props }: ComponentProps<"input"> & { fullWidth?: boolean }) {
  return <input {...props} className={`h-10 ${fullWidth ? "w-full" : ""} ${CONTROL} ${className}`} />;
}

export function Select({ className = "", fullWidth = true, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { fullWidth?: boolean }) {
  return (
    <select {...props} className={`h-10 ${fullWidth ? "w-full" : ""} ${CONTROL} ${className}`}>
      {children}
    </select>
  );
}

export function Textarea({ className = "", fullWidth = true, rows = 3, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { fullWidth?: boolean }) {
  return <textarea rows={rows} {...props} className={`py-2.5 ${fullWidth ? "w-full" : ""} ${CONTROL} ${className}`} />;
}

export function Checkbox({ label, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-body ${className}`}>
      <input type="checkbox" className="h-4 w-4 rounded border-line accent-brand" {...props} />
      {label}
    </label>
  );
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {description && <p className="text-xs text-faint">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** File picker styled like the other controls. */
export function FileInput({ accept, onChange, file, placeholder = "Pilih file…" }: { accept?: string; onChange: (file: File | null) => void; file: File | null; placeholder?: string }) {
  return (
    <label className={`flex h-10 w-full cursor-pointer items-center gap-3 ${CONTROL}`}>
      <span className="rounded-md bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">Browse</span>
      <span className={`truncate ${file ? "text-ink" : "text-faint"}`}>{file?.name ?? placeholder}</span>
      <input type="file" accept={accept} className="hidden" onChange={(event) => onChange(event.target.files?.[0] ?? null)} />
    </label>
  );
}
