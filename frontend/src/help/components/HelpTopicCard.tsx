import type { HelpTopic } from '../constants';
import { cn } from '../../shared/utils/cn';

interface Props {
  topic: HelpTopic;
  // True cuando este tema es el que filtra las preguntas
  selected: boolean;
  onSelect: (id: HelpTopic['id']) => void;
}

// Tarjeta de un tema de ayuda. Es un botón: al tocarla se filtran las preguntas por ese tema
export function HelpTopicCard({ topic, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(topic.id)}
      className={cn(
        'flex min-h-[7.5rem] flex-col items-start gap-2 rounded-2xl border bg-surface-white p-5 text-left transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
        selected ? 'border-brand-ink ring-1 ring-brand-ink' : 'border-line-default hover:border-line-border'
      )}
    >
      <span className="font-mono text-[10px] tracking-[0.15em] text-mute">{topic.number}</span>
      <span className="font-display text-lg leading-tight font-bold tracking-tight text-brand-ink">
        {topic.title}
      </span>
      <span className="text-[13px] text-mute">{topic.description}</span>
    </button>
  );
}
