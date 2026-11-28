import React from 'react';

const FootwearMinimalIcon = ({ type = 'default', className = 'w-11 h-11' }) => {
  const normalized = String(type || '').toLowerCase();

  if (normalized.includes('sandal') || normalized.includes('ojota')) {
    return (
      <svg
        className={className}
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 27.5c8.5 1.8 18.5 1.8 29.5 0a2.5 2.5 0 0 1 .5 4.8c-10.5 1.6-20 1.6-29.5 0A2.2 2.2 0 0 1 5 27.5Z" />
        <path d="M12 28c1.5-5.5 5-9 10-9.5" />
        <path d="M23 28.5c.8-4.5 3.2-7.5 6.8-8.2" />
        <path d="M8 27.5l2.5-9.5h3.5l-1 9.5" />
      </svg>
    );
  }

  if (normalized.includes('bota') || normalized.includes('borcego')) {
    return (
      <svg
        className={className}
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10 8h9l1 11c2.5 2.8 6 4.2 12 5a3 3 0 0 1 2.5 3v3.5H8V8Z" />
        <path d="M8 30.5h26.5v3H8z" />
        <path d="M19 14h-3M19 18h-3" />
      </svg>
    );
  }

  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 25.5V16c0-.8.7-1.4 1.5-1.1 2.4.9 4.5 1.4 6.5 1.4 2.2 0 4-1.3 5-3.3.4-.8 1.4-.9 2-.3l9.2 8.7c2 .5 3.8 1.7 4.4 3.6.3.9-.3 1.9-1.3 2H7.5A1.5 1.5 0 0 1 6 25.5Z" />
      <path d="M6 28.5h28.5a1.5 1.5 0 0 1 0 3H7.5a1.5 1.5 0 0 1-1.5-1.5v-1.5Z" />
      <path d="M21 17.5l2.5-1.5M23.8 20.2l2.5-1.5" />
    </svg>
  );
};

export const ProductPlaceholder = ({
  categoryName = '',
  label = '',
  size = 'md',
}) => {
  const iconType = categoryName || label;
  const iconSize = size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-8 h-8' : 'w-11 h-11';

  return (
    <div
      className="w-full h-full bg-surface-placeholder flex items-center justify-center p-4 select-none"
      aria-hidden="true"
    >
      <FootwearMinimalIcon
        type={iconType}
        className={`${iconSize} text-content-secondary/50 transition-transform duration-200 ease-out motion-safe:group-hover:scale-105`}
      />
    </div>
  );
};

export default ProductPlaceholder;
