import { api } from '../../shared/services/api';
import type { ApiSearchResponse, MapEstablishment } from '../types';
import { toMapEstablishment } from './mapService';

// Public endpoint (ADM-20, VEN-21, CLI-03): searches by name and by related information
const SEARCH_URL = '/establishments/search';

export async function searchEstablishments(term: string, signal?: AbortSignal): Promise<MapEstablishment[]> {
  const { data } = await api.get<ApiSearchResponse>(SEARCH_URL, { params: { q: term }, signal });

  return (data.establecimientos ?? []).map((item) => ({
    // The screen components need numbers: the real ones when they exist, 0 when the business has no location
    ...toMapEstablishment({ ...item, lat: item.lat ?? 0, lng: item.lng ?? 0 }),
    sinUbicacion: item.lat === null || item.lng === null
  }));
}