import React, { forwardRef } from 'react';

const Select = forwardRef(({ label, error, options, className = '', ...props }, ref) => {
  return (
    <div className="w-full min-w-0 max-w-full">
      {label && (
        <label className="block text-xs font-medium text-content-secondary mb-1.5 tracking-normal">
          {label}
        </label>
      )}
      <select
        ref={ref}
        className={`block w-full min-w-0 max-w-full min-h-[44px] rounded-md bg-surface border border-border-strong text-content text-sm py-2 px-3 transition-smooth focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed ${
          error ? 'border-status-error focus:border-status-error focus:ring-status-error' : ''
        } ${className}`}
        {...props}
      >
        {options.map((opt, idx) => (
          <option key={idx} value={opt.value} className="bg-surface text-content">
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-status-error font-medium">{error}</p>}
    </div>
  );
});

Select.displayName = 'Select';
export default Select;
