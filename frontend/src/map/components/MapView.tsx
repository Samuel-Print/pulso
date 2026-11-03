import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { cn } from '../../shared/utils/cn';
import {
  DEFAULT_ZOOM,
  PEREIRA_CENTER,
  PIN_COLORS,
  SELECTED_ZOOM,
  TILE_ATTRIBUTION,
  TILE_URL,
  getStatusLabel
} from '../constants';
import type { LatLng, MapEstablishment } from '../types';

interface MapViewProps {
  establishments: MapEstablishment[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  // Shown as a blue dot once the person shared their position
  userPosition: LatLng | null;
  className?: string;
}

// Round pin with a soft halo, drawn with the status color. Sizes mirror the old schematic map
function buildPinIcon(establishment: MapEstablishment, selected: boolean): L.DivIcon {
  const color = PIN_COLORS[establishment.estadoNegocio];
  const halo = selected ? 44 : 28;
  const dot = selected ? 16 : 12;

  return L.divIcon({
    className: 'pulso-pin',
    iconSize: [halo, halo],
    iconAnchor: [halo / 2, halo / 2],
    html:
      `<span style="display:flex;width:${halo}px;height:${halo}px;align-items:center;justify-content:center;` +
      `border-radius:9999px;background:color-mix(in srgb, ${color} 25%, transparent)">` +
      `<span style="width:${dot}px;height:${dot}px;border-radius:9999px;background:${color};` +
      `box-shadow:0 0 0 2px var(--surface-white)"></span></span>`
  });
}

// Real map (OpenStreetMap tiles drawn by Leaflet) with one pin per establishment.
// Leaflet works on the DOM by itself, so it lives in effects and React only passes it the data.
export function MapView({ establishments, selectedId, onSelect, userPosition, className }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  // Bounds that could not be applied because the map was hidden (0 px wide) when they were calculated
  const pendingFitRef = useRef<L.LatLngBounds | null>(null);
  // Always points to the latest onSelect, so the markers never call an old version of it
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map once and destroy it when the screen closes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, { center: PEREIRA_CENTER, zoom: DEFAULT_ZOOM, zoomControl: false });
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapRef.current = map;
    markersRef.current = L.layerGroup().addTo(map);

    // The map is hidden on small screens (display: none) and the detail panel changes its width:
    // Leaflet needs to measure itself again each time its box changes size
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      // First time it becomes visible (e.g. "Ver mapa" on a phone): apply the fit that had to wait
      if (pendingFitRef.current && container.clientWidth > 0) {
        map.fitBounds(pendingFitRef.current, { padding: [48, 48], maxZoom: 15, animate: false });
        pendingFitRef.current = null;
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
      userMarkerRef.current = null;
    };
  }, []);

  // Pins. The selected one is raised above the others and keeps its name tag open
  useEffect(() => {
    const layer = markersRef.current;
    if (!layer) return;

    layer.clearLayers();
    for (const establishment of establishments) {
      const selected = establishment.id === selectedId;
      const marker = L.marker([establishment.lat, establishment.lng], {
        icon: buildPinIcon(establishment, selected),
        title: `${establishment.nombre}, ${getStatusLabel(establishment.estadoNegocio)}`,
        alt: establishment.nombre,
        keyboard: true,
        zIndexOffset: selected ? 1000 : 0
      });

      marker.bindTooltip(establishment.nombre, {
        permanent: selected,
        direction: 'top',
        offset: [0, selected ? -20 : -12],
        className: 'pulso-tooltip'
      });
      marker.on('click', () => onSelectRef.current(establishment.id));
      marker.addTo(layer);
    }
  }, [establishments, selectedId]);

  // Keep the visible businesses in view when the list changes (filters, search, first load)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || establishments.length === 0) return;

    const bounds = L.latLngBounds(establishments.map(({ lat, lng }) => [lat, lng] as [number, number]));
    if (map.getContainer().clientWidth === 0) {
      pendingFitRef.current = bounds;
      return;
    }
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: false });
  }, [establishments]);

  // Center on the business that was picked, from the list or from its pin
  useEffect(() => {
    const map = mapRef.current;
    const selected = establishments.find((item) => item.id === selectedId);
    if (!map || !selected) return;

    map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), SELECTED_ZOOM), { duration: 0.6 });
    // Only when the selection changes: moving the map on every filter change would fight fitBounds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // "You are here" dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;
    if (!userPosition) return;

    userMarkerRef.current = L.circleMarker([userPosition.lat, userPosition.lng], {
      radius: 8,
      color: '#ffffff',
      weight: 3,
      fillColor: '#2d6be4',
      fillOpacity: 1,
      interactive: false
    }).addTo(map);
  }, [userPosition]);

  return (
    // "isolate" keeps the high z-index of Leaflet's panes inside the map, below the detail panel and buttons
    <section aria-label="Mapa de negocios" className={cn('relative isolate min-w-0 flex-1 bg-map-base', className)}>
      <div ref={containerRef} className="absolute inset-0" />
    </section>
  );
}
