import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '../../shared/components';
import { usePanel } from '../../shared/layouts/usePanel';
import { ApiError } from '../../auth/services/authApi';
import {
  actualizarPerfil,
  getPerfil
} from '../services/accountApi';
import type { ActualizarPerfilPayload, PerfilUsuario } from '../services/accountApi';
import { clearSession } from '../../auth/services/authStorage';
import { esAdministrador } from '../../auth/utils/roles';
import { EMAIL_REGEX } from '../../auth/utils/validation';

// Reusable classes (Tailwind)
// Same limits as the backend (users.validation.js)
const NOMBRE_MAX_LENGTH = 100;
const TELEFONO_REGEX = /^\d{7,15}$/;

const cardClass = 'rounded-3xl bg-surface-white p-6 lg:p-10';
const sideCardClass = 'rounded-3xl bg-surface-white p-6 lg:p-8';
const h2Class = 'font-display text-[26px] leading-tight font-bold tracking-tight text-brand-ink';
const buttonBase =
  'inline-flex h-14 items-center justify-center rounded-full px-8 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:cursor-not-allowed';
const primaryButton = `${buttonBase} bg-brand-accent text-brand-ink hover:bg-brand-accent-hover disabled:bg-surface-chip disabled:text-mute`;
const outlineButton = `${buttonBase} h-12 border border-line-border bg-surface-white text-brand-ink hover:border-brand-ink`;

// Message to show for any error: the one sent by the backend (ApiError) or a generic one
const mensajeDe = (err: unknown) => (err instanceof ApiError ? err.message : 'Ocurrió un error inesperado');

// Errors per field. The keys are the names of the fields of the form
type Errores = Record<string, string>;

