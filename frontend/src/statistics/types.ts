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
