import { api } from '../../shared/services/api';
import type { EstablishmentStatistics } from '../types';

// Administrator-only endpoint: the Bearer token is added by the shared axios instance
const STATISTICS_URL = '/statistics/establishments';

// Figures about the registered establishments 
export async function getEstablishmentStatistics(): Promise<EstablishmentStatistics> {
  const { data } = await api.get<EstablishmentStatistics>(STATISTICS_URL);
  return data;
}
