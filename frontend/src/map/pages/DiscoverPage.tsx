import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Header } from '../../shared/components';
import { parseApiError } from '../../shared/utils/apiError';
import { cn } from '../../shared/utils/cn';
import { EstablishmentDetail } from '../components/EstablishmentDetail';
import { EstablishmentList } from '../components/EstablishmentList';
import { MapView } from '../components/MapView';
import { ATTENDING_STATUSES, STATUS_FILTERS } from '../constants';
import { getMapEstablishments } from '../services/mapService';
import { searchEstablishments } from '../services/searchService';
import type { MapEstablishment, StatusFilter } from '../types';
import { useUserPosition } from '../useUserPosition';
import { filterEstablishments } from '../utils';

// The backend search starts with this many characters (same minimum as the endpoint)
const MIN_SEARCH_CHARS = 2;

// Discover screen: Header on top, then the list, the map and (when a business is selected) its detail.
// On large screens the three share the row. On small screens the list and the map take turns,
// and the detail opens on top of them
export default function DiscoverPage() {
  // Real establishments from GET /api/establishments/map
  const [establishments, setEstablishments] = useState<MapEstablishment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Changing this number runs the request again ("Intentar de nuevo")
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [category, setCategory] = useState('');
  const [zone, setZone] = useState('');
  const [nearby, setNearby] = useState(false);
  // "?negocio=ID" reopens a business, e.g. when coming back from its mini-store
  const [searchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get('negocio'));
  // Only used below the "lg" breakpoint, where the list and the map do not fit side by side
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const { position: userPosition, request: requestPosition } = useUserPosition();

  // Answer of the backend search. "term" is the text it was asked for,
  // so an old answer is never shown for a new text
  const [serverSearch, setServerSearch] = useState<{ term: string; results: MapEstablishment[] } | null>(null);
  const searchTerm = search.trim();
  const searchActive = searchTerm.length >= MIN_SEARCH_CHARS;
  // The list to work with: the backend results while there is a search, otherwise the whole map list
  const base = searchActive && serverSearch?.term === searchTerm ? serverSearch.results : establishments;
  const usingServer = base !== establishments;

  useEffect(() => {
    const controller = new AbortController();

    getMapEstablishments(controller.signal)
      .then((list) => {
        setEstablishments(list);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        // A cancelled request (the screen closed or the effect ran twice in dev) is not an error to show
        if (controller.signal.aborted) return;
        setErrorMessage(parseApiError(error).mensaje);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  // ADM-20, VEN-21, CLI-03: ask the backend, waiting a moment after the last key
  useEffect(() => {
    if (searchTerm.length < MIN_SEARCH_CHARS) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchEstablishments(searchTerm, controller.signal)
        .then((results) => setServerSearch({ term: searchTerm, results }))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          // The list keeps filtering locally, so the person is never left with nothing
          toast.error(parseApiError(error).mensaje, { id: 'search-error' });
        });
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchTerm]);

  function retry() {
    setLoading(true);
    setErrorMessage(null);
    setReloadKey((key) => key + 1);
  }

  // Options of the selects are built from the data, so a new category or zone appears by itself
  const categories = useMemo(() => [...new Set(base.map((item) => item.categoria))].sort(), [base]);
  const zones = useMemo(() => [...new Set(base.map((item) => item.zona))].sort(), [base]);

  const filtered = useMemo(
    () =>
      filterEstablishments(base, {
        // With backend results the text was already applied there
        search: usingServer ? '' : search,
        status,
        category,
        zone,
        nearby,
        userPosition
      }),
    [base, usingServer, search, status, category, zone, nearby, userPosition]
  );

  // The map only draws the businesses that have a location
  const onMap = useMemo(() => filtered.filter((item) => !item.sinUbicacion), [filtered]);

  // Numbers on the chips count the current list (the whole one, or the search results),
  // so they do not jump when other filters change
  const counts = useMemo(() => {
    const result = {} as Record<StatusFilter, number>;
    for (const { value } of STATUS_FILTERS) {
      result[value] =
        value === 'todos' ? base.length : base.filter((item) => item.estadoNegocio === value).length;
    }
    return result;
  }, [base]);

  const attending = base.filter((item) => ATTENDING_STATUSES.includes(item.estadoNegocio)).length;
  const selected = base.find((item) => item.id === selectedId) ?? null;

  // Criterion 6: the backend answered and nothing matches the typed text
  const searchMessage =
    usingServer && base.length === 0 ? `No se encontraron establecimientos para «${searchTerm}».` : null;

  // Esc closes the detail panel
  useEffect(() => {
    if (!selectedId) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedId]);

  // "Cerca de mí" needs the real position: the browser asks for permission the first time
  const toggleNearby = useCallback(async () => {
    if (nearby) {
      setNearby(false);
      return;
    }
    const point = userPosition ?? (await requestPosition());
    if (point) {
      setNearby(true);
    } else {
      toast.error('No pudimos obtener tu ubicación', {
        description: 'Activa el permiso de ubicación en tu navegador para ordenar por cercanía.'
      });
    }
  }, [nearby, userPosition, requestPosition]);

  function clearFilters() {
    setSearch('');
    setStatus('todos');
    setCategory('');
    setZone('');
    setNearby(false);
  }

  return (
    <div className="flex h-dvh flex-col bg-surface-paper italic">
      <Header searchValue={search} onSearchChange={setSearch} />

      {/* min-h-0 lets the list and the map scroll inside this area instead of growing the page.
          "relative" is the anchor of the detail panel when it opens on top of the map */}
      <div className="relative flex min-h-0 flex-1">
        <EstablishmentList
          className={cn('w-full lg:flex lg:w-115 lg:shrink-0', mobileView === 'list' ? 'flex' : 'hidden')}
          establishments={filtered}
          total={base.length}
          searchMessage={searchMessage}
          attending={attending}
          counts={counts}
          status={status}
          onStatusChange={setStatus}
          categories={categories}
          category={category}
          onCategoryChange={setCategory}
          zones={zones}
          zone={zone}
          onZoneChange={setZone}
          nearby={nearby}
          onNearbyToggle={toggleNearby}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onClearFilters={clearFilters}
          loading={loading}
          errorMessage={errorMessage}
          onRetry={retry}
        />

        <MapView
          className={cn('lg:block', mobileView === 'map' ? 'block' : 'hidden')}
          establishments={onMap}
          selectedId={selectedId}
          onSelect={setSelectedId}
          userPosition={userPosition}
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