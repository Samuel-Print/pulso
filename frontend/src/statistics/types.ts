// Business status codes exactly as the API sends them (same ones the database stores)
export type BusinessStatusCode =
  | 'normal'
  | 'parcial'
  | 'solo_domicilios'
  | 'cerrado_temporalmente'
  | 'en_recuperacion';

// One row of the "Categorías más registradas" ranking.
// "agrupada" is true for the closing "Otras" row, which adds up every category outside the top
export interface CategoryStatistic {
  nombre: string;
  total: number;
  agrupada?: boolean;
}

// Response of GET /statistics/establishments
export interface EstablishmentStatistics {
  resumen: {
    registrados: number;
    activos: number;
    cerrados: number;
    conDomicilios: number;
  };
  porEstado: Record<BusinessStatusCode, number>;
  categoriasMasRegistradas: CategoryStatistic[];
  generadoEn: string;
}

// Establishment counts of one neighborhood, grouped into the three compartments of the model.
// "agrupado" is true for the closing "Otros barrios" row.
export interface NeighborhoodReactivation {
  nombre: string;
  cerrados: number;
  enRecuperacion: number;
  activos: number;
  agrupado?: boolean;
}

// Response of GET /statistics/reactivation
export interface ReactivationData {
  barrios: NeighborhoodReactivation[];
  totales: {
    registrados: number;
    cerrados: number;
    enRecuperacion: number;
    activos: number;
  };
  generadoEn: string;
}
