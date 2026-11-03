import { BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import { cn } from '../../shared/utils/cn';
import { MAP_ZONE_LABELS, PIN_HALO_STYLES, getStatusLabel } from '../constants';
import type { MapEstablishment } from '../types';

interface MapViewProps {
  establishments: MapEstablishment[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

// Schematic map of Pereira drawn with SVG (it is not a real map, see the label in the corner).
// The SVG stretches to fill the area; the pins and zone names are normal HTML placed with percentages,
// so they keep their shape and stay readable at any size
export function MapView({ establishments, selectedId, onSelect, className }: MapViewProps) {
  return (
    <section
      aria-label="Mapa de negocios"
      className={cn('relative min-w-0 flex-1 overflow-hidden bg-map-base', className)}
    >
      {/* non-scaling-stroke keeps the road widths in pixels even though the drawing is stretched */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        {/* Parks */}
        <g className="fill-map-park">
          <polygon points="64,9 94,10 92,27 71,38 64,25" />
          <polygon points="56,40 68,44 63,53 54,49" />
          <polygon points="76,50 97,52 100,64 80,64" />
        </g>

        {/* River */}
        <path
          className="fill-map-water"
          d="M0 78 C25 77 40 85 62 80 S90 69 100 71 L100 80 C85 81 70 92 50 91 S15 90 0 89 Z"
        />

        {/* Roads: avenues first, then the thinner streets */}
        <g className="stroke-map-road" fill="none" strokeLinecap="round">
          <path d="M34 0 L36 100" strokeWidth="9" vectorEffect="non-scaling-stroke" />
          <path d="M54 0 L52 100" strokeWidth="7" vectorEffect="non-scaling-stroke" />
          <path d="M0 30 L100 25" strokeWidth="7" vectorEffect="non-scaling-stroke" />
          <path d="M0 56 L100 54" strokeWidth="7" vectorEffect="non-scaling-stroke" />
          <path d="M68 0 L70 100" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          <path d="M0 44 L100 47" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          <path d="M10 0 L16 100" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          <path d="M85 0 L88 100" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>

      {/* Zone names */}
      {MAP_ZONE_LABELS.map(({ name, x, y }) => (
        <span
          key={name}
          aria-hidden="true"
          style={{ left: `${x}%`, top: `${y}%` }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-[0.14em] text-map-label"
        >
          {name}
        </span>
      ))}

      {/* Pins. The selected one is drawn last (on top) and gets its name tag */}
      {[...establishments]
        .sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId))
        .map(({ id, nombre, estadoNegocio, posicion }) => {
          const selected = id === selectedId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-label={`${nombre}, ${getStatusLabel(estadoNegocio)}`}
              aria-pressed={selected}
              style={{ left: `${posicion.x}%`, top: `${posicion.y}%` }}
              className="group absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-ink"
            >
              <span
                className={cn(
                  'flex items-center justify-center rounded-full transition-[width,height]',
                  PIN_HALO_STYLES[estadoNegocio],
                  selected ? 'size-11' : 'size-7 group-hover:size-9'
                )}
              >
                <span
                  className={cn(
                    'rounded-full ring-2 ring-surface-white',
                    BUSINESS_STATUS_STYLES[estadoNegocio].dot,
                    selected ? 'size-4' : 'size-3'
                  )}
                />
              </span>

              {/* Name tag: always visible on the selected pin, on hover or focus for the others */}
              <span
                className={cn(
                  'pointer-events-none absolute bottom-full mb-1 whitespace-nowrap rounded-md bg-brand-ink px-2.5 py-1',
                  'text-xs font-semibold text-on-dark',
                  selected ? 'block' : 'hidden group-hover:block group-focus-visible:block'
                )}
              >
                {nombre}
              </span>
            </button>
          );
        })}

      <p className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-surface-white/90 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-mute">
        Mapa esquemático · datos de ejemplo
      </p>
    </section>
  );
}