export default function MyAccountPage() {
  const navigate = useNavigate();
  // The signed-in user comes from SellerLayout; it decides what this page shows by role
  const { usuario, actualizarUsuario } = usePanel();

  // Role rules (they match the backend, see CAMPOS_EDITABLES in users.validation.js):
  // - Seller: edits name, email and phone.
  // - Administrator: edits name and phone only; the email is read-only.
  // The document (type and number) is shown to both roles and is never editable
  const puedeEditarCorreo = !esAdministrador(usuario.rol);

  // ---------- State ----------
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null); // Data as stored in the backend
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const [form, setForm] = useState({ nombreCompleto: '', correo: '', telefono: '' });
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);

  // ---------- Load the profile ----------
  useEffect(() => {
    // "activo" avoids updating the state if the page is closed before the answer arrives
    let activo = true;

    getPerfil()
      .then((datos) => {
        if (!activo) return;
        setPerfil(datos);
        setForm({
          nombreCompleto: datos.nombreCompleto,
          correo: datos.correo,
          telefono: datos.telefono ?? ''
        });
      })
      .catch((err) => {
        if (!activo) return;
        toast.error(mensajeDe(err));
        // The token expired or is invalid: close the session
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
        }
      })
      .finally(() => {
        if (activo) setCargandoPerfil(false);
      });

    return () => {
      activo = false;
    };
  }, [navigate]);

  // ---------- Handlers that update one field ----------
  // Also removes the error of that field, since the user is correcting it
  const quitarError = (campo: string) =>
    setErrores((prev) => {
      const copia = { ...prev };
      delete copia[campo];
      return copia;
    });

  const setDato = (campo: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    quitarError(campo);
  };

  // ---------- What changed ----------
  const datosCambiaron =
    perfil !== null &&
    (form.nombreCompleto.trim() !== perfil.nombreCompleto ||
      (puedeEditarCorreo && form.correo.trim() !== perfil.correo) ||
      form.telefono.trim() !== (perfil.telefono ?? ''));
  // "Guardar cambios" is enabled only when there is something to save
  const hayCambios = datosCambiaron;

  // ---------- Validation ----------
  const validar = (): Errores => {
    const e: Errores = {};

    if (!form.nombreCompleto.trim()) e.nombreCompleto = 'Escribe tu nombre completo';
    else if (form.nombreCompleto.trim().length > NOMBRE_MAX_LENGTH) e.nombreCompleto = 'El nombre es demasiado largo (máximo 100 caracteres)';

    if (puedeEditarCorreo && !EMAIL_REGEX.test(form.correo.trim())) e.correo = 'Escribe un correo válido';

    // Same rule as the backend: only digits, between 7 and 15
    if (!form.telefono.trim()) e.telefono = 'Escribe tu teléfono';
    else if (!TELEFONO_REGEX.test(form.telefono.trim())) e.telefono = 'Solo números, entre 7 y 15 dígitos';

    return e;
  };

  // ---------- Save ----------
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!perfil || guardando || !hayCambios) return;

    const nuevosErrores = validar();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setGuardando(true);
    try {
      // Personal data
      if (datosCambiaron) {
        // Only the fields that changed AND that this role can edit: the backend
        // answers 400 if any other field is sent
        const datos: ActualizarPerfilPayload = {};
        if (form.nombreCompleto.trim() !== perfil.nombreCompleto) datos.nombreCompleto = form.nombreCompleto.trim();
        if (puedeEditarCorreo && form.correo.trim() !== perfil.correo) datos.correo = form.correo.trim().toLowerCase();
        if (form.telefono.trim() !== (perfil.telefono ?? '')) datos.telefono = form.telefono.trim();

        await actualizarPerfil(datos);
        setPerfil({ ...perfil, ...datos });
        // Refreshes the name in the sidebar and in the stored session (only what changed)
        actualizarUsuario({
          ...(datos.nombreCompleto !== undefined && { nombreCompleto: datos.nombreCompleto }),
          ...(datos.correo !== undefined && { correo: datos.correo })
        });
      }

      toast.success('Cambios guardados');
    } catch (err) {
      // Validation errors per field sent by the backend (400) are shown under each input
      if (err instanceof ApiError && err.errores) setErrores(err.errores);
      toast.error(mensajeDe(err));
    } finally {
      setGuardando(false);
    }
  };

  // ---------- Log out and disable ----------
  const cerrarSesion = () => {
    clearSession();
    navigate('/login', { replace: true });
  };

  // ---------- Document: type and full number (HU-04 criteria 3 and 4) ----------
  const documento = perfil ? `${perfil.tipoDocumento} ${perfil.numeroDocumento}` : '';

  return (
    // "italic" follows the design of this screen (same as the access screens). Remove it if you do not want it
    <div className="mx-auto max-w-[1440px] italic text-brand-ink lg:px-8 lg:py-4">
      <header className="mb-8">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.15em] text-mute">Mi cuenta</p>
        <h1 className="font-display text-5xl leading-none font-bold tracking-tighter">Mi cuenta</h1>
        <p className="mt-3 text-lg text-mute">Tus datos de acceso y contacto.</p>
      </header>

      {cargandoPerfil ? (
        <p className="text-mute">Cargando tu cuenta…</p>
      ) : !perfil ? (
        <p className="text-mute">No pudimos cargar tus datos. Recarga la página para intentarlo de nuevo.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          {/* ---------- Left card: personal data ---------- */}
          <form onSubmit={onSubmit} noValidate className={cardClass}>
            <h2 className={h2Class}>Datos personales</h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input
                label="Nombre completo"
                value={form.nombreCompleto}
                onChange={setDato('nombreCompleto')}
                autoComplete="name"
                error={errores.nombreCompleto}
              />
              <Input
                label="Correo"
                type="email"
                value={form.correo}
                onChange={setDato('correo')}
                autoComplete="email"
                readOnly={!puedeEditarCorreo}
                hint={puedeEditarCorreo ? undefined : 'El correo de un administrador no se puede cambiar.'}
                error={errores.correo}
              />
              <Input
                label="Teléfono"
                type="tel"
                value={form.telefono}
                onChange={setDato('telefono')}
                autoComplete="tel"
                inputMode="numeric"
                error={errores.telefono}
              />
              {/* The document cannot be edited */}
              <Input label="Documento" value={documento} readOnly />
            </div>

            <div className="mt-6 flex justify-end">
              <button type="submit" disabled={guardando || !hayCambios} className={primaryButton}>
                {guardando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>

          {/* ---------- Right column ---------- */}
          <div className="flex flex-col gap-6">
            <section className={sideCardClass}>
              <h2 className={h2Class}>Cerrar sesión</h2>
              <p className="mt-2 mb-5 text-mute">Saldrás de Pulso en este dispositivo.</p>
              <button type="button" onClick={cerrarSesion} className={outlineButton}>
                Cerrar sesión
              </button>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}