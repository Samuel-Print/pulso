import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../shared/components/Button';
import { Message } from '../../shared/components/Message';
import { parseApiError } from '../../shared/utils/apiError';
import { ReactivationModel } from '../components/ReactivationModel';
import { CategoryRanking } from '../components/CategoryRanking';
import { StatCard } from '../components/StatCard';
import { StatusBreakdown } from '../components/StatusBreakdown';
import { getEstablishmentStatistics } from '../services/statisticsService';
import type { EstablishmentStatistics, ReactivationData } from '../types';

// Zeros shown behind the loading state so the layout keeps its final size
const EMPTY_STATUSES: EstablishmentStatistics['porEstado'] = {
  normal: 0,
  parcial: 0,
  solo_domicilios: 0,
  cerrado_temporalmente: 0,
  en_recuperacion: 0
};

interface StatisticsPageProps {
  // When given, the screen shows these figures and never calls the API
  datos?: EstablishmentStatistics;
  // Same for the reactivation model section
  datosReactivacion?: ReactivationData;
}

// Administrator screen with the figures of the registered establishments and the reactivation model.
// The data is read once, when the screen opens.
export default function StatisticsPage({ datos, datosReactivacion }: StatisticsPageProps = {}) {
  const [estadisticas, setEstadisticas] = useState<EstablishmentStatistics | undefined>(datos);
  const [error, setError] = useState<string>();
  const [cargando, setCargando] = useState(!datos);

  const cargar = useCallback(async () => {
    // Supplied figures replace the request
    if (datos) {
      setEstadisticas(datos);
      return;
    }

    setCargando(true);
    setError(undefined);

    try {
      setEstadisticas(await getEstablishmentStatistics());
    } catch (err) {
      const { status, mensaje } = parseApiError(err);
      // 401/403 means the session expired or the role lost access: the message says so
      setError(status === 403 ? 'No tienes permisos para ver las estadísticas.' : mensaje);
    } finally {
      setCargando(false);
    }
  }, [datos]);

  useEffect(() => {
    // The fetch runs once on mount; state is only set after the request answers
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar();
  }, [cargar]);

  const resumen = estadisticas?.resumen;

  return (
    <div className="flex flex-col gap-5 px-12 py-10" aria-busy={cargando}>
      <header className="flex flex-col gap-2">
        <p className="font-mono text-[11px] leading-[normal] uppercase tracking-[0.08em] text-mute">Administrador · Estadísticas</p>
        <h1 className="font-display text-[40px] leading-11.5 font-bold tracking-[-0.03em] text-brand-ink">
          Pereira, en vivo
        </h1>
        <p className="text-[16px] leading-[normal] text-mute">Así va la reactivación de los negocios registrados.</p>
      </header>

      {error && (
        <Message variant="error" title="No se pudieron cargar las estadísticas">
          <p>{error}</p>
          <Button variant="secondary" onClick={() => void cargar()} loading={cargando} className="mt-3">
            Reintentar
          </Button>
        </Message>
      )}

      {/* With no registered businesses there is nothing to measure, so the screen says so */}
      {resumen?.registrados === 0 && (
        <Message variant="info" title="Aún no hay datos suficientes">
          Todavía no hay negocios registrados, por eso las estadísticas aparecen en cero. Se llenarán en cuanto se
          registre el primer negocio.
        </Message>
      )}

      <section aria-label="Indicadores" className="flex gap-4">
        <StatCard label="Negocios registrados" value={resumen?.registrados} caption="Total en la plataforma" />
        <StatCard
          label="Negocios activos"
          value={resumen?.activos}
          caption="Normal, parcial o solo domicilios"
          dotClassName="bg-status-normal"
        />
        <StatCard
          label="Negocios cerrados"
          value={resumen?.cerrados}
          caption="Cerrados temporalmente"
          dotClassName="bg-status-cerrado"
        />
        <StatCard
          label="Con domicilios"
          value={resumen?.conDomicilios}
          caption="Reciben pedidos a domicilio"
          dotClassName="bg-status-domicilios"
        />
      </section>

      <div className="flex gap-4">
        <CategoryRanking categorias={estadisticas?.categoriasMasRegistradas ?? []} cargando={cargando && !estadisticas} />
        <StatusBreakdown porEstado={estadisticas?.porEstado ?? EMPTY_STATUSES} />
      </div>

      <ReactivationModel datos={datosReactivacion} />
    </div>
  );
}
