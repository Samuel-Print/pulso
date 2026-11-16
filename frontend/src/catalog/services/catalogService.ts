import axios from 'axios';
import { api } from '../../shared/services/api';
import type { BusinessStatus } from '../../establishments/types';
import type {
  CreateProductInput,
  GetProductResponse,
  IncompleteProduct,
  ListProductsResponse,
  ListPublishedResponse,
  OwnEstablishment,
  PublicationState,
  PublishCatalogResponse,
  PublishProductResponse,
  SaveProductResponse,
  UpdateProductInput,
} from '../types';

// Paths are relative to the API base URL, which already ends in "/api"
const CATALOG_URL = '/catalog';
const ESTABLISHMENTS_URL = '/establishments';

// Builds the multipart body. Photos travel in the "fotos" field (one entry per file),
// which is the name multer expects in backend/src/catalog/catalog.upload.js
function toFormData(fields: Record<string, string | undefined>, files: File[] = []): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) form.append(key, value);
  }
  files.forEach((file) => form.append('fotos', file));
  return form;
}

interface RawEstablishment {
  _id: string;
  nombre: string;
  estadoNegocio: BusinessStatus;
  activo?: boolean;
}

// Establishments of the signed-in seller. A product always belongs to one of them
export async function getOwnEstablishments(): Promise<OwnEstablishment[]> {
  const { data } = await api.get<{ establecimientos?: RawEstablishment[] }>(
    `${ESTABLISHMENTS_URL}/propios`
  );
  // The backend only accepts products for active establishments
  return (data.establecimientos ?? [])
    .filter((item) => item.activo !== false)
    .map(({ _id, nombre, estadoNegocio }) => ({ _id, nombre, estadoNegocio }));
}

// Active categories of the "categorias" collection, for the category selector.
// A product saves the category NAME (the "categoria" field is a string in the database)
export async function getProductCategories(): Promise<string[]> {
  const { data } = await api.get<{ categorias?: { _id: string; nombre: string }[] }>(
    `${CATALOG_URL}/categorias`
  );
  return (data.categorias ?? []).map((item) => item.nombre);
}

// POST /catalog/productos: saves the product as a draft. Empty optional fields are not sent
export async function createProduct(input: CreateProductInput): Promise<SaveProductResponse> {
  const form = toFormData(
    {
      establecimientoId: input.establecimientoId,
      nombre: input.nombre,
      descripcion: input.descripcion || undefined,
      categoria: input.categoria || undefined,
      precio: input.precio || undefined,
    },
    input.fotos
  );
  const { data } = await api.post<SaveProductResponse>(`${CATALOG_URL}/productos`, form);
  return data;
}

// PATCH /catalog/productos/:id: only the fields received change. New photos are added and
// "fotosEliminar" lists the paths of the photos to remove
export async function updateProduct(
  id: string,
  { cambios, nuevasFotos, fotosEliminar }: UpdateProductInput
): Promise<SaveProductResponse> {
  const form = toFormData(
    {
      ...cambios,
      fotosEliminar: fotosEliminar.length > 0 ? JSON.stringify(fotosEliminar) : undefined,
    },
    nuevasFotos
  );
  const { data } = await api.patch<SaveProductResponse>(`${CATALOG_URL}/productos/${id}`, form);
  return data;
}

// GET /catalog/productos?establecimientoId=...: catalog of one establishment, to review it
export async function listOwnProducts(
  establecimientoId: string,
  estadoPublicacion?: PublicationState
): Promise<ListProductsResponse> {
  const { data } = await api.get<ListProductsResponse>(`${CATALOG_URL}/productos`, {
    params: { establecimientoId, estadoPublicacion },
  });
  return data;
}

// GET /catalog/productos/:id
export async function getOwnProduct(id: string): Promise<GetProductResponse> {
  const { data } = await api.get<GetProductResponse>(`${CATALOG_URL}/productos/${id}`);
  return data;
}

// POST /catalog/productos/:id/publicar
export async function publishProduct(id: string): Promise<PublishProductResponse> {
  const { data } = await api.post<PublishProductResponse>(`${CATALOG_URL}/productos/${id}/publicar`);
  return data;
}

// POST /catalog/establecimientos/:id/publicar: all or nothing
export async function publishCatalog(establecimientoId: string): Promise<PublishCatalogResponse> {
  const { data } = await api.post<PublishCatalogResponse>(
    `${CATALOG_URL}/establecimientos/${establecimientoId}/publicar`
  );
  return data;
}

// When publishing the whole catalog is rejected, the backend answers 400 with the list of
// incomplete products in "productosIncompletos" (not in "errores"), so it is read here
export function getIncompleteProducts(error: unknown): IncompleteProduct[] {
  if (!axios.isAxiosError(error)) return [];
  const list = (error.response?.data as { productosIncompletos?: unknown } | undefined)
    ?.productosIncompletos;
  return Array.isArray(list) ? (list as IncompleteProduct[]) : [];
}

// GET /catalog/publico/establecimientos/:id/productos (public, no login).
// Ready for the mini-store: only published and active products come back
export async function getPublishedProducts(
  establecimientoId: string,
  categoria?: string
): Promise<ListPublishedResponse> {
  const { data } = await api.get<ListPublishedResponse>(
    `${CATALOG_URL}/publico/establecimientos/${establecimientoId}/productos`,
    { params: { categoria } }
  );
  return data;
}
