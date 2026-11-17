// Same codes the API stores in "estadoNegocio"
export type PulseStatus =
  | 'normal'
  | 'parcial'
  | 'solo_domicilios'
  | 'cerrado_temporalmente'
  | 'en_recuperacion';

// What the screen needs from a business
export interface PulseBusiness {
  id: string;
  nombre: string;
  categoria: string;
  barrioSector: string;
  estadoNegocio: PulseStatus;
  // Short note for the clients (empty when there is none)
  mensajePulso: string;
  // false = hidden in Pulso (disabled)
  activo: boolean;
  // Date of the last "pulso" (ISO text), or null if unknown
  actualizadoEn: string | null;
}

// One row of the history of pulsos
export interface PulseEntry {
  id: string;
  estadoNegocio: PulseStatus;
  fecha: string;
}

// Fields that can be saved in a pulso: the status, the note, or both
export interface PulseChanges {
  estadoNegocio?: PulseStatus;
  mensajePulso?: string;
}