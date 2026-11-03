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
  // Short message written by the merchant for today
  mensajeDelDia: string;
  descripcion: string;
  horario: string;
  telefono: string;
  // Instagram handle without "@" and Rappi store link, when the business has them
  instagram?: string;
  rappiUrl?: string;
  webUrl?: string;
  canales: MapChannel[];
  // Minutes since the merchant last updated the status
  actualizadoHaceMin: number;
  // Position on the schematic map, in percent (0-100) of its width and height
  posicion: { x: number; y: number };
}
