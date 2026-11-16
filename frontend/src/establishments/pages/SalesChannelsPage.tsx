import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Message } from '../../shared/components';
import { usePanel } from '../../shared/layouts/usePanel';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { ChannelCard } from '../components/ChannelCard';
import { ChannelsPreview } from '../components/ChannelsPreview';
import type { PreviewButton } from '../components/ChannelsPreview';
import { LINK_CHANNELS, PREVIEW_ORDER, isLinkChannel, normalizeLink, validateLink } from '../channelLinks';
import type { LinkChannelType } from '../channelLinks';
import { getSalesChannels, saveSalesChannels } from '../services/salesChannelsService';
import type { SalesChannel } from '../types';

// What is written in the card of each channel
type Drafts = Record<LinkChannelType, { enlace: string; activo: boolean }>;
type FieldErrors = Partial<Record<LinkChannelType, string>>;

// Builds the cards from the channels saved in the database.
// A channel without link counts as "not connected", even if it was registered with the establishment
function toDrafts(channels: SalesChannel[]): Drafts {
  const entries = LINK_CHANNELS.map(({ tipo }) => {
    const saved = channels.find((channel) => channel.tipo === tipo);
    const enlace = saved?.enlace ?? '';
    return [tipo, { enlace, activo: enlace.trim() !== '' && saved?.activo !== false }] as const;
  });
  return Object.fromEntries(entries) as Drafts;
}

// Text that changes only when something the merchant would notice changes (used to detect unsaved edits)
function signatureOf(drafts: Drafts): string {
  return LINK_CHANNELS.map(({ tipo }) => {
    const link = normalizeLink(tipo, drafts[tipo].enlace);
    return `${tipo}:${link}:${link !== '' && drafts[tipo].activo}`;
  }).join('|');
}

const eyebrow = 'font-mono text-[10px] uppercase tracking-[0.15em] text-mute';

// Sales channels of the active business (seller panel): the merchant links Rappi, WhatsApp,
// Instagram and a web page, and sees how the buttons look for the citizen.
// Route: /canales-de-venta
export default function SalesChannelsPage() {
  const { negocios, negocioActivoId, cargandoNegocios, errorNegocios, recargarNegocios } = usePanel();
  const negocio = negocios.find((item) => item._id === negocioActivoId);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-col gap-2">
        <p className={eyebrow}>{negocio ? `${negocio.nombre} · ` : ''}Canales de venta</p>
        <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
          Canales de venta
        </h1>
        <p className="max-w-xl text-base text-mute">
          Dile a la gente por dónde pedirte. Estos botones aparecen en tu perfil.
        </p>
      </header>

      {cargandoNegocios ? (
        <ChannelsSkeleton />
      ) : errorNegocios ? (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {errorNegocios}
          </Message>
          <Button variant="secondary" onClick={recargarNegocios}>
            Reintentar
          </Button>
        </div>
      ) : !negocio ? (
        <div className="flex flex-col items-start gap-3">
          <Message variant="info" className="w-full">
            Primero registra un negocio para poder conectar sus canales de venta.
          </Message>
          <Link to="/establecimientos/registrar" className={buttonClasses({ variant: 'primary' })}>
            Registrar negocio
          </Link>
        </div>
      ) : (
        // "key" makes the editor start from scratch (and load again) when the business changes in the sidebar
        <ChannelsEditor key={negocio._id} establishmentId={negocio._id} />
      )}
    </div>
  );
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; mensaje: string }
  | { status: 'ready'; channels: SalesChannel[] };

