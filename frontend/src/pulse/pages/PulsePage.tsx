import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Button, Input, Message, Modal, Switch } from '../../shared/components';
import { usePanel } from '../../shared/layouts/usePanel';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { CitizenPreview } from '../components/CitizenPreview';
import { PulseHistory } from '../components/PulseHistory';
import { PulseSkeleton } from '../components/PulseSkeleton';
import { StatusOption } from '../components/StatusOption';
import { MESSAGE_MAX, STATUS_OPTIONS, statusLabel } from '../constants';
import { useNow } from '../hooks/useNow';
import {
  getOwnBusiness,
  listOwnBusinesses,
  listPulses,
  savePulse,
  setBusinessEnabled
} from '../services/pulseService';
import type { PulseBusiness, PulseEntry, PulseStatus } from '../types';

// Small uppercase label that titles each section
const sectionLabel = 'font-mono text-xs uppercase tracking-[0.15em] text-mute';

// "Mi pulso": the seller or administrator tells how the business is doing today.
// Same screen for both roles: each one manages the businesses they own. Route: /mi-pulso
export default function PulsePage() {
  const navigate = useNavigate();
  // The panel shares the business selected in the sidebar and a way to refresh the sidebar
  const { usuario, negocioActivoId, seleccionarNegocio, recargarNegocios } = usePanel();
  // Current time, refreshed every minute, for the relative dates
  const now = useNow();

  // Every business of the user, enabled and disabled (a hidden one must be reachable to show it again)
  const [businesses, setBusinesses] = useState<PulseBusiness[]>([]);
  // Business picked by the person here (null = none yet: the one of the sidebar, or the first)
  const [chosenId, setChosenId] = useState<string | null>(null);
  // Last business of the sidebar this screen already saw (to notice when the person changes it there)
  const [lastSidebarId, setLastSidebarId] = useState(negocioActivoId);
  const [business, setBusiness] = useState<PulseBusiness | null>(null);
  const [history, setHistory] = useState<PulseEntry[]>([]);
  // Text of the note field (saved when the person leaves the field)
  const [message, setMessage] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Asking again after a failure
  const [attempt, setAttempt] = useState(0);
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingMessage, setSavingMessage] = useState(false);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  // Hiding the business asks for a confirmation first
  const [confirmingHide, setConfirmingHide] = useState(false);

  // ---------- Which business is shown ----------
  // The picked one if it still exists; otherwise the one selected in the sidebar; otherwise the first
  const selectedId =
    chosenId && businesses.some((item) => item.id === chosenId)
      ? chosenId
      : (businesses.find((item) => item.id === negocioActivoId)?.id ?? businesses[0]?.id ?? null);

  // The person clicked another business in the sidebar: this screen follows it.
  // (State adjusted while rendering, the way React recommends instead of an effect)
  if (negocioActivoId && negocioActivoId !== lastSidebarId) {
    setLastSidebarId(negocioActivoId);

    // If the previous one was just hidden here, the sidebar dropped it from its list.
    // That is not a click: stay on it so the person can show it again
    const previousWasHidden = businesses.some((item) => item.id === lastSidebarId && !item.activo);
    if (!previousWasHidden && businesses.some((item) => item.id === negocioActivoId)) {
      setChosenId(negocioActivoId);
    }
  }

  // Handles an expired session in the same way as the other panel pages
  const handleError = useCallback(
    (err: unknown): string => {
      const parsed = parseApiError(err);
      if (parsed.status === 401) {
        clearSession();
        navigate('/login', { replace: true });
      }
      return parsed.mensaje;
    },
    [navigate]
  );

  // ---------- Load the businesses of the user ----------
  useEffect(() => {
    // "active" avoids updating the state if the page is closed before the answer arrives
    let active = true;

    listOwnBusinesses()
      .then((items) => {
        if (active) setBusinesses(items);
      })
      .catch((err) => {
        if (active) setError(handleError(err));
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, [attempt, handleError]);

  // ---------- Load the selected business and its history ----------
  useEffect(() => {
    if (!selectedId) return;
    let active = true;

    Promise.all([
      getOwnBusiness(selectedId),
      // The history is secondary: if it fails the screen still works
      listPulses(selectedId).catch(() => [] as PulseEntry[])
    ])
      .then(([detail, pulses]) => {
        if (!active) return;
        setBusiness(detail);
        setMessage(detail.mensajePulso);
        setHistory(pulses);
      })
      .catch((err) => {
        if (active) setError(handleError(err));
      });

    return () => {
      active = false;
    };
  }, [selectedId, attempt, handleError]);

  // The selected business is still loading (or the previous one is still in memory)
  const loadingBusiness = selectedId !== null && business?.id !== selectedId && !error;

  const selectBusiness = (id: string) => {
    if (id === selectedId) return;
    setError(null);
    setChosenId(id);
    // Only enabled businesses are in the sidebar: keep both selections together
    if (businesses.find((item) => item.id === id)?.activo) seleccionarNegocio(id);
  };

  const retry = () => {
    setError(null);
    setLoadingList(true);
    setAttempt((n) => n + 1);
  };

  // ---------- Change the status ----------
  // Saves right away ("toca una opción y Pereira lo ve al instante"). The card changes
  // immediately and goes back if the request fails
  const changeStatus = async (next: PulseStatus) => {
    if (!business || savingStatus || next === business.estadoNegocio) return;

    const previous = business;
    setBusiness({ ...business, estadoNegocio: next });
    setSavingStatus(true);

    try {
      const saved = await savePulse(business.id, { estadoNegocio: next });
      setBusiness((old) => (old ? { ...old, ...saved } : old));
      toast.success('Pulso actualizado', { description: statusLabel(next) });
      // The sidebar shows the status of each business: refresh it
      recargarNegocios();
      // The new change appears in the history
      listPulses(business.id)
        .then(setHistory)
        .catch(() => undefined);
    } catch (err) {
      setBusiness(previous);
      toast.error(handleError(err));
    } finally {
      setSavingStatus(false);
    }
  };

  // ---------- Save the note for the clients ----------
  // It is saved when the person leaves the field (or presses Enter), only if it changed
  const commitMessage = async () => {
    if (!business || savingMessage) return;

    const next = message.trim();
    setMessage(next);
    if (next === business.mensajePulso) return;

    setSavingMessage(true);
    try {
      const saved = await savePulse(business.id, { mensajePulso: next });
      setBusiness((old) => (old ? { ...old, ...saved } : old));
      toast.success(next ? 'Mensaje guardado' : 'Mensaje borrado');
    } catch (err) {
      toast.error(handleError(err));
    } finally {
      setSavingMessage(false);
    }
  };

  // Enter leaves the field, which saves the note
  const onMessageKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur();
  };

  // ---------- Show or hide the business ----------
  const changeVisibility = async (visible: boolean) => {
    if (!business || togglingVisibility) return;

    // Remembers the change in the list of businesses too (the selector and the sidebar logic use it)
    const rememberVisibility = () =>
      setBusinesses((list) => list.map((item) => (item.id === business.id ? { ...item, activo: visible } : item)));

    setTogglingVisibility(true);
    try {
      await setBusinessEnabled(business.id, visible);
      setBusiness((old) => (old ? { ...old, activo: visible } : old));
      rememberVisibility();
      // The sidebar only lists the enabled businesses: refresh it
      recargarNegocios();
      toast.success(visible ? 'Tu negocio vuelve a mostrarse en Pulso' : 'Tu negocio quedó oculto en Pulso');
    } catch (err) {
      // 409 = it already was in that state (changed from another place): show what is saved
      if (parseApiError(err).status === 409) {
        setBusiness((old) => (old ? { ...old, activo: visible } : old));
        rememberVisibility();
        recargarNegocios();
      }
      toast.error(handleError(err));
    } finally {
      setTogglingVisibility(false);
    }
  };

  // Showing needs no question; hiding opens the confirmation instead of acting right away
  const requestVisibilityChange = (visible: boolean) => {
    if (visible) void changeVisibility(true);
    else setConfirmingHide(true);
  };

  const confirmHide = async () => {
    await changeVisibility(false);
    setConfirmingHide(false);
  };

  const firstName = usuario.nombreCompleto.trim().split(/\s+/)[0];

  return (
    // "italic" follows the typography of the other panel screens
    <div className="mx-auto max-w-[1440px] italic text-brand-ink lg:px-8 lg:py-4">
      <header className="mb-8">
        <p className={cn(sectionLabel, 'mb-3')}>{business ? `${business.nombre} · Mi pulso` : 'Mi pulso'}</p>
        <h1 className="font-display text-4xl leading-none font-bold tracking-tighter sm:text-5xl">
          ¿Cómo estás hoy, {firstName}?
        </h1>
        <p className="mt-3 text-lg text-mute">Toca una opción y Pereira lo ve al instante.</p>
      </header>

      {loadingList ? (
        <PulseSkeleton />
      ) : error ? (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {error}
          </Message>
          <button
            type="button"
            onClick={retry}
            className="inline-flex h-12 items-center justify-center rounded-full border border-line-border bg-surface-white px-8 text-base font-semibold text-brand-ink transition-colors hover:border-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
          >
            Reintentar
          </button>
        </div>
      ) : businesses.length === 0 ? (
        <section className="max-w-xl rounded-3xl bg-surface-white p-6 lg:p-8">
          <h2 className="font-display text-[26px] leading-tight font-bold tracking-tight">Aún no registras negocios</h2>
          <p className="mt-2 mb-5 text-mute">Registra tu primer negocio para contarle a Pereira cómo estás hoy.</p>
          <Link
            to="/establecimientos/registrar"
            className="inline-flex h-12 items-center justify-center rounded-full bg-brand-accent px-8 text-base font-semibold text-brand-ink transition-colors hover:bg-brand-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
          >
            Registrar mi negocio
          </Link>
        </section>
      ) : (
        <>
          {/* Business selector: only when the user has more than one */}
          {businesses.length > 1 && (
            <div role="group" aria-label="Elegir negocio" className="mb-6 flex flex-wrap gap-2.5">
              {businesses.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectBusiness(item.id)}
                    className={cn(
                      'rounded-full px-5 py-2.5 text-sm font-semibold transition-colors',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                      active ? 'bg-brand-ink text-on-dark' : 'bg-surface-chip text-brand-ink hover:bg-line-default'
                    )}
                  >
                    {item.nombre}
                    {/* A hidden business is marked so it is not mistaken for a visible one */}
                    {!item.activo && <span className="ml-2 font-normal opacity-70">(oculto)</span>}
                  </button>
                );
              })}
            </div>
          )}

          {loadingBusiness || !business ? (
            <PulseSkeleton />
          ) : (
            <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-start">
              {/* ---------- Left: status, note and visibility ---------- */}
              <div className="flex flex-col gap-6">
                <div role="radiogroup" aria-label="Estado de tu negocio hoy" className="flex flex-col gap-3.5">
                  {STATUS_OPTIONS.map((option) => (
                    <StatusOption
                      key={option.value}
                      option={option}
                      selected={option.value === business.estadoNegocio}
                      disabled={savingStatus}
                      onSelect={() => void changeStatus(option.value)}
                    />
                  ))}
                </div>

                <section className="flex flex-col gap-6 rounded-3xl bg-surface-white p-6 lg:p-8">
                  <Input
                    label="Cuéntale a tus clientes qué pasa hoy"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    onBlur={() => void commitMessage()}
                    onKeyDown={onMessageKeyDown}
                    maxLength={MESSAGE_MAX}
                    placeholder="Ej. Hoy despachando desde el centro"
                    disabled={savingMessage}
                    hint={`${message.length}/${MESSAGE_MAX}`}
                  />

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">Mostrar mi negocio en Pulso</p>
                      <p className="text-sm text-mute">Puedes ocultarlo o volver a activarlo cuando quieras.</p>
                    </div>
                    <Switch
                      checked={business.activo}
                      onChange={requestVisibilityChange}
                      label="Mostrar mi negocio en Pulso"
                      disabled={togglingVisibility}
                    />
                  </div>
                </section>
              </div>

              {/* ---------- Right: preview and history ---------- */}
              <div className="flex flex-col gap-8">
                <section aria-labelledby="pulse-preview" className="flex flex-col gap-4">
                  <h2 id="pulse-preview" className={sectionLabel}>
                    Así te ve el ciudadano
                  </h2>
                  <CitizenPreview business={business} now={now} />
                </section>

                <section aria-labelledby="pulse-history" className="flex flex-col gap-4">
                  <h2 id="pulse-history" className={sectionLabel}>
                    Historial de pulsos
                  </h2>
                  <PulseHistory entries={history} now={now} />
                </section>
              </div>
            </div>
          )}
        </>
      )}

      {/* Confirmation before hiding the business from the citizens */}
      <Modal
        variant="confirm"
        open={confirmingHide}
        onClose={() => setConfirmingHide(false)}
        title={`¿Ocultar ${business?.nombre ?? 'tu negocio'} en Pulso?`}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmingHide(false)}
              disabled={togglingVisibility}
              className="hover:border-brand-ink hover:bg-surface-white"
            >
              Cancelar
            </Button>
            <Button loading={togglingVisibility} onClick={() => void confirmHide()} className="transition-opacity hover:opacity-85">
              Sí, ocultar
            </Button>
          </>
        }
      >
        <p className="text-base leading-relaxed text-mute">
          Los ciudadanos dejarán de ver tu negocio y su pulso. Puedes volver a mostrarlo cuando quieras.
        </p>
      </Modal>
    </div>
  );
}