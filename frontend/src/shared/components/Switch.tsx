import { cn } from '../utils/cn';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  // Name read by screen readers, e.g. "Rappi activo". The switch has no visible text
  label: string;
  disabled?: boolean;
  className?: string;
}

// On/off toggle. It is a button with role="switch", so it works with the keyboard (Space / Enter)
// and screen readers announce it as "on" or "off"
export function Switch({ checked, onChange, label, disabled = false, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
        'disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'bg-status-normal' : 'bg-line-border',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-0.5 size-5 rounded-full bg-surface-white shadow-sm transition-transform motion-reduce:transition-none',
          checked && 'translate-x-5'
        )}
      />
    </button>
  );
}
