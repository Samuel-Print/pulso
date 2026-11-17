import { useOutletContext } from 'react-router-dom';
import type { Usuario } from '../../auth/services/authApi';
import type { OwnEstablishment } from '../../catalog/types';

// What SellerLayout shares with every page drawn inside it
export interface PanelContext {
  // Signed-in user (always present: the layout redirects to the login otherwise)
  usuario: Usuario;
  // Updates the stored user and the sidebar (e.g. after changing the name)
  actualizarUsuario: (cambios: Partial<Usuario>) => void;
  // Active businesses of the seller (GET /establishments/propios)
  negocios: OwnEstablishment[];
  // Business selected in the sidebar ('' while there is none)
  negocioActivoId: string;
  // Selects a business (same as clicking its card in the sidebar)
  seleccionarNegocio: (id: string) => void;
  cargandoNegocios: boolean;
  errorNegocios: string | null;
  // Asks the API again for the businesses (e.g. after registering a new one)
  recargarNegocios: () => void;
}

// Hook for the pages of the panel: const { usuario, actualizarUsuario } = usePanel();
export function usePanel() {
  return useOutletContext<PanelContext>();
}