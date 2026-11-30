import { FORMATIONS } from '@/formations/presets';
import { cn } from '@/lib/utils';
import type { FormationId } from '@/types';

interface FormationSelectorProps {
  value: FormationId;
  onChange: (formation: FormationId) => void;
  disabled?: boolean;
}

export function FormationSelector({
  value,
  onChange,
  disabled = false,
}: FormationSelectorProps) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Formation">
      {FORMATIONS.map((formation) => {
        const isSelected = formation.id === value;
        return (
          <button
            key={formation.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={disabled}
            onClick={() => onChange(formation.id)}
            className={cn(
              'min-h-[36px] rounded-[6px] border px-2.5 py-1 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              isSelected
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-text-primary hover:bg-surface-secondary'
            )}
          >
            {formation.label}
          </button>
        );
      })}
    </div>
  );
}
