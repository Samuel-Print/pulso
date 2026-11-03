import { useOutletContext } from 'react-router-dom';
import type { Usuario } from '../../auth/services/authApi';

// What SellerLayout shares with every page drawn inside it
export interface PanelContext {
  // Signed-in user (always present: the layout redirects to the login otherwise)
  usuario: Usuario;
  // Updates the stored user and the sidebar (e.g. after changing the name)
  actualizarUsuario: (cambios: Partial<Usuario>) => void;
}

// Hook for the pages of the panel: const { usuario, actualizarUsuario } = usePanel();
export function usePanel() {
  return useOutletContext<PanelContext>();
}