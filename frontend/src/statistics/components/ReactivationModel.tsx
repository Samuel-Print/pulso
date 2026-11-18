import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '../../shared/components/Button';
import { Message } from '../../shared/components/Message';
import { parseApiError } from '../../shared/utils/apiError';
import { REACTIVATION_DEFAULTS, REACTIVATION_RANGES } from '../constants';
import { getReactivationData } from '../services/statisticsService';
import type { ReactivationData } from '../types';
import { peakOf, reproductionNumber, simulateCity } from '../utils/reactivationModel';
import { NeighborhoodTiles } from './NeighborhoodTiles';
import { RangeField } from './RangeField';
import { ReactivationChart } from './ReactivationChart';
import { ReproductionGauge } from './ReproductionGauge';

interface ReactivationModelProps {
  // When given, the section shows these counts and never calls the API
  datos?: ReactivationData;
}

// Milliseconds between frames of the playback
const FRAME_MS = 60;

// Letters of the equations painted with the color of their compartment on the dark panel
const closedVar = <span className="font-bold text-status-cerrado">S</span>;
const recoveringVar = <span className="font-bold text-status-recuperacion">I</span>;
const activeVar = <span className="font-bold text-status-normal">R</span>;

// SIR-type section: closed businesses reopen through contact with recovering ones, which then consolidate as active.
// Initial counts come from the API; beta, gamma and the horizon are adjustable parameters.
export function ReactivationModel({ datos }: ReactivationModelProps) {
  const [data, setData] = useState<ReactivationData | undefined>(datos);
  const [error, setError] = useState<string>();
  const [beta, setBeta] = useState<number>(REACTIVATION_DEFAULTS.beta);
  const [gamma, setGamma] = useState<number>(REACTIVATION_DEFAULTS.gamma);
  const [horizon, setHorizon] = useState<number>(REACTIVATION_DEFAULTS.horizon);
  const [day, setDay] = useState<number>(REACTIVATION_DEFAULTS.day);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (datos) return;
    let cancelled = false;

    getReactivationData()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(parseApiError(err).mensaje);
      });

    return () => {
      cancelled = true;
    };
  }, [datos]);

  const barrios = useMemo(() => data?.barrios ?? [], [data]);
  const cursor = Math.min(day, horizon);

  const city = useMemo(() => simulateCity(barrios, beta, gamma, horizon), [barrios, beta, gamma, horizon]);

  // Playback advances the cursor one day per frame and stops at the horizon
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setDay((current) => {
        if (current >= horizon) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, FRAME_MS);
    return () => window.clearInterval(timer);
  }, [playing, horizon]);

  const play = useCallback(() => {
    setDay((current) => (current >= horizon ? 0 : current));
    setPlaying(true);
  }, [horizon]);

  const totales = data?.totales;
  const population = totales ? totales.cerrados + totales.enRecuperacion + totales.activos : 0;
  const { basic, effective } = reproductionNumber(beta, gamma, population > 0 ? (totales?.cerrados ?? 0) / population : 0);
  const peak = peakOf(city.recovering);
  const hasClosed = (totales?.cerrados ?? 0) > 0;

  const insight = !totales || population === 0
    ? 'Aún no hay negocios para modelar.'
    : !hasClosed
      ? 'No hay negocios cerrados temporalmente: no queda nada por reabrir.'
      : totales.enRecuperacion === 0
        ? 'Ningún negocio está en recuperación, así que no hay quién impulse la reapertura de los cerrados.'
        : peak.day === 0
          ? `Con β=${beta.toFixed(2)} y γ=${gamma.toFixed(2)} (R₀ efectivo ${effective.toFixed(2)}, menor que 1) los negocios en recuperación no crecen: parten de su máximo (${Math.round(peak.value)}) y solo disminuyen.`
          : `Con β=${beta.toFixed(2)} y γ=${gamma.toFixed(2)}, los negocios en recuperación alcanzan su máximo (${Math.round(peak.value)}) hacia el día ${peak.day}.`;

  return (
    <section aria-label="Modelo SIR de reactivación comercial" className="flex flex-col gap-5 rounded-[20px] border border-line-default bg-surface-white p-8 text-brand-ink">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-mute">Modelo matemático · EDO</p>
        <h2 className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em]">Modelo SIR de reactivación comercial</h2>
      </header>

      {error && (
        <Message variant="error" title="No se pudo cargar el modelo">
          <p>{error}</p>
        </Message>
      )}

      <div className="flex gap-4">
        <pre className="flex flex-1 flex-col justify-center rounded-xl border border-line-default bg-surface-paper p-4 font-mono text-[13px] leading-6 text-body">
          <span className="block">d{closedVar}/dt = −β·{closedVar}·{recoveringVar} / N</span>
          <span className="block">d{recoveringVar}/dt =  β·{closedVar}·{recoveringVar} / N − γ·{recoveringVar}</span>
          <span className="block">d{activeVar}/dt =  γ·{recoveringVar}</span>
        </pre>
        <div className="flex-1">
          <ReproductionGauge basic={basic} effective={effective} hasClosed={hasClosed} />
        </div>
      </div>

      <div className="flex items-end gap-6">
        <RangeField label="Contagio β" value={beta} decimals={2} {...REACTIVATION_RANGES.beta} onChange={setBeta} />
        <RangeField label="Consolidación γ" value={gamma} decimals={2} {...REACTIVATION_RANGES.gamma} onChange={setGamma} />
        <RangeField label="Horizonte" value={horizon} suffix=" días" {...REACTIVATION_RANGES.horizon} onChange={setHorizon} />
        <Button variant="primary" onClick={playing ? () => setPlaying(false) : play} className="shrink-0">
          {playing ? 'Pausar' : 'Reproducir evolución'}
        </Button>
      </div>

      <div className="flex items-center gap-5 text-[13px] text-body-2">
        <span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-status-cerrado" />Cerrados (S)</span>
        <span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-status-recuperacion" />En recuperación (I)</span>
        <span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-status-normal" />Activos (R)</span>
      </div>

      <ReactivationChart trajectory={city} day={cursor} />

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-6">
          <h3 className="font-display text-[18px] font-bold">Reactivación por barrio</h3>
          <div className="w-72">
            <RangeField label="Día consultado" value={cursor} min={0} max={horizon} step={1} onChange={setDay} />
          </div>
        </div>
        <NeighborhoodTiles barrios={barrios} beta={beta} gamma={gamma} horizon={horizon} day={cursor} />
      </div>

      <dl className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-line-default bg-surface-paper p-4">
          <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-mute">Pico en recuperación</dt>
          <dd className="font-display text-[24px] font-bold">{Math.round(peak.value)} <span className="text-[13px] font-normal text-mute">día {peak.day}</span></dd>
        </div>
        <div className="rounded-xl border border-line-default bg-surface-paper p-4">
          <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-mute">Activos al día {cursor}</dt>
          <dd className="font-display text-[24px] font-bold">{Math.round(city.active[cursor])} <span className="text-[13px] font-normal text-mute">de {population}</span></dd>
        </div>
        <div className="rounded-xl border border-line-default bg-surface-paper p-4">
          <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-mute">Cerrados sin reabrir</dt>
          <dd className="font-display text-[24px] font-bold">{Math.round(city.closed[horizon])}</dd>
        </div>
      </dl>

      <p className="text-[14px] text-body-2">{insight}</p>
    </section>
  );
}