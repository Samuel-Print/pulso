import { api } from '../../shared/services/api';
import type {
  Category,
  OwnBusiness,
  OwnBusinessDetail,
  CreateEstablishmentPayload,
  CreateEstablishmentResponse,
  SalesChannelType,
  SocialNetworkInput
} from '../types';

const ESTABLISHMENTS_URL = '/establishments';

// Sends the registration of a new establishment. The owner is taken from the token on the server.
export async function createEstablishment(
  payload: CreateEstablishmentPayload
): Promise<CreateEstablishmentResponse> {
  const { data } = await api.post<CreateEstablishmentResponse>(ESTABLISHMENTS_URL, payload);
  return data;
}

interface RawCategory {
  _id?: string;
  id?: string;
  nombre?: string;
}

// Reads the active categories used to fill the category selector.
// The list can arrive as a bare array or wrapped in { categorias }, and each item
// can identify itself with "_id" or "id"; anything without an id and a name is dropped.
export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<RawCategory[] | { categorias: RawCategory[] }>(
    `${ESTABLISHMENTS_URL}/categories`
  );
  const list = Array.isArray(data) ? data : data.categorias;

  return (list ?? []).flatMap((item) => {
    const id = item._id ?? item.id;
    return id && item.nombre ? [{ id, nombre: item.nombre }] : [];
  });
}

interface RawOwnBusiness extends Omit<OwnBusiness, 'categoria' | 'activo'> {
  categoriaId?: { nombre?: string } | string | null;
  activo?: boolean;
}

// All the businesses of the signed-in user, enabled and disabled (GET /establishments/propios).
// The category arrives populated as { _id, nombre }
export async function listOwnBusinesses(): Promise<OwnBusiness[]> {
  const { data } = await api.get<{ establecimientos?: RawOwnBusiness[] }>(`${ESTABLISHMENTS_URL}/propios`);

  return (data.establecimientos ?? []).map(({ categoriaId, activo, ...rest }) => ({
    ...rest,
    categoria: typeof categoriaId === 'object' && categoriaId ? (categoriaId.nombre ?? '') : '',
    activo: activo !== false
  }));
}

// Disables or enables a business. Nothing is deleted: only the "activo" flag changes
export async function setBusinessEnabled(id: string, enabled: boolean): Promise<void> {
  await api.patch(`${ESTABLISHMENTS_URL}/${id}/${enabled ? 'habilitar' : 'deshabilitar'}`);
}

interface RawOwnBusinessDetail extends Omit<OwnBusinessDetail, 'categoria' | 'ubicacion' | 'canalesVenta' | 'redesSociales' | 'activo'> {
  categoriaId?: { nombre?: string } | string | null;
  // GeoJSON: MongoDB stores [longitude, latitude]
  ubicacion?: { coordinates?: number[] } | null;
  canalesVenta?: { tipo: SalesChannelType; enlace?: string; activo?: boolean }[];
  redesSociales?: SocialNetworkInput[];
  activo?: boolean;
}

// The full record of one of the user's businesses, enabled or disabled (GET /establishments/propios/:id)
export async function getOwnBusiness(id: string): Promise<OwnBusinessDetail> {
  const { data } = await api.get<{ establecimiento: RawOwnBusinessDetail }>(`${ESTABLISHMENTS_URL}/propios/${id}`);
  const { categoriaId, ubicacion, canalesVenta, redesSociales, activo, ...rest } = data.establecimiento;
  const [lng, lat] = ubicacion?.coordinates ?? [];

  return {
    ...rest,
    categoria: typeof categoriaId === 'object' && categoriaId ? (categoriaId.nombre ?? '') : '',
    ubicacion: typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : undefined,
    canalesVenta: (canalesVenta ?? []).map((c) => ({ tipo: c.tipo, enlace: c.enlace ?? '', activo: c.activo !== false })),
    redesSociales: redesSociales ?? [],
    activo: activo !== false
  };
}
