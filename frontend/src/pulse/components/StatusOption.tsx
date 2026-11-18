import { cn } from '../../shared/utils/cn';
import { STATUS_THEME } from '../constants';
import type { StatusOptionData } from '../constants';

interface StatusOptionProps {
  option: StatusOptionData;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}

// Big selectable card of one status. The selected one takes the color of its status
export function StatusOption({ option, selected, disabled, onSelect }: StatusOptionProps) {
  const theme = STATUS_THEME[option.value];

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-4 rounded-[22px] border-2 px-5 py-4 text-left transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent disabled:cursor-wait',
        selected ? `${theme.border} ${theme.tint}` : 'border-line-default bg-surface-white hover:border-line-border'
      )}
    >
      {/* Decorative dot: the text next to it says the same */}
      <span
        aria-hidden="true"
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-full',
          selected ? theme.ringActive : theme.ringIdle
        )}
      >
        {/* The dot blinks; the selected status also gets a halo that grows and fades */}
        <span className="relative flex size-5">
          {selected && <span className={cn('status-halo absolute inset-0 rounded-full', theme.dot)} />}
          <span className={cn('status-blink relative size-5 rounded-full', theme.dot)} />
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-display text-[22px] leading-tight font-bold tracking-tight text-brand-ink">
          {option.label}
        </span>
        <span className="block text-base text-mute">{option.description}</span>
      </span>

      {selected && (
        <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-brand-ink">Activo</span>
      )}
    </button>
  );
}