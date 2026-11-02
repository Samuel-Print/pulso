import { api } from '../../shared/services/api';
import type {
  Category,
  CreateEstablishmentPayload,
  CreateEstablishmentResponse
} from '../types';

const ESTABLISHMENTS_URL = '/api/establishments';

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
