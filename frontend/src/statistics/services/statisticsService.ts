import { api } from '../../shared/services/api';
import type { EstablishmentStatistics, ReactivationData } from '../types';

// Administrator-only endpoint: the Bearer token is added by the shared axios instance
const STATISTICS_URL = '/statistics/establishments';
const REACTIVATION_URL = '/statistics/reactivation';

// Figures about the registered establishments 
export async function getEstablishmentStatistics(): Promise<EstablishmentStatistics> {
  const { data } = await api.get<EstablishmentStatistics>(STATISTICS_URL);
  return data;
}

// Establishment counts per neighborhood grouped as closed / recovering / active
export async function getReactivationData(): Promise<ReactivationData> {
  const { data } = await api.get<ReactivationData>(REACTIVATION_URL);
  return data;
}
