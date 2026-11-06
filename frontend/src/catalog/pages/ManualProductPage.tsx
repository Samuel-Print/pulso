import { CancelLink, ProductForm } from '../components/ProductForm';

// Manual product registration. Shown inside SellerLayout, which draws the sidebar.
// Route: /catalogo/manual
export default function ManualProductPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4 italic">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
            Catálogo con IA · Registro manual
          </p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Agregar producto
          </h1>
          <p className="max-w-xl text-base text-mute">
            Registra un producto o servicio sin usar la IA. Se guarda como borrador y aparece en tu mini-tienda cuando lo publiques.
          </p>
        </div>

        <CancelLink to="/catalogo" />
      </header>

      <ProductForm />
    </div>
  );
}
