import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { Input } from '../../shared/components';
import { cn } from '../../shared/utils/cn';
import RecoveryLayout from '../components/RecoveryLayout';
import { EMAIL_REGEX, PASSWORD_RULES } from '../utils/validation';

// The flow has three steps: 1 = email, 2 = verification code, 3 = new password
type Step = 1 | 2 | 3;

const STEPS = ['Correo', 'Código', 'Nueva contraseña'];

// Length of the verification code and seconds to wait before it can be requested again
const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

// TODO: replace with the real API calls once the backend exposes the recovery endpoints
// (send code, verify code, reset password). For now it only waits a little to simulate the network
const simulateRequest = (ms = 800) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Text shown in the card for each step
const COPY: Record<Step, { title: string; description: string }> = {
  1: {
    title: 'Recupera tu contraseña',
    description: 'Escribe tu correo electrónico y te enviamos un código para crear una contraseña nueva.',
  },
  2: {
    title: 'Revisa tu correo',
    description: 'Escribe el código de 6 dígitos que te enviamos para continuar.',
  },
  3: {
    title: 'Crea tu nueva contraseña',
    description: 'Elige una contraseña segura que no hayas usado antes.',
  },
};

// Primary button, same look as the login button
const submitClass =
  'flex h-12 w-full items-center justify-center rounded-full bg-brand-ink text-base font-semibold text-on-dark transition-colors hover:bg-brand-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:cursor-not-allowed disabled:bg-surface-chip disabled:text-mute';

// Text-style link/button shown at the bottom of the card (with a left arrow)
const backClass =
  'mx-auto inline-flex items-center gap-2 text-sm font-semibold text-brand-ink transition-colors hover:text-brand-borgona';

function ArrowLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M19 12H5m0 0 6-6m-6 6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Progress indicator: numbered circles with a label.
// Done steps show a check, the current one is highlighted and the rest are muted.
// On small screens only the label of the current step is shown, so the row always fits
function Stepper({ current }: { current: Step }) {
  return (
    <ol aria-label="Progreso" className="mb-6 flex items-center gap-2.5 text-sm">
      {STEPS.map((label, i) => {
        const number = i + 1;
        const active = number === current;
        const done = number < current;

        return (
          <li key={label} className="flex items-center gap-2.5" aria-current={active ? 'step' : undefined}>
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium',
                active || done ? 'bg-brand-ink' : 'bg-surface-chip text-mute',
                active && 'text-brand-accent'
              )}
            >
              {done ? (
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3 text-brand-accent">
                  <path d="M3 8.5l3.5 3.5L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                number
              )}
            </span>

            <span className={cn(active ? 'font-semibold text-brand-ink' : 'text-mute', !active && 'hidden sm:inline')}>
              {label}
            </span>

            {/* Separator between steps */}
            {number < STEPS.length && <span aria-hidden="true" className="h-px w-3 bg-line-border" />}
          </li>
        );
      })}
    </ol>
  );
}

// Code field made of 6 boxes.
// Under the boxes there is ONE real transparent input covering them, so typing, pasting,
// backspace and the browser's one-time-code autofill all work natively
function CodeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [focused, setFocused] = useState(false);

  return (
    <div className="relative">
      {/* Visual boxes (decorative: the real input below carries the accessible label) */}
      <div className="grid grid-cols-6 gap-2 sm:gap-2.5" aria-hidden="true">
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          // The box where the next digit will go is highlighted while the input is focused
          const isNext = focused && i === Math.min(value.length, CODE_LENGTH - 1);

          return (
            <div
              key={i}
              className={cn(
                'flex h-14 items-center justify-center rounded-xl border bg-surface-white text-2xl font-semibold text-brand-ink transition-colors',
                isNext ? 'border-brand-ink ring-2 ring-brand-ink/15' : 'border-line-border'
              )}
            >
              {value[i] ?? ''}
            </div>
          );
        })}
      </div>

      <input
        value={value}
        // Keep digits only and never more than the code length (also handles pasted text)
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Código de verificación de 6 dígitos"
        autoFocus
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
    </div>
  );
}

