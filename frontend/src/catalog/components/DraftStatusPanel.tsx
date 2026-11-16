import { CheckIcon } from '../../shared/components/icons';
import { Button } from '../../shared/components';
import { cn } from '../../shared/utils/cn';

export type DraftStep = 'revisar' | 'publicar';

const STEPS: { value: DraftStep; label: string }[] = [
  { value: 'revisar', label: 'Revisar' },
  { value: 'publicar', label: 'Publicar' },
];

interface DraftStatusPanelProps {
  step: DraftStep;
  total: number;
  // Products that still miss something required to publish
  incompleteCount: number;
  // A change is being typed or saved: publishing now could leave it out
  busy: boolean;
  publishing: boolean;
  onPublish: () => void;
}

// Right column: where the draft is (review > publish) and the publish button
export function DraftStatusPanel({
  step,
  total,
  incompleteCount,
  busy,
  publishing,
  onPublish,
}: DraftStatusPanelProps) {
  const currentIndex = STEPS.findIndex((item) => item.value === step);
  const summary =
    incompleteCount > 0
      ? `${incompleteCount} de ${total} ${total === 1 ? 'producto está incompleto' : 'productos están incompletos'}. Complétalos para publicar.`
      : `${total} ${total === 1 ? 'producto por revisar' : 'productos por revisar'}. Los cambios se guardan solos.`;

  return (
    <aside aria-label="Estado del borrador" className="flex flex-col gap-3 lg:sticky lg:top-6">
      <section className="rounded-2xl border border-line-default bg-surface-white p-5">
        <h2 className="font-display text-base font-bold text-brand-ink">Estado del borrador</h2>

        <ol className="mt-4 flex flex-col gap-3">
          {STEPS.map((item, index) => {
            const isCurrent = index === currentIndex;
            const isDone = index < currentIndex;
            return (
              <li
                key={item.value}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-3 text-sm',
                  isCurrent ? 'font-semibold text-brand-ink' : isDone ? 'text-body' : 'text-placeholder'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-4.5 shrink-0 items-center justify-center rounded-full border-[1.5px]',
                    isCurrent && 'border-brand-accent',
                    isDone && 'border-brand-accent bg-brand-accent text-brand-ink',
                    !isCurrent && !isDone && 'border-line-border'
                  )}
                >
                  {isCurrent && <span className="size-2 rounded-full bg-brand-accent" />}
                  {isDone && <CheckIcon className="size-3" />}
                </span>
                {item.label}
              </li>
            );
          })}
        </ol>

        <p className="mt-4 text-xs leading-relaxed text-mute">{summary}</p>
      </section>

      <Button
        variant="accent"
        size="lg"
        fullWidth
        loading={publishing}
        disabled={incompleteCount > 0 || busy}
        onClick={onPublish}
      >
        Publicar en mi mini-tienda
      </Button>

      <p className="px-1 text-xs leading-relaxed text-mute">
        Cuando todo esté completo podrás publicar. Después lo verás en tu perfil.
      </p>
    </aside>
  );
}
