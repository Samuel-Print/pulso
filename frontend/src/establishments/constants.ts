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

export interface BusinessStatusOption extends Option<BusinessStatus> {
  // Short explanation shown under the label of each status card
  description: string;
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

export const BUSINESS_STATUS_OPTIONS: BusinessStatusOption[] = [
  { value: 'normal', label: 'Funcionando normalmente', description: 'Atiendes con normalidad' },
  { value: 'parcial', label: 'Funcionando parcialmente', description: 'Algunos productos u horarios' },
  { value: 'solo_domicilios', label: 'Solo domicilios', description: 'Solo entregas, sin atención en local' },
  { value: 'cerrado_temporalmente', label: 'Cerrado temporalmente', description: 'No atiendes por ahora' },
  { value: 'en_recuperacion', label: 'En recuperación', description: 'Reabriendo poco a poco' }
];

// Tailwind classes of each business status, written out in full so they are generated at build time:
// the colored dot, the soft tint for tags, and the tint and border applied to a checked status card.
export const BUSINESS_STATUS_STYLES: Record<
  BusinessStatus,
  { dot: string; tint: string; checkedTint: string; checkedBorder: string }
> = {
  normal: {
    dot: 'bg-status-normal',
    tint: 'bg-status-normal-tint',
    checkedTint: 'has-checked:bg-status-normal-tint',
    checkedBorder: 'has-checked:border-status-normal'
  },
  parcial: {
    dot: 'bg-status-parcial',
    tint: 'bg-status-parcial-tint',
    checkedTint: 'has-checked:bg-status-parcial-tint',
    checkedBorder: 'has-checked:border-status-parcial'
  },
  solo_domicilios: {
    dot: 'bg-status-domicilios',
    tint: 'bg-status-domicilios-tint',
    checkedTint: 'has-checked:bg-status-domicilios-tint',
    checkedBorder: 'has-checked:border-status-domicilios'
  },
  cerrado_temporalmente: {
    dot: 'bg-status-cerrado',
    tint: 'bg-status-cerrado-tint',
    checkedTint: 'has-checked:bg-status-cerrado-tint',
    checkedBorder: 'has-checked:border-status-cerrado'
  },
  en_recuperacion: {
    dot: 'bg-status-recuperacion',
    tint: 'bg-status-recuperacion-tint',
    checkedTint: 'has-checked:bg-status-recuperacion-tint',
    checkedBorder: 'has-checked:border-status-recuperacion'
  }
};

// Channels the API accepts today. "Pedidos para recoger" and "Otra modalidad" appear in the design
// but are not part of the backend list yet (see SALES_CHANNEL_TYPES in the API constants).
export const SALES_CHANNEL_OPTIONS: Option<SalesChannelType>[] = [
  { value: 'presencial', label: 'Atención presencial' },
  { value: 'domicilios', label: 'Domicilios' },
  { value: 'whatsapp', label: 'Pedidos por WhatsApp' },
  { value: 'instagram', label: 'Pedidos por Instagram' },
  { value: 'web', label: 'Pedidos por página web' }
];

// Short codes shown in the citizen preview card
export const CHANNEL_ABBREVIATIONS: Record<SalesChannelType, string> = {
  presencial: 'LOCAL',
  domicilios: 'DOM',
  whatsapp: 'WA',
  instagram: 'IG',
  web: 'WEB',
  rappi: 'RAPPI'
};

// Name saved for the free "other network or website" link
export const OTHER_NETWORK_NAME = 'Otra red o web';

// Limits kept in sync with the backend validator so errors show up before sending the request
export const LIMITS = {
  nombre: { min: 2, max: 100 },
  descripcion: { min: 10, max: 500 },
  direccion: { min: 2, max: 150 },
  barrioSector: { min: 2, max: 80 },
  horario: { min: 3, max: 200 },
  redLink: 200
} as const;

export const EMPTY_FORM_VALUES: EstablishmentFormValues = {
  nombre: '',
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
  instagram: '',
  otraRed: '',
  canalesVenta: []
};