export default function RecoverPasswordPage() {
  const navigate = useNavigate();

  // ---------- State ----------
  const [step, setStep] = useState<Step>(1);
  const [correo, setCorreo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [cargando, setCargando] = useState(false); // True while a request is in progress
  const [segundos, setSegundos] = useState(0); // Seconds left before the code can be resent

  // ---------- Resend countdown ----------
  // Ticks once per second while there is time left. The cleanup avoids stacked timers
  useEffect(() => {
    if (segundos <= 0) return;
    const id = setTimeout(() => setSegundos((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [segundos]);

  // ---------- Password validation (step 3) ----------
  const reglas = useMemo(
    () => PASSWORD_RULES.map((r) => ({ ...r, ok: r.test(contrasena) })),
    [contrasena]
  );
  const passwordValida = reglas.every((r) => r.ok);
  const coinciden = contrasena === confirmar;
  // The mismatch error appears only after the person started typing the confirmation
  const errorConfirmar = confirmar !== '' && !coinciden ? 'Las contraseñas no coinciden' : undefined;

  // The main button is enabled only when the current step is valid
  const puedeContinuar =
    step === 1
      ? EMAIL_REGEX.test(correo.trim())
      : step === 2
        ? codigo.length === CODE_LENGTH
        : passwordValida && coinciden;

  // ---------- Actions ----------
  // Goes back to step 1 to fix the email, discarding the code typed so far
  const cambiarCorreo = () => {
    setStep(1);
    setCodigo('');
    setSegundos(0);
  };

  // Asks for a new code (only when the countdown has finished)
  const reenviarCodigo = async () => {
    if (segundos > 0 || cargando) return;

    setCargando(true);
    try {
      await simulateRequest();
      setCodigo('');
      setSegundos(RESEND_SECONDS);
      toast.success('Te enviamos un nuevo código.');
    } catch {
      toast.error('Ocurrió un error inesperado');
    } finally {
      setCargando(false);
    }
  };

  // One form for the three steps: what happens depends on the current step
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!puedeContinuar || cargando) return;

    setCargando(true);
    try {
      await simulateRequest();

      if (step === 1) {
        // Same message whether the email exists or not, so nobody can find out which emails are registered
        toast.success('Si el correo está registrado, te enviamos un código.');
        setSegundos(RESEND_SECONDS);
        setStep(2);
      } else if (step === 2) {
        toast.success('Código verificado');
        setStep(3);
      } else {
        toast.success('Contraseña actualizada. Ya puedes ingresar.');
        navigate('/login', { replace: true });
      }
    } catch {
      toast.error('Ocurrió un error inesperado');
    } finally {
      setCargando(false);
    }
  };

  // ---------- Button labels ----------
  const labels: Record<Step, { idle: string; busy: string }> = {
    1: { idle: 'Enviar código de verificación', busy: 'Enviando…' },
    2: { idle: 'Verificar código', busy: 'Verificando…' },
    3: { idle: 'Guardar contraseña', busy: 'Guardando…' },
  };

  return (
    <RecoveryLayout>
      {/* On mobile the card is flat on the page; on desktop it is a white rounded card */}
      <section className="w-full max-w-[454px] lg:rounded-3xl lg:border lg:border-line-default lg:bg-surface-white lg:p-9">
        <Stepper current={step} />

        <h2 className="mb-3 text-[30px] leading-[1.1] font-bold tracking-tight text-brand-ink lg:text-[32px]">
          {COPY[step].title}
        </h2>

        <p className="mb-6 leading-relaxed text-mute">
          {COPY[step].description}
          {/* Step 2 also tells where the code was sent */}
          {step === 2 && (
            <>
              {' '}
              Lo enviamos a <span className="font-semibold text-body">{correo.trim()}</span>.
            </>
          )}
        </p>

        {/* noValidate disables the browser's own validation: we validate with our own rules */}
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          {/* Step 1: email */}
          {step === 1 && (
            <Input
              label="Correo electrónico"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              autoComplete="email"
              placeholder="tucorreo@ejemplo.com"
            />
          )}

          {/* Step 2: verification code */}
          {step === 2 && <CodeInput value={codigo} onChange={setCodigo} />}

          {/* Step 3: new password, confirmation and rules */}
          {step === 3 && (
            <>
              <Input
                label="Nueva contraseña"
                type="password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                autoComplete="new-password"
                placeholder="••••••••••"
              />

              <Input
                label="Confirmar contraseña"
                type="password"
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                autoComplete="new-password"
                placeholder="••••••••••"
                error={errorConfirmar}
              />

              {/* Progress bar: one segment per rule met */}
              <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                {reglas.map((r) => (
                  <span key={r.id} className={cn('h-1 rounded-full', r.ok ? 'bg-status-normal' : 'bg-surface-chip')} />
                ))}
              </div>

              {/* Rules list: the circle fills in green when the rule is met */}
              <ul className="-mt-1 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                {reglas.map((r) => (
                  <li key={r.id} className={cn('flex items-center gap-1.5', r.ok ? 'text-status-normal-dark' : 'text-mute')}>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'inline-flex size-4 items-center justify-center rounded-full border-[1.5px] text-[10px] text-white',
                        r.ok ? 'border-status-normal bg-status-normal' : 'border-placeholder'
                      )}
                    >
                      {r.ok ? '✓' : ''}
                    </span>
                    <span>{r.label}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Main button of the current step */}
          <button type="submit" disabled={cargando || !puedeContinuar} className={submitClass}>
            <span>{cargando ? labels[step].busy : labels[step].idle}</span>
          </button>
        </form>

        {/* Step-specific help under the button */}
        {step === 1 && <p className="mt-5 text-sm text-mute">Por seguridad, el código vence en 10 minutos.</p>}

        {step === 2 && (
          <div className="mt-5 flex flex-col items-center gap-1 text-sm text-mute">
            <p>El código vence en 10 minutos.</p>
            <p>
              ¿No te llegó?{' '}
              <button
                type="button"
                onClick={reenviarCodigo}
                disabled={segundos > 0 || cargando}
                className="font-semibold text-brand-ink transition-colors hover:text-brand-borgona disabled:cursor-not-allowed disabled:text-mute disabled:hover:text-mute"
              >
                {segundos > 0 ? `Reenviar en ${segundos} s` : 'Reenviar código'}
              </button>
            </p>
          </div>
        )}

        {/* Bottom navigation link */}
        <div className="mt-5 flex">
          {step === 2 ? (
            <button type="button" onClick={cambiarCorreo} className={backClass}>
              <ArrowLeftIcon />
              Cambiar correo
            </button>
          ) : (
            <Link to="/login" className={backClass}>
              <ArrowLeftIcon />
              Volver a ingresar
            </Link>
          )}
        </div>
      </section>
    </RecoveryLayout>
  );
}