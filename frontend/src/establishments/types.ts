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
  // Id of the category: the edit form needs it to preselect the category
  categoriaId: string;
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

// Body accepted by PATCH /api/establishments/propios/:id (the same fields as the registration)
export type UpdateEstablishmentPayload = CreateEstablishmentPayload;

export interface UpdateEstablishmentResponse {
  mensaje: string;
  camposActualizados?: string[];
  establecimiento?: CreatedEstablishment;
}

export interface CreatedEstablishment {
  _id: string;
  nombre: string;
}

export interface CreateEstablishmentResponse {
  mensaje: string;
  establecimiento: CreatedEstablishment;
}

// One row of "Explorar negocios" (GET /establishments/explorar): any enabled business of the platform.
// It carries only public information (never the email or the NIT) and is read only.
export interface ExploreBusiness {
  id: string;
  nombre: string;
  // Name of the person who registered it (null if the account no longer exists)
  propietario: string | null;
  categoria: { id: string; nombre: string } | null;
  descripcion: string;
  direccion: string;
  barrioSector: string;
  zona: Zone;
  telefono: string;
  horario: string;
  estadoAtencion: AttentionStatus;
  estadoNegocio: BusinessStatus;
  // ISO date of the last update of the business status
  actualizadaEn: string | null;
  canalesVenta: { tipo: SalesChannelType; enlace: string }[];
  redesSociales: SocialNetworkInput[];
}

// Detail of one business in "Explorar negocios" (GET /establishments/explorar/:id).
// It adds the contact email and the registration date to the list row
export interface ExploreBusinessDetail extends ExploreBusiness {
  correo: string;
  // ISO date in which the business was registered
  registradoEn: string | null;
}

// Query of the explore list. Empty strings mean "all"
export interface ExploreQuery {
  q: string;
  categoria: string;
  zona: string;
  estadoAtencion: string;
  estadoNegocio: string;
  page: number;
  limit: number;
}

export interface ExplorePage {
  // Businesses that match the filters, counting all pages
  total: number;
  page: number;
  establecimientos: ExploreBusiness[];
}
