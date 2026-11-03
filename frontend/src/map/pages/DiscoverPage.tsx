import { useEffect, useMemo, useState } from 'react';
import { Header } from '../../shared/components';
import { cn } from '../../shared/utils/cn';
import { EstablishmentDetail } from '../components/EstablishmentDetail';
import { EstablishmentList } from '../components/EstablishmentList';
import { MapView } from '../components/MapView';
import { ATTENDING_STATUSES, STATUS_FILTERS } from '../constants';
import { SAMPLE_ESTABLISHMENTS } from '../services/sampleEstablishments';
import type { StatusFilter } from '../types';
import { filterEstablishments } from '../utils';

// TODO: replace with the establishments that come from the API
const ESTABLISHMENTS = SAMPLE_ESTABLISHMENTS;

// Options of the selects are built from the data, so a new category or zone appears by itself
const CATEGORIES = [...new Set(ESTABLISHMENTS.map((item) => item.categoria))].sort();
const ZONES = [...new Set(ESTABLISHMENTS.map((item) => item.zona))].sort();

// Discover screen: Header on top, then the list, the map and (when a business is selected) its detail.
// On large screens the three share the row. On small screens the list and the map take turns,
// and the detail opens on top of them
export default function DiscoverPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [category, setCategory] = useState('');
  const [zone, setZone] = useState('');
  const [nearby, setNearby] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Only used below the "lg" breakpoint, where the list and the map do not fit side by side
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  const filtered = useMemo(
    () => filterEstablishments(ESTABLISHMENTS, { search, status, category, zone, nearby }),
    [search, status, category, zone, nearby]
  );

  // Numbers on the chips always count the whole list, so they do not jump when other filters change
  const counts = useMemo(() => {
    const result = {} as Record<StatusFilter, number>;
    for (const { value } of STATUS_FILTERS) {
      result[value] =
        value === 'todos'
          ? ESTABLISHMENTS.length
          : ESTABLISHMENTS.filter((item) => item.estadoNegocio === value).length;
    }
    return result;
  }, []);

  const attending = ESTABLISHMENTS.filter((item) => ATTENDING_STATUSES.includes(item.estadoNegocio)).length;
  const selected = ESTABLISHMENTS.find((item) => item.id === selectedId) ?? null;

  // Esc closes the detail panel
  useEffect(() => {
    if (!selectedId) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedId]);

  function clearFilters() {
    setSearch('');
    setStatus('todos');
    setCategory('');
    setZone('');
    setNearby(false);
  }

  return (
    <div className="flex h-dvh flex-col bg-surface-paper">
      <Header searchValue={search} onSearchChange={setSearch} />

      {/* min-h-0 lets the list and the map scroll inside this area instead of growing the page.
          "relative" is the anchor of the detail panel when it opens on top of the map */}
      <div className="relative flex min-h-0 flex-1">
        <EstablishmentList
          className={cn('w-full lg:flex lg:w-115 lg:shrink-0', mobileView === 'list' ? 'flex' : 'hidden')}
          establishments={filtered}
          total={ESTABLISHMENTS.length}
          attending={attending}
          counts={counts}
          status={status}
          onStatusChange={setStatus}
          categories={CATEGORIES}
          category={category}
          onCategoryChange={setCategory}
          zones={ZONES}
          zone={zone}
          onZoneChange={setZone}
          nearby={nearby}
          onNearbyToggle={() => setNearby((value) => !value)}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onClearFilters={clearFilters}
        />

        <MapView
          className={cn('lg:block', mobileView === 'map' ? 'block' : 'hidden')}
          establishments={filtered}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />

        {/* Detail: a column on extra large screens, a panel on top of the map on smaller ones */}
        {selected && (
          <EstablishmentDetail
            key={selected.id}
            establishment={selected}
            onClose={() => setSelectedId(null)}
            className="absolute inset-y-0 right-0 z-20 w-full shadow-xl sm:w-102 xl:static xl:z-auto xl:shrink-0 xl:shadow-none"
          />
        )}

        {/* List / map switch for small screens */}
        <button
          type="button"
          onClick={() => setMobileView((view) => (view === 'list' ? 'map' : 'list'))}
          className="absolute bottom-5 left-1/2 z-10 h-11 -translate-x-1/2 rounded-full bg-brand-ink px-5 text-sm font-semibold text-on-dark shadow-lg lg:hidden"
        >
          {mobileView === 'list' ? 'Ver mapa' : 'Ver lista'}
        </button>
      </div>
    </div>
  );
}
