import { Button, Modal } from '../../shared/components';
import type { Account } from '../types';

interface DisableAccountModalProps {
  // Account waiting for the confirmation. null = the modal is closed
  account: Account | null;
  // The request is in flight: the buttons are locked
  loading: boolean;
  onCancel: () => void;
  onConfirm: (account: Account) => void;
}

// Confirmation shown before disabling an account: the person will not be able to sign in
export function DisableAccountModal({ account, loading, onCancel, onConfirm }: DisableAccountModalProps) {
  return (
    <Modal
      variant="confirm"
      open={account !== null}
      onClose={onCancel}
      title={`¿Deshabilitar la cuenta de ${account?.nombreCompleto ?? 'esta persona'}?`}
      footer={
        <>
          {/* On hover only the border turns black; the background stays white */}
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={loading}
            className="hover:border-brand-ink hover:bg-surface-white"
          >
            Cancelar
          </Button>

          {/* On hover the button becomes slightly transparent */}
          <Button
            loading={loading}
            onClick={() => account && onConfirm(account)}
            className="transition-opacity hover:opacity-85"
          >
            Sí, deshabilitar
          </Button>
        </>
      }
    >
      <p className="text-base leading-relaxed text-mute">
        No podrá iniciar sesión y sus negocios dejarán de mostrarse en Pulso.
      </p>
    </Modal>
  );
}