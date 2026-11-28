import React from 'react';

const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    brand: 'bg-brand text-white border-transparent font-medium',
    discount: 'bg-brand text-white border-transparent font-medium tabular-nums',
    out: 'bg-content/85 text-white border-transparent font-medium',
    new: 'bg-surface/95 text-content border-border font-medium',
    pending: 'bg-status-warning-bg text-status-warning border-status-warning-border font-medium',
    confirmed: 'bg-brand text-white border-transparent font-medium',
    delivered: 'bg-status-success-bg text-status-success border-status-success-border font-medium',
    cancelled: 'bg-status-error-bg text-status-error border-status-error-border font-medium',
    sale: 'bg-surface-elevated text-brand-deep border-border font-medium',
    neutral: 'bg-surface-hover text-content-secondary border-transparent font-medium',
    default: 'bg-surface-hover text-content-secondary border-transparent font-medium',
  };

  const style = variants[variant?.toLowerCase()] || variants.default;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-xs leading-tight border ${style} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
