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
