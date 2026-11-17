import { useMemo, useState } from 'react';
import { SearchIcon } from '../../shared/components/icons';
import { FaqItem } from '../components/FaqItem';
import { HelpTopicCard } from '../components/HelpTopicCard';
import { HELP_FAQS, HELP_TOPICS } from '../constants';
import type { HelpTopicId } from '../constants';

const eyebrow = 'font-mono text-[10px] uppercase tracking-[0.15em] text-mute';

// Quita tildes y mayúsculas para que "ubicacion" encuentre "ubicación"
const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Ayuda del comerciante: temas, buscador y preguntas frecuentes.
// Route: /ayuda
export default function HelpPage() {
  const [query, setQuery] = useState('');
  const [topicId, setTopicId] = useState<HelpTopicId | null>(null);
  // Id de la pregunta abierta (solo una a la vez). Empieza con la primera, como en el diseño
  const [openId, setOpenId] = useState<string | null>(HELP_FAQS[0].id);

  const topicSeleccionado = HELP_TOPICS.find((item) => item.id === topicId);

  // Filtra por tema y por lo que se escribe en el buscador (en la pregunta o en la respuesta)
  const faqsVisibles = useMemo(() => {
    const texto = normalizar(query.trim());
    return HELP_FAQS.filter((faq) => {
      if (topicId && faq.topic !== topicId) return false;
      if (!texto) return true;
      return normalizar(`${faq.question} ${faq.answer}`).includes(texto);
    });
  }, [query, topicId]);

  // Tocar el tema activo lo quita; tocar otro lo cambia
  const handleSelectTopic = (id: HelpTopicId) => setTopicId((actual) => (actual === id ? null : id));

  // Tocar la pregunta abierta la cierra
  const handleToggleFaq = (id: string) => setOpenId((actual) => (actual === id ? null : id));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-col gap-2">
        <p className={eyebrow}>Ayuda del sistema</p>
        <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
          ¿En qué te ayudamos?
        </h1>
        <p className="max-w-xl text-base text-mute">Elige un tema o busca tu duda.</p>
      </header>

      {/* Buscador */}
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Busca una duda: registrar negocio, cambiar mi pulso…"
          aria-label="Buscar en la ayuda"
          className="h-12 w-full rounded-full border border-line-border bg-surface-white pr-4 pl-11 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
        />
      </div>

      {/* Temas */}
      <section aria-label="Temas de ayuda">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HELP_TOPICS.map((topic) => (
            <li key={topic.id} className="flex flex-col">
              <HelpTopicCard topic={topic} selected={topic.id === topicId} onSelect={handleSelectTopic} />
            </li>
          ))}
        </ul>
      </section>

      {/* Preguntas frecuentes */}
      <section aria-labelledby="faq-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="faq-title" className="font-display text-2xl font-bold tracking-tight text-brand-ink">
            Preguntas frecuentes
          </h2>

          {topicSeleccionado && (
            <button
              type="button"
              onClick={() => setTopicId(null)}
              className="rounded-full bg-surface-chip px-3 py-1.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-line-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
            >
              {topicSeleccionado.title} ✕
            </button>
          )}
        </div>

        {faqsVisibles.length === 0 ? (
          <p role="status" className="rounded-2xl bg-surface-white p-5 text-sm text-mute">
            No encontramos preguntas con esa búsqueda. Prueba con otras palabras o elige un tema.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {faqsVisibles.map((faq) => (
              <FaqItem key={faq.id} faq={faq} open={faq.id === openId} onToggle={handleToggleFaq} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
