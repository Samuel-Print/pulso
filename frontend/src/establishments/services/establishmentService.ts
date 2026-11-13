import { api } from '../../shared/services/api';
import type {
  Category,
  OwnBusiness,
  OwnBusinessDetail,
  CreateEstablishmentPayload,
  CreateEstablishmentResponse,
  UpdateEstablishmentPayload,
  UpdateEstablishmentResponse,
  ExploreBusiness,
  ExploreBusinessDetail,
  ExplorePage,
  ExploreQuery,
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

interface RawOwnBusinessDetail extends Omit<OwnBusinessDetail, 'categoria' | 'categoriaId' | 'ubicacion' | 'canalesVenta' | 'redesSociales' | 'activo'> {
  // Populated by the API as { _id, nombre }
  categoriaId?: { _id?: string; nombre?: string } | string | null;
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
    categoriaId: typeof categoriaId === 'string' ? categoriaId : (categoriaId?._id ?? ''),
    categoria: typeof categoriaId === 'object' && categoriaId ? (categoriaId.nombre ?? '') : '',
    ubicacion: typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : undefined,
    canalesVenta: (canalesVenta ?? []).map((c) => ({ tipo: c.tipo, enlace: c.enlace ?? '', activo: c.activo !== false })),
    redesSociales: redesSociales ?? [],
    activo: activo !== false
  };
}

// Saves the edit of one of the user's businesses (PATCH /establishments/propios/:id).
// Only the fields sent change; the owner is taken from the token, so someone else's business answers 404
export async function updateEstablishment(
  id: string,
  payload: UpdateEstablishmentPayload
): Promise<UpdateEstablishmentResponse> {
  const { data } = await api.patch<UpdateEstablishmentResponse>(`${ESTABLISHMENTS_URL}/propios/${id}`, payload);
  return data;
}

// Every enabled business of the platform, newest update first (GET /establishments/explorar).
// Read only. Empty filters are not sent, so the API treats them as "all"
export async function exploreBusinesses(query: ExploreQuery, signal?: AbortSignal): Promise<ExplorePage> {
  const params = Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '' && value !== undefined));
  const { data } = await api.get<{ total?: number; page?: number; establecimientos?: ExploreBusiness[] }>(
    `${ESTABLISHMENTS_URL}/explorar`,
    { params, signal }
  );

  return {
    total: data.total ?? 0,
    page: data.page ?? query.page,
    establecimientos: data.establecimientos ?? []
  };
}

// Active categories (id + name) for the category filter of the explore list
export async function listCategoryOptions(): Promise<Category[]> {
  const { data } = await api.get<{ categorias?: { _id: string; nombre: string }[] }>('/catalog/categorias');
  return (data.categorias ?? []).map((item) => ({ id: item._id, nombre: item.nombre }));
}

// Read-only detail of any enabled business (GET /establishments/explorar/:id)
export async function getExploreBusiness(id: string): Promise<ExploreBusinessDetail> {
  const { data } = await api.get<{ establecimiento: ExploreBusinessDetail }>(`${ESTABLISHMENTS_URL}/explorar/${id}`);
  return data.establecimiento;
}
