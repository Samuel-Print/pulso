interface Props {
  className?: string;
}

// Pulso logo: pulse icon + wordmark.
// "not-italic" cancels the italic inherited from the layout root, so the logo is never slanted.
export function BrandMark({ className = '' }: Props) {
  return (
    <div className={`flex items-center gap-2.5 font-display font-bold not-italic ${className}`}>
      {/* Decorative icon: hidden from screen readers because the text next to it carries the meaning */}
      <svg width="34" height="22" viewBox="0 0 34 22" fill="none" aria-hidden="true" className="text-brand-accent">
        <path
          d="M1 11h8l3-8 5 16 4-12 2 4h10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      pulso
    </div>
  );
}