import { Plus, X } from 'lucide-react';
import { FORMATIONS } from '@/formations/presets';
import { cn } from '@/lib/utils';
import type { CustomFormation, FormationId } from '@/types';

interface FormationSelectorProps {
  value: FormationId;
  onChange: (formation: FormationId) => void;
  customFormations?: CustomFormation[];
  onSaveCustomFormation?: () => void;
  onDeleteCustomFormation?: (formation: CustomFormation) => void;
  disabled?: boolean;
}

export function FormationSelector({
  value,
  onChange,
  customFormations = [],
  onSaveCustomFormation,
  onDeleteCustomFormation,
  disabled = false,
}: FormationSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Formation">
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

      {customFormations.map((formation) => {
        const isSelected = formation.id === value;
        return (
          <div
            key={formation.id}
            className={cn(
              'inline-flex min-h-[36px] items-center rounded-[6px] border text-xs sm:text-[13px] font-medium transition-colors',
              isSelected
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-text-primary hover:bg-surface-secondary'
            )}
          >
            <button
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(formation.id)}
              className={cn(
                'min-h-[34px] pl-2.5 py-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                onDeleteCustomFormation ? 'pr-1.5' : 'pr-2.5'
              )}
            >
              {formation.label}
            </button>
            {onDeleteCustomFormation && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onDeleteCustomFormation(formation)}
                aria-label={`Delete formation ${formation.label}`}
                title={`Delete ${formation.label}`}
                className={cn(
                  'mr-1 flex h-6 w-6 items-center justify-center rounded-[4px] transition-colors cursor-pointer',
                  isSelected
                    ? 'text-white/80 hover:bg-white/20 hover:text-white'
                    : 'text-text-muted hover:bg-error-subtle hover:text-error'
                )}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}

      {onSaveCustomFormation && (
        <button
          type="button"
          disabled={disabled}
          onClick={onSaveCustomFormation}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-[6px] border border-dashed border-border bg-bg px-2.5 py-1 text-xs sm:text-[13px] font-medium text-text-secondary transition-colors hover:border-primary hover:text-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Save formation</span>
        </button>
      )}
    </div>
  );
}
