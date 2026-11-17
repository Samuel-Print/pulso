// Gray block used to draw the placeholders
const block = 'bg-surface-chip';

// Placeholder with the exact shape of the "Mi pulso" screen (status cards, note, preview and history).
// It is shown while the businesses load, so the page does not jump when the real content arrives
export function PulseSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid animate-pulse gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <span className="sr-only">Cargando tu pulso…</span>

      {/* ---------- Left: five status cards + note and visibility ---------- */}
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-col gap-3.5">
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex items-center gap-4 rounded-[22px] border-2 border-line-default bg-surface-white px-5 py-4"
            >
              <div className={`size-11 shrink-0 rounded-full ${block}`} />
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <div className={`h-5 w-3/5 rounded ${block}`} />
                <div className={`h-3.5 w-2/5 rounded ${block}`} />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-6 rounded-3xl bg-surface-white p-6 lg:p-8">
          <div className="flex flex-col gap-3">
            <div className={`h-4 w-2/3 rounded ${block}`} />
            <div className={`h-12 w-full rounded-xl ${block}`} />
            <div className={`h-3 w-12 self-end rounded ${block}`} />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-1 flex-col gap-2.5">
              <div className={`h-4 w-1/2 rounded ${block}`} />
              <div className={`h-3.5 w-3/4 rounded ${block}`} />
            </div>
            <div className={`h-6 w-11 shrink-0 rounded-full ${block}`} />
          </div>
        </div>
      </div>

      {/* ---------- Right: citizen preview and history ---------- */}
      <div aria-hidden="true" className="flex flex-col gap-8">
        <section className="flex flex-col gap-4">
          <div className={`h-3 w-40 rounded ${block}`} />
          <div className="rounded-3xl border border-line-default bg-surface-white p-6">
            <div className="flex items-center justify-between gap-3">
              <div className={`h-8 w-48 rounded-full ${block}`} />
              <div className={`h-3 w-16 rounded ${block}`} />
            </div>
            <div className={`mt-5 h-9 w-4/5 rounded ${block}`} />
            <div className={`mt-3 h-4 w-1/2 rounded ${block}`} />
            <div className={`mt-5 h-5 w-full rounded ${block}`} />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <div className={`h-3 w-36 rounded ${block}`} />
          <div className="flex flex-col gap-3.5">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="flex items-center justify-between gap-3">
                <div className="flex flex-1 items-center gap-3">
                  <div className={`size-2.5 shrink-0 rounded-full ${block}`} />
                  <div className={`h-4 w-44 max-w-full rounded ${block}`} />
                </div>
                <div className={`h-3 w-14 shrink-0 rounded ${block}`} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}