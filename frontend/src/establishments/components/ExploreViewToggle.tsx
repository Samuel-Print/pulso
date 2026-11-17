import { cn } from '../../shared/utils/cn';
import { CardsIcon, TableIcon } from '../../shared/components/icons';

export type ExploreView = 'table' | 'cards';

interface ExploreViewToggleProps {
  value: ExploreView;
  onChange: (view: ExploreView) => void;
  className?: string;
}

const OPTIONS: { value: ExploreView; label: string; Icon: typeof TableIcon }[] = [
  { value: 'table', label: '', Icon: TableIcon },
  { value: 'cards', label: '', Icon: CardsIcon }
];

// Two buttons to choose how the businesses are drawn: table or cards
export function ExploreViewToggle({ value, onChange, className }: ExploreViewToggleProps) {
  return (
    <div
      role="group"
      aria-label="Tipo de vista"
      className={cn('inline-flex h-11 items-center gap-1 rounded-full border border-line-border bg-surface-chip p-1', className)}
    >
      {OPTIONS.map(({ value: option, label, Icon }) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={cn(
              'inline-flex h-full cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
              active ? 'bg-brand-ink text-on-dark' : 'text-body hover:text-brand-ink'
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        );
      })}
    </div>
  );
}