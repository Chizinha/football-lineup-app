import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-hover active:bg-primary-hover border border-transparent',
  secondary:
    'bg-surface text-text-primary border border-border hover:bg-surface-secondary active:bg-surface-secondary',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface-secondary hover:text-text-primary',
  destructive:
    'bg-error text-white hover:opacity-90 active:opacity-90 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-[13px] gap-1.5',
  md: 'min-h-[44px] px-4 py-2 text-sm gap-2',
  icon: 'min-h-[44px] min-w-[44px] p-2 justify-center',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'secondary', size = 'md', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center rounded-[8px] font-medium transition-colors duration-150',
          'disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
