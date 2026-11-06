import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../auth/services/authApi';
import { getLegal } from '../services/legalApi';
import type { LegalResponse } from '../services/legalApi';

interface Props {
  // Which document this route shows: /terminos or /privacidad
  section: 'terminos' | 'privacidad';
}

// Shows the terms or the privacy policy that the backend sends (GET /api/legal)
export default function LegalPage({ section }: Props) {
  const [legal, setLegal] = useState<LegalResponse | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    // "activo" avoids updating the state if the page is closed before the answer arrives
    let activo = true;

    getLegal()
      .then((datos) => {
        if (activo) setLegal(datos);
      })
      .catch((err) => {
        if (activo) setError(err instanceof ApiError ? err.message : 'No pudimos cargar el documento.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const documento = legal ? (section === 'terminos' ? legal.terminos : legal.politicaDatos) : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 lg:py-16">
      <article className="rounded-3xl bg-surface-white p-6 lg:p-10" aria-busy={cargando}>
        {cargando && <p className="text-mute">Cargando documento…</p>}

        {error && (
          <p role="alert" className="text-brand-borgona">
            {error}
          </p>
        )}

        {documento && legal && (
          <>
            <p className="mb-2 font-mono text-[11px] tracking-[0.15em] text-mute uppercase">
              Versión {legal.version}
            </p>
            <h1 className="mb-6 font-display text-[30px] leading-tight font-bold tracking-tight text-brand-ink">
              {documento.titulo}
            </h1>
            <div className="flex flex-col gap-4 text-base leading-relaxed text-body">
              {documento.contenido.map((parrafo, i) => (
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          </>
        )}

        <Link
          to="/login"
          className="mt-8 inline-block font-medium text-brand-ink underline underline-offset-2 hover:text-brand-borgona"
        >
          Volver a crear mi cuenta
        </Link>
      </article>
    </div>
  );
}