import { useState } from 'react';
import { Button, Footer, Input, Message, Modal, Navbar } from './shared/components';

function App() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1 mx-auto flex max-w-md flex-col gap-4 bg-surface-paper p-8">
        <Input label="Correo electrónico" type="email" />

        <Input
          label="Contraseña"
          type="password"
          error="La contraseña es obligatoria"
        />

        <Message variant="success">Cuenta creada</Message>

        <Message variant="error">
          Los datos ingresados no son válidos
        </Message>

        <Button fullWidth onClick={() => setOpen(true)}>
          Abrir ventana
        </Button>

        <Button fullWidth disabled>
          Completa la contraseña
        </Button>
      </main> 

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Confirmar"
      >
        ¿Seguro que quieres continuar?
      </Modal> 

      <Footer />
    </div>
  );
}

export default App;