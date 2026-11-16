import { api } from '../../shared/services/api';
import type { SalesChannel, SalesChannelType } from '../types';

const OWN_URL = '/establishments/propios';

interface RawChannel {
  tipo: SalesChannelType;
  enlace?: string;
  activo?: boolean;
}

interface EstablishmentWithChannels {
  establecimiento?: { canalesVenta?: RawChannel[] };
}

// The database allows channels without "enlace" or "activo": here they get a default value
const toChannels = (list: RawChannel[] | undefined): SalesChannel[] =>
  (list ?? []).map(({ tipo, enlace, activo }) => ({
    tipo,
    enlace: enlace ?? '',
    activo: activo !== false
  }));

// Channels linked to one of the seller's establishments (GET /establishments/propios/:id)
export async function getSalesChannels(establishmentId: string): Promise<SalesChannel[]> {
  const { data } = await api.get<EstablishmentWithChannels>(`${OWN_URL}/${establishmentId}`);
  return toChannels(data.establecimiento?.canalesVenta);
}

// Replaces the whole list of channels (PUT /establishments/propios/:id/canales-venta).
// Whatever is not in "channels" is removed, so the caller must send the channels it does not edit too
export async function saveSalesChannels(
  establishmentId: string,
  channels: SalesChannel[]
): Promise<SalesChannel[]> {
  const { data } = await api.put<EstablishmentWithChannels>(`${OWN_URL}/${establishmentId}/canales-venta`, {
    canalesVenta: channels
  });
  return toChannels(data.establecimiento?.canalesVenta);
}
