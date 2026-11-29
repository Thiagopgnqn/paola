import React, { forwardRef, useId } from 'react';

const Input = forwardRef(
  (
    {
      id,
      label,
      optional = false,
      hint,
      error,
      icon: Icon,
      className = '',
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || props.name || generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="w-full min-w-0 max-w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-content mb-1.5"
          >
            <span>{label}</span>
            {optional && (
              <span className="text-xs font-normal text-content-secondary ml-1.5">
                (opcional)
              </span>
            )}
          </label>
        )}
        {hint && (
          <p id={hintId} className="text-xs text-content-secondary mb-1.5">
            {hint}
          </p>
        )}
        <div className="relative min-w-0 max-w-full">
          {Icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-content-secondary">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={describedBy}
            className={`block w-full min-w-0 max-w-full min-h-[44px] rounded-[10px] bg-surface border text-content placeholder:text-content-secondary/65 text-sm py-2 px-3 transition-colors focus:outline-none focus:ring-2 ${
              Icon ? 'pl-9' : 'pl-3'
            } ${
              error
                ? 'border-status-error user-invalid-fallback focus:border-status-error focus:ring-status-error/20'
                : 'border-border-strong focus:border-brand focus:ring-brand/20'
            } ${className}`}
            {...props}
          />
        </div>
        {error && (
          <p id={errorId} className="mt-1.5 text-xs text-status-error font-medium">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
