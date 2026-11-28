import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Breadcrumb discreto y accesible (`Inicio / Mujer / Sandalias`).
 */
const Breadcrumb = ({ items = [], className = '' }) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <nav aria-label="Ruta de navegación" className={className}>
      <ol className="flex items-center flex-wrap gap-1.5 text-xs text-content-secondary">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && <span aria-hidden="true">/</span>}
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className="hover:text-content transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={isLast ? 'text-content font-medium' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
