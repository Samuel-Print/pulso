// Shapes shared by the establishment registration form, its validation and the API service.
// The codes mirror the values stored in the "establecimientos" collection.

export type Zone = 'punto_fijo' | 'movil';

export type AttentionStatus = 'abierto' | 'cerrado';

export type BusinessStatus =
  | 'normal'
  | 'parcial'
  | 'solo_domicilios'
  | 'cerrado_temporalmente'
  | 'en_recuperacion';

export type SalesChannelType =
  | 'presencial'
  | 'domicilios'
  | 'whatsapp'
  | 'instagram'
  | 'web'
  | 'rappi';

// One linked sales channel as the API stores it (canalesVenta of the establishment)
export interface SalesChannel {
  tipo: SalesChannelType;
  // Empty for in-person sales and for channels registered without a link
  enlace: string;
  // A paused channel keeps its link but is hidden from the citizens
  activo: boolean;
}

export interface SocialNetworkInput {
  red: string;
  enlace: string;
}

// Fields edited through a single text input, select, textarea or segmented control
export type TextFieldName =
  | 'nombre'
  | 'descripcion'
  | 'categoriaId'
  | 'direccion'
  | 'barrioSector'
  | 'zona'
  | 'telefono'
  | 'correo'
  | 'horario'
  | 'estadoAtencion'
  | 'estadoNegocio'
  | 'instagram'
  | 'otraRed';

export interface EstablishmentFormValues extends Record<TextFieldName, string> {
  canalesVenta: SalesChannelType[];
}

// Error messages keyed by field name
export type FormErrors = Record<string, string>;

// One row of "Mis negocios" (GET /establishments/propios). Disabled businesses are included
export interface OwnBusiness {
  _id: string;
  nombre: string;
  // Name of the category ('' when it has none)
  categoria: string;
  zona: Zone;
  estadoAtencion: AttentionStatus;
  estadoNegocio: BusinessStatus;
  // false = disabled: hidden from the map and the citizen listing, but never deleted
  activo: boolean;
}

// Everything the API stores about one of the user's businesses (GET /establishments/propios/:id)
export interface OwnBusinessDetail {
  _id: string;
  nombre: string;
  descripcion: string;
  // Name of the category ('' when it has none)
  categoria: string;
  // Optional tax id
  nit?: string;
  direccion: string;
  barrioSector: string;
  zona: Zone;
  telefono: string;
  correo: string;
  horario: string;
  redesSociales: SocialNetworkInput[];
  estadoAtencion: AttentionStatus;
  estadoNegocio: BusinessStatus;
  // ISO dates. "ultimaActualizacionPulso" is when the business status was last updated
  ultimaActualizacionPulso?: string;
  // Short message the seller wrote with the status (e.g. "Hoy despachando desde Cuba"). Optional
  mensajePulso?: string;
  // Position on the map, when the business has one
  ubicacion?: { lat: number; lng: number };
  canalesVenta: SalesChannel[];
  activo: boolean;
  fechaCreacion?: string;
  fechaActualizacion?: string;
}

export interface Category {
  id: string;
  nombre: string;
}

// Body accepted by POST /api/establishments
export interface CreateEstablishmentPayload {
  nombre: string;
  descripcion: string;
  categoriaId: string;
  direccion: string;
  barrioSector: string;
  zona: string;
  telefono: string;
  correo: string;
  horario: string;
  redesSociales: SocialNetworkInput[];
  estadoAtencion: string;
  estadoNegocio: string;
  canalesVenta: SalesChannelType[];
}

export interface CreatedEstablishment {
  _id: string;
  nombre: string;
}

export interface CreateEstablishmentResponse {
  mensaje: string;
  establecimiento: CreatedEstablishment;
}
