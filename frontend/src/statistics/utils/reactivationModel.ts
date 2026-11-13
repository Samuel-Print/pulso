import type { NeighborhoodReactivation } from '../types';

// Compartments over time, one value per day (index 0 is the starting day)
export interface Trajectory {
  closed: number[];
  recovering: number[];
  active: number[];
}

// Solves the system with Euler steps of one day:
//   dS/dt = -beta * S * I / N
//   dI/dt =  beta * S * I / N - gamma * I
//   dR/dt =  gamma * I
// S: closed, I: recovering, R: active, N = S + I + R (constant).
export function simulateNeighborhood(
  barrio: Pick<NeighborhoodReactivation, 'cerrados' | 'enRecuperacion' | 'activos'>,
  beta: number,
  gamma: number,
  days: number
): Trajectory {
  const total = barrio.cerrados + barrio.enRecuperacion + barrio.activos;
  const closed = [barrio.cerrados];
  const recovering = [barrio.enRecuperacion];
  const active = [barrio.activos];

  for (let day = 0; day < days; day++) {
    const s = closed[day];
    const i = recovering[day];
    const r = active[day];
    // Reopening flow from closed to recovering; zero when the neighborhood has no businesses
    const infection = total > 0 ? (beta * s * i) / total : 0;
    const consolidation = gamma * i;

    closed.push(s - infection);
    recovering.push(i + infection - consolidation);
    active.push(r + consolidation);
  }

  return { closed, recovering, active };
}

// City trajectory: the neighborhoods are solved independently and added day by day
export function simulateCity(
  barrios: ReadonlyArray<NeighborhoodReactivation>,
  beta: number,
  gamma: number,
  days: number
): Trajectory {
  const city: Trajectory = {
    closed: new Array<number>(days + 1).fill(0),
    recovering: new Array<number>(days + 1).fill(0),
    active: new Array<number>(days + 1).fill(0)
  };

  for (const barrio of barrios) {
    const t = simulateNeighborhood(barrio, beta, gamma, days);
    for (let day = 0; day <= days; day++) {
      city.closed[day] += t.closed[day];
      city.recovering[day] += t.recovering[day];
      city.active[day] += t.active[day];
    }
  }

  return city;
}

// Basic number beta / gamma, and the effective one that scales it by the closed share of the population.
// Above 1 the recovering group keeps growing; below 1 it shrinks.
export function reproductionNumber(beta: number, gamma: number, closedShare: number) {
  const basic = beta / gamma;
  return { basic, effective: basic * closedShare };
}

// Index and height of the highest point of a series
export function peakOf(series: ReadonlyArray<number>) {
  let day = 0;
  for (let i = 1; i < series.length; i++) {
    if (series[i] > series[day]) day = i;
  }
  return { day, value: series[day] ?? 0 };
}
