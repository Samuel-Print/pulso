// Shapes used by the citizen discover screen (list + map + detail panel).
import type { BusinessStatus, SalesChannelType } from '../establishments/types';

// "recoger" (pickup) appears in the design but is not part of the backend channel list yet
export type MapChannel = SalesChannelType | 'recoger';

// Value of the status chips above the list: every status, or "todos"
export type StatusFilter = 'todos' | BusinessStatus;

export interface MapEstablishment {
  id: string;
  nombre: string;
  categoria: string;
  // Zone shown in the list and used by the "Zona" filter (Centro, Cuba, Álamos...)
  zona: string;
  // More precise place, shown in the detail panel (e.g. "Sector Plaza de Bolívar")
  sector: string;
  estadoNegocio: BusinessStatus;
  // Short message written by the merchant in "Mi pulso" (mensajePulso). Optional: many businesses leave it empty
  mensajeDelDia?: string;
  descripcion: string;
  horario: string;
  telefono: string;
  // Full links (already checked as http/https) of the channels the business has linked
  whatsappUrl?: string;
  instagramUrl?: string;
  rappiUrl?: string;
  webUrl?: string;
  canales: MapChannel[];
  // Minutes since the merchant last updated the status
  actualizadoHaceMin: number;
  // Real position on the map, in degrees (WGS84)
  lat: number;
  lng: number;

  // True when the establishment has no valid location: the search finds it, but it has no pin on the map
  sinUbicacion?: boolean;
}

// One establishment exactly as GET /api/establishments/map sends it (see aFormatoMapa in the backend)
export interface ApiMapEstablishment {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string | null;
  direccion: string;
  barrioSector: string;
  zona: string;
  telefono: string;
  horario: string;
  estadoAtencion: string;
  estadoNegocio: BusinessStatus;
  // Note for the clients written in "Mi pulso" (empty or missing when there is none)
  mensajePulso?: string;
  lat: number;
  lng: number;
  actualizadaEn: string | null;
  canalesVenta: { tipo: SalesChannelType; enlace: string }[];
  redesSociales: { red: string; enlace: string }[];
}

export interface ApiMapResponse {
  mensaje: string;
  total: number;
  establecimientos: ApiMapEstablishment[];
}

export interface LatLng {
  lat: number;
  lng: number;
}

// One result of GET /api/establishments/search: same as the map one, but lat and lng can be null
export interface ApiSearchEstablishment extends Omit<ApiMapEstablishment, 'lat' | 'lng'> {
  lat: number | null;
  lng: number | null;
}

export interface ApiSearchResponse {
  mensaje: string;
  termino: string;
  total: number;
  establecimientos: ApiSearchEstablishment[];
}