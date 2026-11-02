import { LIMITS } from '../constants';
import type { FormErrors, SocialNetworkInput } from '../types';
import { Button, Input } from '../../shared/components';

interface SocialNetworksFieldProps {
  items: SocialNetworkInput[];
  onChange: (items: SocialNetworkInput[]) => void;
  // Errors keyed "redesSociales.<index>" for rows, or "redesSociales" for the whole list
  errors: FormErrors;
}

// Optional dynamic list of { red, enlace } rows. The list is capped to the number the API accepts.
export function SocialNetworksField({ items, onChange, errors }: SocialNetworksFieldProps) {
  const updateRow = (index: number, changes: Partial<SocialNetworkInput>) => {
    onChange(items.map((item, i) => (i === index ? { ...item, ...changes } : item)));
  };

  const removeRow = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const addRow = () => {
    onChange([...items, { red: '', enlace: '' }]);
  };

  return (
    <fieldset id="est-redesSociales" tabIndex={-1} className="flex flex-col gap-4 outline-none">
      <legend className="mb-1 text-sm font-semibold text-body">Redes sociales (opcional)</legend>

      {errors.redesSociales && (
        <p role="alert" className="text-sm text-brand-borgona">
          {errors.redesSociales}
        </p>
      )}

      {items.map((item, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-xl border border-line-default bg-surface-paper p-4"
        >
          <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
            <Input
              id={`est-redesSociales-${index}`}
              label={`Red social ${index + 1}`}
              placeholder="Instagram"
              maxLength={LIMITS.redName}
              value={item.red}
              onChange={(event) => updateRow(index, { red: event.target.value })}
            />
            <Input
              label={`Enlace o usuario ${index + 1}`}
              placeholder="@mi_negocio o https://..."
              maxLength={LIMITS.redLink}
              value={item.enlace}
              onChange={(event) => updateRow(index, { enlace: event.target.value })}
              error={errors[`redesSociales.${index}`]}
            />
          </div>

          <Button variant="secondary" className="self-start" onClick={() => removeRow(index)}>
            Quitar red social
          </Button>
        </div>
      ))}

      {items.length < LIMITS.redesSociales && (
        <Button variant="secondary" className="self-start" onClick={addRow}>
          + Agregar red social
        </Button>
      )}
    </fieldset>
  );
}
