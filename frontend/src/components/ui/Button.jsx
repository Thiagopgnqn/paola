import React, { forwardRef } from 'react';
import Spinner from './Spinner';

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      loading = false,
      disabled,
      className = '',
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex justify-center items-center font-medium rounded-[10px] transition-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas select-none';

    const variants = {
      primary:
        'bg-brand text-white hover:bg-brand-deep border border-transparent font-semibold',
      secondary:
        'border border-content bg-transparent text-content hover:bg-content hover:text-white',
      outline:
        'border border-content bg-transparent text-content hover:bg-content hover:text-white',
      tertiary:
        'bg-transparent border border-transparent text-content underline underline-offset-4 hover:text-brand-deep px-0',
      ghost:
        'text-content-secondary hover:text-content hover:bg-surface-hover border border-transparent',
      danger:
        'bg-status-error-bg text-status-error hover:bg-rose-600 hover:text-white border border-status-error-border',
    };

    const sizes = {
      sm: 'min-h-[36px] px-3 py-1.5 text-xs',
      md: 'min-h-[44px] px-5 py-2.5 text-sm',
      lg: 'min-h-[48px] px-6 py-3 text-sm sm:text-base',
    };

    const width = fullWidth ? 'w-full' : '';
    const stateClasses =
      disabled || loading ? 'opacity-50 cursor-not-allowed pointer-events-none' : '';

    const spinnerColor = variant === 'primary' ? 'text-white' : 'text-current';

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${baseStyles} ${variants[variant] || variants.primary} ${
          variant === 'tertiary' ? 'min-h-[44px] text-sm py-2' : sizes[size] || sizes.md
        } ${width} ${stateClasses} ${className}`}
        {...props}
      >
        {loading && (
          <Spinner
            size="sm"
            className="mr-2"
            color={spinnerColor}
          />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
