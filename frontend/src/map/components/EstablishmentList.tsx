import { cn } from '../../shared/utils/cn';
import type { MapEstablishment, StatusFilter } from '../types';
import { EstablishmentCard } from './EstablishmentCard';
import { ListFilters } from './ListFilters';

interface EstablishmentListProps {
  // Businesses that already passed the filters
  establishments: MapEstablishment[];
  total: number;
  attending: number;
  counts: Record<StatusFilter, number>;
  status: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  categories: string[];
  category: string;
  onCategoryChange: (value: string) => void;
  zones: string[];
  zone: string;
  onZoneChange: (value: string) => void;
  nearby: boolean;
  onNearbyToggle: () => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClearFilters: () => void;
  // State of the request to the API: while it loads or when it fails the list shows a message instead
  loading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
    // Message when the search ran in the backend and nothing matched (criterion 6)
  searchMessage?: string | null;
  className?: string;
}

// Left column: title with the attending counter, filters and the scrollable list of businesses
export function EstablishmentList({
  establishments,
  total,
  attending,
  counts,
  status,
  onStatusChange,
  categories,
  category,
  onCategoryChange,
  zones,
  zone,
  onZoneChange,
  nearby,
  onNearbyToggle,
  selectedId,
  onSelect,
  onClearFilters,
  loading,
  errorMessage,
  onRetry,
  searchMessage,
  className
}: EstablishmentListProps) {
  return (
    <section aria-label="Negocios de Pereira" className={cn('min-h-0 flex-col bg-surface-white', className)}>
      <div className="flex shrink-0 flex-col gap-4 px-5 pb-4 pt-6">
        <div className="flex items-end justify-between gap-3">
          <h1 className="font-display text-[28px] font-bold leading-none tracking-tight text-brand-ink">
            Hoy en Pereira
          </h1>
          <p className="font-mono text-[10px] uppercase tracking-wider text-mute">
            {attending} de {total} atendiendo
          </p>
        </div>

        <ListFilters
          status={status}
          onStatusChange={onStatusChange}
          counts={counts}
          categories={categories}
          category={category}
          onCategoryChange={onCategoryChange}
          zones={zones}
          zone={zone}
          onZoneChange={onZoneChange}
          nearby={nearby}
          onNearbyToggle={onNearbyToggle}
        />
      </div>

      {/* Only the list scrolls; the title and filters stay visible */}
      <div className="min-h-0 flex-1 overflow-y-auto border-t border-line-subtle px-3 py-2">
        {loading ? (
          <p role="status" className="px-2 py-8 text-sm text-body-2">
            Cargando negocios…
          </p>
        ) : errorMessage ? (
          <div role="alert" className="flex flex-col items-start gap-3 px-2 py-8">
            <p className="text-sm text-body-2">{errorMessage}</p>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-full border border-line-border px-4 py-2 text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip"
            >
              Intentar de nuevo
            </button>
          </div>
                  ) : searchMessage ? (
          <div role="status" className="flex flex-col items-start gap-3 px-2 py-8">
            <p className="text-sm text-body-2">{searchMessage}</p>
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-full border border-line-border px-4 py-2 text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip"
            >
              Quitar búsqueda
            </button>
          </div>
        ) : total === 0 ? (
          <p className="px-2 py-8 text-sm text-body-2">Aún no hay negocios con ubicación para mostrar en el mapa.</p>
        ) : establishments.length === 0 ? (
          <div className="flex flex-col items-start gap-3 px-2 py-8">
            <p className="text-sm text-body-2">No encontramos negocios con esos filtros.</p>
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-full border border-line-border px-4 py-2 text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip"
            >
              Quitar filtros
            </button>
          </div>
        ) : (
          <ul>
            {establishments.map((establishment) => (
              <li key={establishment.id} className="border-b border-line-subtle py-1 last:border-b-0">
                <EstablishmentCard
                  establishment={establishment}
                  selected={establishment.id === selectedId}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
