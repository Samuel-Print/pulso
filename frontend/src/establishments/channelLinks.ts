// Sales channels that the merchant links with a URL (the "Canales de venta" screen).
// "presencial" and "domicilios" have no link to edit here, so they are not listed.
// The link rules mirror CHANNEL_FORMATS in backend/src/establishments/establishment.validator.js:
// the backend is the final judge, these checks only show the error before sending the request.

import type { SalesChannelType } from './types';

export type LinkChannelType = Extract<SalesChannelType, 'rappi' | 'whatsapp' | 'instagram' | 'web'>;

export interface LinkChannelConfig {
  tipo: LinkChannelType;
  nombre: string;
  // Line under the name in the editor card
  descripcion: string;
  // Letter shown in the avatar (the web channel uses an icon instead)
  inicial?: string;
  placeholder: string;
  // Line under the name in the "Pídele directo" button the citizen sees
  pista: string;
  // What to write when the link is not valid
  ayuda: string;
}

// Order of the cards in the editor
export const LINK_CHANNELS: LinkChannelConfig[] = [
  {
    tipo: 'rappi',
    nombre: 'Rappi',
    descripcion: 'Domicilios con Rappi',
    inicial: 'R',
    placeholder: 'https://rappi.com.co/tiendas/mi-negocio',
    pista: 'Pide con domicilio',
    ayuda: 'Escribe el enlace de tu tienda en Rappi, por ejemplo https://rappi.com.co/tiendas/mi-negocio.'
  },
  {
    tipo: 'whatsapp',
    nombre: 'WhatsApp',
    descripcion: 'Pedidos por WhatsApp',
    inicial: 'W',
    placeholder: 'https://wa.me/573001234567',
    pista: 'Escríbele y pide directo',
    ayuda: 'Escribe tu número con el indicativo (57…) o un enlace como https://wa.me/573001234567.'
  },
  {
    tipo: 'instagram',
    nombre: 'Instagram',
    descripcion: 'Pedidos por Instagram',
    inicial: 'I',
    placeholder: 'https://instagram.com/mi_negocio',
    pista: 'Mira su catálogo y novedades',
    ayuda: 'Escribe el enlace de tu perfil, por ejemplo https://instagram.com/mi_negocio.'
  },
  {
    tipo: 'web',
    nombre: 'Página web',
    descripcion: 'Pedidos por página web',
    placeholder: 'Agregar enlace',
    pista: 'Visita su tienda en línea',
    ayuda: 'Escribe la dirección de tu página, por ejemplo https://www.minegocio.com.'
  }
];

// Order of the buttons in the citizen preview (the same one EstablishmentDetail uses)
export const PREVIEW_ORDER: LinkChannelType[] = ['whatsapp', 'rappi', 'instagram', 'web'];

const LINK_CHANNEL_TYPES: SalesChannelType[] = LINK_CHANNELS.map((channel) => channel.tipo);

// True for the channels that are edited with a link on this screen
export const isLinkChannel = (tipo: SalesChannelType): tipo is LinkChannelType =>
  LINK_CHANNEL_TYPES.includes(tipo);

export const MAX_LINK_LENGTH = 200;

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:\/\//i;
const PHONE_ONLY = /^\+?[\d\s().-]+$/;

// Cleans what the merchant typed so the common shortcuts work:
//   WhatsApp:  "300 000 0001" or "+57 300 000 0001"  ->  https://wa.me/573000000001
//   Instagram: "@mi_negocio"                          ->  https://instagram.com/mi_negocio
//   Any:       "rappi.com.co/tiendas/x"               ->  https://rappi.com.co/tiendas/x
export function normalizeLink(tipo: LinkChannelType, raw: string): string {
  const text = raw.trim();
  if (!text) return '';

  if (tipo === 'whatsapp' && PHONE_ONLY.test(text)) {
    const digits = text.replace(/\D/g, '');
    // 57 is the country code of Colombia
    if (digits.length === 10) return `https://wa.me/57${digits}`;
    if (digits.length === 12 && digits.startsWith('57')) return `https://wa.me/${digits}`;
    return text;
  }

  if (tipo === 'instagram' && text.startsWith('@')) {
    return `https://instagram.com/${text.slice(1)}`;
  }

  return HAS_SCHEME.test(text) ? text : `https://${text}`;
}

function parseUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
}

const isHost = (url: URL, hosts: string[]) =>
  hosts.some((host) => url.hostname === host || url.hostname === `www.${host}`);

const URL_RULES: Record<LinkChannelType, (url: URL) => boolean> = {
  whatsapp: (url) =>
    (url.hostname === 'wa.me' && /^\/\d{8,15}\/?$/.test(url.pathname)) ||
    (isHost(url, ['api.whatsapp.com']) && /^\d{8,15}$/.test(url.searchParams.get('phone') ?? '')),
  instagram: (url) =>
    isHost(url, ['instagram.com', 'instagr.am']) && /^\/[A-Za-z0-9._]{1,30}\/?$/.test(url.pathname),
  rappi: (url) => isHost(url, ['rappi.com.co', 'rappi.com']) && url.pathname.replace(/\//g, '').length > 0,
  web: () => true
};

// Returns the error message to show under the field, or '' when the link is valid.
// An empty link is valid here: it just means the channel is not connected
export function validateLink(config: LinkChannelConfig, raw: string): string {
  const text = normalizeLink(config.tipo, raw);
  if (!text) return '';

  if (text.length > MAX_LINK_LENGTH) {
    return `El enlace no puede superar los ${MAX_LINK_LENGTH} caracteres.`;
  }

  const url = parseUrl(text);
  return url && URL_RULES[config.tipo](url) ? '' : config.ayuda;
}
