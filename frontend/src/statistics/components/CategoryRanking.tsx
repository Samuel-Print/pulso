import { cn } from '../../shared/utils/cn';
import type { CategoryStatistic } from '../types';

interface CategoryRankingProps {
  categorias: CategoryStatistic[];
  // True while the first answer has not arrived: shows a waiting text instead of the empty one
  cargando?: boolean;
}

// Horizontal bars with the categories that have the most businesses.
// Every bar is as long as its share of the biggest row, so the first one always fills its track.
export function CategoryRanking({ categorias, cargando = false }: CategoryRankingProps) {
  const max = Math.max(1, ...categorias.map((categoria) => categoria.total));

  return (
    <section
      aria-labelledby="estadisticas-categorias"
      className="flex min-w-0 flex-1 flex-col gap-3.5 rounded-[20px] border border-line-default bg-surface-white p-6.5"
    >
      <h2 id="estadisticas-categorias" className="font-display text-[22px] leading-[normal] font-bold tracking-[-0.02em] text-brand-ink">
        Categorías más registradas
      </h2>

      {categorias.length === 0 ? (
        <p className="text-sm text-mute">
          {cargando ? 'Cargando categorías…' : 'Aún no hay negocios registrados en ninguna categoría.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {categorias.map((categoria, index) => (
            <li key={categoria.nombre} className="flex items-center gap-3.5">
              <span className="w-37.5 shrink-0 text-[14.5px] leading-[normal] text-brand-ink">{categoria.nombre}</span>

              {/* Track. The bar is decorative: the number on the right carries the value */}
              <span aria-hidden="true" className="flex h-4.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-chip">
                <span
                  className={cn('h-full rounded-full', index === 0 ? 'bg-brand-accent' : 'bg-brand-ink')}
                  style={{ width: `${(categoria.total / max) * 100}%` }}
                />
              </span>

              <span className="w-6 shrink-0 text-right font-mono text-[12px] leading-[normal] text-body-2">{categoria.total}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
