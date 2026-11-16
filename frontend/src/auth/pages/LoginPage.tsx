import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { FormEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import { Select } from '../../shared/components';
import AuthLayout from '../components/AuthLayout';
import { ApiError, login as loginRequest, register as registerRequest } from '../services/authApi';
import { DOCUMENTO_REGEX, TELEFONO_REGEX } from '../utils/validation';
import { saveSession } from '../services/authStorage';
import { esAdministrador, tieneAccesoAlPanel } from '../utils/roles';

// The page has two views that share the same form: sign in and create account
type Tab = 'login' | 'register';

// Password rules (security requirement #2).
// Each rule has a label to show and a test function that checks the typed password
const PASSWORD_RULES = [
  { id: 'len', label: 'Mínimo 8 caracteres', test: (v: string) => v.length >= 8 },
  { id: 'low', label: 'Una letra minúscula', test: (v: string) => /[a-z]/.test(v) },
  { id: 'up', label: 'Una letra mayúscula', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'num', label: 'Un número', test: (v: string) => /\d/.test(v) },
  { id: 'esp', label: 'Un carácter especial', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

// Options of the document type select
const DOCUMENT_TYPES = [
    { value: 'CC', label: 'Cédula de ciudadanía' },
    { value: 'CE', label: 'Cédula de extranjería' },
    { value: 'NIT', label: 'NIT' },
    { value: 'PASAPORTE', label: 'Pasaporte' },
];

// Valid email pattern: text + @ + text + dot + text, no spaces
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Initial (empty) values of every form field. "CC" is the default document type
const emptyForm = {
  nombreCompleto: '',
  tipoDocumento: 'CC',
  numeroDocumento: '',
  correo: '',
  telefono: '',
  contrasena: '',
};

// Reusable classes (Tailwind)
const labelText = 'mb-1.5 block text-sm font-semibold text-brand-ink';
// Inputs are shorter on mobile (h-11) and taller on desktop (lg:h-12.5), as in the design
const inputBase =
  'h-11 w-full rounded-xl border border-line-border bg-surface-white px-4 text-base text-body placeholder:text-placeholder focus:border-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-ink/15 lg:h-12.5';
const linkClass = 'font-medium text-brand-ink underline underline-offset-2 hover:text-brand-borgona';

// Error message shown under a field (same wine color as the shared Input component)
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-brand-borgona">
      {message}
    </p>
  );
}

// Checkbox from the design: dark box with a pink check mark.
// The native input is hidden with "appearance-none" and the check is an SVG shown through "peer-checked"
function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex items-start gap-3 text-sm leading-snug text-body">
      <span className="relative mt-0.5 inline-flex size-5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer size-5 cursor-pointer appearance-none rounded-md border border-line-border bg-surface-white checked:border-brand-ink checked:bg-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
        />
        {/* Check mark: invisible until the input (its "peer") is checked.
            pointer-events-none lets the click reach the input underneath */}
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-auto size-3 text-brand-accent opacity-0 peer-checked:opacity-100"
        >
          <path d="M3 8.5l3.5 3.5L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>{children}</span>
    </label>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();

  // ---------- State ----------
  const [tab, setTab] = useState<Tab>('login'); // Which view is visible
  const [form, setForm] = useState(emptyForm); // Values typed in the form
  const [errores, setErrores] = useState<Record<string, string>>({}); // Errors sent by the backend, per field
  const [aceptaTerminos, setAceptaTerminos] = useState(false); // Accepted terms and conditions
  const [aceptaDatos, setAceptaDatos] = useState(false); // Authorized personal data processing
  const [mantener, setMantener] = useState(false); // "Keep me signed in" checkbox
  const [verPass, setVerPass] = useState(false); // Show/hide the password
  const [cargando, setCargando] = useState(false); // True while a request is in progress

  // Returns an onChange handler that updates one field of the form
const set = (campo: keyof typeof emptyForm) => (e: { target: { value: string } }) => {
  setForm((f) => ({ ...f, [campo]: e.target.value }));
  // The person is fixing this field, so the backend error about it no longer applies
  setErrores((prev) => ({ ...prev, [campo]: '' }));
};

  // ---------- Password validation ----------
  // Evaluates every rule each time the password changes (memoized to avoid useless recalculations)
  const reglas = useMemo(
    () => PASSWORD_RULES.map((r) => ({ ...r, ok: r.test(form.contrasena) })),
    [form.contrasena]
  );
  const cumplidas = reglas.filter((r) => r.ok).length;
  const passwordValida = cumplidas === PASSWORD_RULES.length;

  // ---------- Form validation ----------
  // The register button is enabled only when every field is valid and both checkboxes are checked
  const registroCompleto =
    form.nombreCompleto.trim() !== '' &&
    DOCUMENTO_REGEX.test(form.numeroDocumento.trim()) &&
    EMAIL_REGEX.test(form.correo.trim()) &&
    TELEFONO_REGEX.test(form.telefono.trim()) &&
    passwordValida &&
    aceptaTerminos &&
    aceptaDatos;

  // The login button is enabled with a valid email and a non-empty password
  const loginCompleto = EMAIL_REGEX.test(form.correo.trim()) && form.contrasena !== '';

  const esRegistro = tab === 'register';

  // Live hints while typing (register only) and errors sent by the backend (the backend wins)
const errorLocal: Record<string, string> = {
  numeroDocumento:
    form.numeroDocumento.trim() !== '' && !DOCUMENTO_REGEX.test(form.numeroDocumento.trim())
      ? 'Solo números, entre 5 y 15 dígitos'
      : '',
  telefono:
    form.telefono.trim() !== '' && !TELEFONO_REGEX.test(form.telefono.trim())
      ? 'Solo números, entre 7 y 15 dígitos'
      : '',
  correo:
    form.correo.trim() !== '' && !EMAIL_REGEX.test(form.correo.trim())
      ? 'Escribe un correo válido, por ejemplo nombre@correo.com'
      : '',
};
const errorDe = (campo: string) => errores[campo] || (esRegistro ? errorLocal[campo] : '') || '';

  // Switches between sign in and create account, closing any toast that was open
  const cambiarTab = (t: Tab) => {
    setTab(t);
    toast.dismiss();
  };

  // ---------- Submit ----------
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Register: call the backend. The role is not sent; the backend always creates a seller
if (esRegistro) {
  setCargando(true);
  setErrores({});
  try {
    const data = await registerRequest({
      nombreCompleto: form.nombreCompleto.trim(),
      tipoDocumento: form.tipoDocumento,
      numeroDocumento: form.numeroDocumento.trim(),
      correo: form.correo.trim(),
      telefono: form.telefono.trim(),
      contrasena: form.contrasena,
      aceptoTerminos: aceptaTerminos,
      autorizoTratamientoDatos: aceptaDatos,
    });

    toast.success(data.mensaje);
    // Account created: go to sign in with the email already typed.
    // setTab (not cambiarTab) so the success toast is not dismissed
    setForm({ ...emptyForm, correo: form.correo.trim() });
    setAceptaTerminos(false);
    setAceptaDatos(false);
    setTab('login');
  } catch (err) {
    if (err instanceof ApiError) {
      // 400 brings errors per field; 409 means the email or the document already exist
      if (err.errores) setErrores(err.errores);
      toast.error(err.message);
    } else {
      toast.error('Ocurrió un error inesperado');
    }
  } finally {
    setCargando(false);
  }
  return;
}

    // Login: call the backend
    setCargando(true);
    try {
      const data = await loginRequest({
        correo: form.correo.trim(),
        contrasena: form.contrasena,
      });

      // Store the token and user data. "mantener" decides whether the session survives closing the browser
      saveSession(data, mantener);
      toast.success('¡Bienvenido de nuevo!');
      // Admins land on their statistics, sellers on "Mi pulso"; any other role goes to the public home
      const destino = esAdministrador(data.usuario.rol)
        ? '/admin/estadisticas'
        : tieneAccesoAlPanel(data.usuario.rol)
          ? '/mi-pulso'
          : '/';
      navigate(destino, { replace: true });
    } catch (err) {
      // ApiError carries the message sent by the backend (401, 403...); anything else is unexpected
      toast.error(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado');
    } finally {
      setCargando(false);
    }
  };

  // ---------- Dynamic classes ----------
  // Style of each tab: dark when active, muted when inactive
  const tabClass = (activa: boolean) =>
    `rounded-full py-3 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink ${
      activa ? 'bg-brand-ink text-on-dark' : 'text-mute hover:text-brand-ink'
    }`;

  // Submit button: on mobile, register is pink with dark text and login is dark.
  // On desktop it is always dark. Disabled state is muted in every case
  const submitClass = `flex h-12 w-full items-center justify-center gap-2 rounded-full text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:cursor-not-allowed disabled:bg-surface-chip disabled:text-mute lg:h-14 lg:text-[17px] ${
    esRegistro
      ? 'bg-brand-accent text-brand-ink hover:bg-brand-accent-hover lg:bg-brand-ink lg:text-on-dark lg:hover:bg-brand-panel-2'
      : 'bg-brand-ink text-on-dark hover:bg-brand-panel-2'
  }`;

  return (
    <AuthLayout mode={tab} onBack={() => cambiarTab('login')}>
      {/* Tabs: desktop only. On mobile you navigate with the bottom link and the back button */}
      <div className="hidden grid-cols-2 rounded-full bg-surface-chip p-1 lg:grid" role="tablist">
        <button type="button" role="tab" aria-selected={!esRegistro} className={tabClass(!esRegistro)} onClick={() => cambiarTab('login')}>
          Ingresar
        </button>
        <button type="button" role="tab" aria-selected={esRegistro} className={tabClass(esRegistro)} onClick={() => cambiarTab('register')}>
          Crear cuenta
        </button>
      </div>

      {/* Titles. On mobile the login title is already in the dark header, so it is hidden here */}
      {esRegistro ? (
        <>
          <h2 className="mb-1.5 text-[30px] leading-[1.1] font-semibold tracking-tight text-brand-ink lg:mt-6.5 lg:text-[38px] lg:leading-none lg:tracking-tighter">
            {/* Different copy for mobile and desktop, following the design */}
            <span className="lg:hidden">Crea tu cuenta de comerciante</span>
            <span className="hidden lg:inline">Crea tu cuenta.</span>
          </h2>
          <p className="mb-5 text-mute">
            <span className="lg:hidden">Es gratis y tarda dos minutos.</span>
            <span className="hidden lg:inline">Toma menos de dos minutos.</span>
          </p>
        </>
      ) : (
        <div className="hidden lg:block">
          <h2 className="mt-6.5 mb-1.5 text-[38px] leading-none font-semibold tracking-tighter text-brand-ink">
            Qué bueno verte.
          </h2>
          <p className="mb-5 text-mute">Entra para actualizar tu pulso.</p>
        </div>
      )}

      {/* noValidate disables the browser's own validation: we validate with our own rules */}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:gap-3.5">
        {/* Register-only fields: full name and identity document */}
        {esRegistro && (
          <>
            <label className="block">
              <span className={labelText}>Nombre completo</span>
              <input className={inputBase} value={form.nombreCompleto} onChange={set('nombreCompleto')} autoComplete="name" />
              <FieldError message={errorDe('nombreCompleto')} />
            </label>

            <div className="grid gap-4 sm:grid-cols-2 lg:gap-3.5">
              <Select
                label="Tipo de documento"
                options={DOCUMENT_TYPES}
                value={form.tipoDocumento}
                onChange={set('tipoDocumento')}
              />
              <label className="block">
                <span className={labelText}>Número de documento</span>
                {/* inputMode="numeric" opens the numeric keyboard on phones */}
                <input className={inputBase} value={form.numeroDocumento} onChange={set('numeroDocumento')} inputMode="numeric" />
                <FieldError message={errorDe('numeroDocumento')} />
              </label>
            </div>
          </>
        )}

        {/* Email (both views) and phone (register only). In register they share a row */}
        <div className={esRegistro ? 'grid gap-4 sm:grid-cols-2 lg:gap-3.5' : ''}>
          <label className="block">
            <span className={labelText}>Correo electrónico</span>
            <input
              className={inputBase}
              type="email"
              value={form.correo}
              onChange={set('correo')}
              autoComplete="email"
              placeholder={esRegistro ? undefined : 'tucorreo@ejemplo.com'}
            />
            <FieldError message={errorDe('correo')} />
          </label>
          {esRegistro && (
            <label className="block">
              <span className={labelText}>Número de teléfono</span>
              <input className={inputBase} type="tel" value={form.telefono} onChange={set('telefono')} autoComplete="tel" />
              <FieldError message={errorDe('telefono')} />
            </label>
          )}
        </div>

        {/* Password with a show/hide toggle */}
        <label className="block">
          <span className={labelText}>Contraseña</span>
          <div className="relative">
            {/* pr-24 reserves room on the right so the text never goes under the toggle button */}
            <input
              className={`${inputBase} pr-24`}
              type={verPass ? 'text' : 'password'}
              value={form.contrasena}
              onChange={set('contrasena')}
              autoComplete={esRegistro ? 'new-password' : 'current-password'}
              placeholder={esRegistro ? '••••••••••' : 'Tu contraseña'}
            />
            <FieldError message={errorDe('contrasena')} />
            <button
              type="button"
              onClick={() => setVerPass((v) => !v)}
              className="absolute top-1/2 right-4 -translate-y-1/2 text-sm font-medium text-body underline underline-offset-4 decoration-1 hover:text-brand-ink"
            >
              {verPass ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        </label>

        {/* Login only: "keep me signed in" and forgot password link */}
        {!esRegistro && (
          <div className="mb-2 flex items-center justify-between lg:mt-2 lg:mb-5 lg:justify-end">
            {/* "Keep me signed in": only in the mobile design */}
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-mute lg:hidden">
              <span className="relative inline-flex size-5 shrink-0">
                <input
                  type="checkbox"
                  checked={mantener}
                  onChange={(e) => setMantener(e.target.checked)}
                  className="peer size-5 cursor-pointer appearance-none rounded-md border border-line-border bg-surface-white checked:border-brand-ink checked:bg-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
                />
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 m-auto size-3 text-brand-accent opacity-0 peer-checked:opacity-100"
                >
                  <path d="M3 8.5l3.5 3.5L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              Mantener sesión
            </label>

            <Link
              to="/recuperar-contrasena"
              className="text-sm font-medium text-brand-ink underline underline-offset-2 hover:text-brand-borgona"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        )}

        {/* Register only: password feedback and legal checkboxes */}
        {esRegistro && (
          <>
            {/* Progress bar: one segment per rule met. Desktop only */}
            <div className="hidden grid-cols-5 gap-1.5 lg:grid" aria-hidden="true">
              {PASSWORD_RULES.map((r, i) => (
                <span key={r.id} className={`h-1 rounded-full ${i < cumplidas ? 'bg-status-normal' : 'bg-surface-chip'}`} />
              ))}
            </div>

            {/* Rules list. Mobile: vertical list. Desktop: inline, wrapping */}
            <ul className="flex flex-col gap-1.5 text-xs lg:flex-row lg:flex-wrap lg:gap-x-4 lg:text-sm">
              {reglas.map((r) => (
                <li key={r.id} className={`flex items-center gap-2 lg:gap-1.5 ${r.ok ? 'text-status-normal-dark' : 'text-mute'}`}>
                  {/* Mobile icon: green check when met, gray dot when pending */}
                  <span aria-hidden="true" className="flex size-3.5 items-center justify-center lg:hidden">
                    {r.ok ? (
                      <svg viewBox="0 0 16 16" fill="none" className="size-3.5 text-status-normal">
                        <path d="M3 8.5l3.5 3.5L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <span className="size-2.5 rounded-full bg-line-border" />
                    )}
                  </span>
                  {/* Desktop icon: circle that fills in green when the rule is met */}
                  <span
                    aria-hidden="true"
                    className={`hidden size-4 items-center justify-center rounded-full border-[1.5px] text-[10px] text-white lg:inline-flex ${
                      r.ok ? 'border-status-normal bg-status-normal' : 'border-placeholder'
                    }`}
                  >
                    {r.ok ? '✓' : ''}
                  </span>
                  <span>{r.label}</span>
                </li>
              ))}
            </ul>

            {/* Two separate checkboxes: terms and personal data (they are separate requirements) */}
            <div className="mt-2 flex flex-col gap-3 lg:mt-0">
              <Checkbox checked={aceptaTerminos} onChange={setAceptaTerminos}>
                Acepto los{' '}
                <Link to="/terminos" target="_blank" rel="noopener noreferrer" className={linkClass}>
                  términos y condiciones
                </Link>{' '}
                de Pulso.
              </Checkbox>

              <Checkbox checked={aceptaDatos} onChange={setAceptaDatos}>
                Autorizo el tratamiento de mis datos personales según la{' '}
                <Link to="/privacidad" target="_blank" rel="noopener noreferrer" className={linkClass}>
                  política de privacidad
                </Link>
                .
              </Checkbox>
            </div>
          </>
        )}

        {/* Submit button: disabled while loading or while the form is incomplete */}
        <button
          type="submit"
          disabled={cargando || (esRegistro ? !registroCompleto : !loginCompleto)}
          className={submitClass}
        >
          {cargando ? (
            <span>Enviando…</span>
          ) : esRegistro ? (
            <>
              <span className="lg:hidden">Crear cuenta</span>
              {/* On desktop the label explains what is missing while the form is incomplete */}
              <span className="hidden lg:inline">
                {registroCompleto ? 'Crear cuenta' : 'Completa los datos y acepta los términos'}
              </span>
            </>
          ) : (
            <>
              <span className="lg:hidden">Ingresar</span>
              <span className="hidden items-center gap-2 lg:inline-flex">
                Entrar a mi panel
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14m0 0-6-6m6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </>
          )}
        </button>
      </form>

      {/* Bottom link: mobile only, it replaces the tabs. mt-auto pushes it to the bottom of the screen */}
      <p className="mt-auto pt-10 text-center text-sm text-mute lg:hidden">
        {esRegistro ? '¿Ya tienes cuenta? ' : '¿Primera vez en Pulso? '}
        <button
          type="button"
          onClick={() => cambiarTab(esRegistro ? 'login' : 'register')}
          className="font-semibold text-brand-ink"
        >
          {esRegistro ? 'Ingresa' : 'Crea tu cuenta'}
        </button>
      </p>
    </AuthLayout>
  );
}