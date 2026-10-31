import type {
  AttentionStatus,
  BusinessStatus,
  EstablishmentFormValues,
  SalesChannelType,
  Zone
} from './types';

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

// Values are the codes the API stores; labels are what people read.
export const ZONE_OPTIONS: Option<Zone>[] = [
  { value: 'punto_fijo', label: 'Punto fijo' },
  { value: 'movil', label: 'Móvil' }
];

export const ATTENTION_STATUS_OPTIONS: Option<AttentionStatus>[] = [
  { value: 'abierto', label: 'Abierto' },
  { value: 'cerrado', label: 'Cerrado' }
];

export const BUSINESS_STATUS_OPTIONS: Option<BusinessStatus>[] = [
  { value: 'normal', label: 'Funcionando normalmente' },
  { value: 'parcial', label: 'Funcionando parcialmente' },
  { value: 'solo_domicilios', label: 'Solo domicilios' },
  { value: 'cerrado_temporalmente', label: 'Cerrado temporalmente' },
  { value: 'en_recuperacion', label: 'En recuperación' }
];

export const SALES_CHANNEL_OPTIONS: Option<SalesChannelType>[] = [
  { value: 'presencial', label: 'Atención presencial' },
  { value: 'domicilios', label: 'Domicilios' },
  { value: 'whatsapp', label: 'Pedidos por WhatsApp' },
  { value: 'instagram', label: 'Pedidos por Instagram' },
  { value: 'web', label: 'Pedidos por página web' },
  { value: 'rappi', label: 'Rappi' }
];

// Limits kept in sync with the backend validator so errors show up before sending the request
export const LIMITS = {
  nombre: { min: 2, max: 100 },
  descripcion: { min: 10, max: 500 },
  direccion: { min: 2, max: 150 },
  barrioSector: { min: 2, max: 80 },
  horario: { min: 3, max: 200 },
  redesSociales: 10,
  redName: 30,
  redLink: 200
} as const;

export const EMPTY_FORM_VALUES: EstablishmentFormValues = {
  nombre: '',
  nit: '',
  descripcion: '',
  categoriaId: '',
  direccion: '',
  barrioSector: '',
  zona: '',
  telefono: '',
  correo: '',
  horario: '',
  estadoAtencion: '',
  estadoNegocio: '',
  redesSociales: [],
  canalesVenta: []
};
