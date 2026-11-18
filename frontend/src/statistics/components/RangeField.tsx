import { useId } from 'react';

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  // Digits shown after the decimal point
  decimals?: number;
  suffix?: string;
  onChange: (value: number) => void;
}

// Labeled slider with its current value shown on the right
export function RangeField({ label, value, min, max, step, decimals = 0, suffix = '', onChange }: RangeFieldProps) {
  const id = useId();

  return (
    <div className="flex flex-1 flex-col gap-2">
      <label htmlFor={id} className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-mute">
        <span>{label}</span>
        <span className="text-brand-ink">
          {value.toFixed(decimals)}
          {suffix}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-brand-accent"
      />
    </div>
  );
}