// Loads the channels of one business and hands them to the form
function ChannelsEditor({ establishmentId }: { establishmentId: string }) {
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getSalesChannels(establishmentId)
      .then((channels) => {
        if (!cancelled) setState({ status: 'ready', channels });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setState({ status: 'error', mensaje: parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [establishmentId, attempt, navigate]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  if (state.status === 'loading') return <ChannelsSkeleton />;

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3">
        <Message variant="error" className="w-full">
          {state.mensaje}
        </Message>
        <Button variant="secondary" onClick={retry}>
          Reintentar
        </Button>
      </div>
    );
  }

  return <ChannelsForm establishmentId={establishmentId} initialChannels={state.channels} />;
}

function ChannelsForm({
  establishmentId,
  initialChannels
}: {
  establishmentId: string;
  initialChannels: SalesChannel[];
}) {
  const navigate = useNavigate();
  // Channels as they are stored right now (they change after each successful save)
  const [saved, setSaved] = useState(initialChannels);
  const [drafts, setDrafts] = useState<Drafts>(() => toDrafts(initialChannels));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // The save replaces the whole list, so the channels edited elsewhere
  // (in-person sales, own delivery) must travel back untouched
  const others = useMemo(() => saved.filter((channel) => !isLinkChannel(channel.tipo)), [saved]);

  const dirty = useMemo(() => signatureOf(drafts) !== signatureOf(toDrafts(saved)), [drafts, saved]);

  const setError = (tipo: LinkChannelType, message?: string) =>
    setErrors((current) => ({ ...current, [tipo]: message }));

  const handleLinkChange = (tipo: LinkChannelType, value: string) => {
    setDrafts((current) => {
      const hadLink = current[tipo].enlace.trim() !== '';
      const hasLink = value.trim() !== '';
      // The first link turns the channel on; erasing it disconnects it
      const activo = !hasLink ? false : !hadLink ? true : current[tipo].activo;
      return { ...current, [tipo]: { enlace: value, activo } };
    });
    setError(tipo, undefined);
    setFormError('');
  };

  const handleLinkBlur = (tipo: LinkChannelType) => {
    const config = LINK_CHANNELS.find((channel) => channel.tipo === tipo);
    if (!config) return;

    // Completes what the merchant left half written ("@cafe" -> full Instagram link)
    const raw = drafts[tipo].enlace;
    const normalized = normalizeLink(tipo, raw);
    if (normalized !== raw) {
      setDrafts((current) => ({ ...current, [tipo]: { ...current[tipo], enlace: normalized } }));
    }
    setError(tipo, validateLink(config, normalized) || undefined);
  };

  const handleActiveChange = (tipo: LinkChannelType, activo: boolean) => {
    setDrafts((current) => ({ ...current, [tipo]: { ...current[tipo], activo } }));
  };

  // What the citizen would see with the current (even unsaved) state
  const previewButtons: PreviewButton[] = [
    ...PREVIEW_ORDER.flatMap((tipo) => {
      const config = LINK_CHANNELS.find((channel) => channel.tipo === tipo);
      const { enlace, activo } = drafts[tipo];
      return config && enlace.trim() !== '' && activo
        ? [{ key: tipo, nombre: config.nombre, pista: config.pista }]
        : [];
    }),
    ...(others.some((channel) => channel.tipo === 'domicilios' && channel.activo)
      ? [{ key: 'domicilios', nombre: 'Domicilio propio', pista: 'Llama y te lo llevan' }]
      : [])
  ];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const nextErrors: FieldErrors = {};
    const linked: SalesChannel[] = [];

    for (const config of LINK_CHANNELS) {
      const { enlace, activo } = drafts[config.tipo];
      const link = normalizeLink(config.tipo, enlace);
      if (!link) continue; // not connected: it is not saved

      const error = validateLink(config, link);
      if (error) nextErrors[config.tipo] = error;
      else linked.push({ tipo: config.tipo, enlace: link, activo });
    }

    setErrors(nextErrors);
    const firstInvalid = LINK_CHANNELS.find((config) => nextErrors[config.tipo]);
    if (firstInvalid) {
      setFormError('');
      document.getElementById(`canal-${firstInvalid.tipo}-enlace`)?.focus();
      return;
    }

    const payload = [...others, ...linked];
    if (payload.length === 0) {
      setFormError('Conecta al menos un canal para poder guardar.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const result = await saveSalesChannels(establishmentId, payload);
      const stored = result.length > 0 ? result : payload;
      setSaved(stored);
      setDrafts(toDrafts(stored));
      toast.success('Canales guardados', { description: 'Tu perfil ya muestra estos botones.' });
    } catch (error) {
      const parsed = parseApiError(error);

      if (parsed.status === 401) {
        clearSession();
        toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
        navigate('/login', { replace: true });
        return;
      }

      // The API points at "canalesVenta[2].enlace": the position is the one in the list we sent
      const fromServer: FieldErrors = {};
      for (const { campo, mensaje } of parsed.errores) {
        const position = /^canalesVenta\[(\d+)\]/.exec(campo)?.[1];
        const tipo = position === undefined ? undefined : payload[Number(position)]?.tipo;
        if (tipo && isLinkChannel(tipo)) fromServer[tipo] = mensaje;
      }

      if (Object.keys(fromServer).length > 0) setErrors(fromServer);
      else setFormError(parsed.mensaje);
      toast.error(parsed.mensaje);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21.5rem]"
    >
      <ul className="flex flex-col gap-4">
        {LINK_CHANNELS.map((channel) => (
          <ChannelCard
            key={channel.tipo}
            channel={channel}
            enlace={drafts[channel.tipo].enlace}
            activo={drafts[channel.tipo].activo}
            error={errors[channel.tipo]}
            onLinkChange={(value) => handleLinkChange(channel.tipo, value)}
            onLinkBlur={() => handleLinkBlur(channel.tipo)}
            onActiveChange={(activo) => handleActiveChange(channel.tipo, activo)}
          />
        ))}
      </ul>

      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        <ChannelsPreview buttons={previewButtons} />

        {formError && <Message variant="error">{formError}</Message>}

        <Button type="submit" variant="accent" size="lg" fullWidth loading={saving} disabled={!dirty}>
          Guardar canales
        </Button>
        {dirty && !saving && <p className="text-center text-xs text-mute">Tienes cambios sin guardar.</p>}
      </div>
    </form>
  );
}

// Gray placeholders with the shape of the page while the channels load
function ChannelsSkeleton() {
  return (
    <div aria-hidden="true" className="grid animate-pulse items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21.5rem]">
      <div className="flex flex-col gap-4">
        {LINK_CHANNELS.map((channel) => (
          <div key={channel.tipo} className="rounded-2xl border border-line-default bg-surface-white p-5">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-surface-chip" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-3.5 w-24 rounded bg-surface-chip" />
                <div className="h-3 w-36 rounded bg-surface-chip" />
              </div>
              <div className="h-6 w-11 rounded-full bg-surface-chip" />
            </div>
            <div className="mt-4 h-11 rounded-xl bg-surface-placeholder" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4">
        <div className="h-52 rounded-2xl bg-surface-placeholder" />
        <div className="h-13 rounded-full bg-surface-chip" />
      </div>
    </div>
  );
}
