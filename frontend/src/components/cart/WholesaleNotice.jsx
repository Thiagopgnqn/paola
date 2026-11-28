import React from 'react';
import { FiPackage } from 'react-icons/fi';
import { cartHasWholesaleEligibleItem } from '../../utils/wholesale';

const WholesaleNotice = ({ items = [], quote = null, compact = false }) => {
  const wholesale = quote?.wholesale;
  if (!wholesale) return null;

  const isApplied = Boolean(wholesale.applied);
  const pairsMissing = Number(wholesale.pairsMissing || 0);
  const totalPairs = Number(wholesale.totalPairs || 0);

  if (isApplied) {
    return (
      <div
        role="status"
        className={`rounded-[10px] bg-surface-elevated border border-border text-content ${
          compact ? 'px-3 py-2 text-xs' : 'p-3.5 text-xs'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-content">
            <FiPackage className="shrink-0 text-content" size={14} aria-hidden="true" />
            <span>Precio mayorista aplicado</span>
          </span>
          <span className="text-content-secondary tabular-nums shrink-0">
            {totalPairs} {totalPairs === 1 ? 'par' : 'pares'}
          </span>
        </div>
      </div>
    );
  }

  if (pairsMissing > 0 && cartHasWholesaleEligibleItem(items, quote)) {
    return (
      <div
        role="status"
        className={`rounded-[10px] bg-surface-elevated border border-border text-content ${
          compact ? 'px-3 py-2 text-xs' : 'p-3.5 text-xs'
        }`}
      >
        <p className="inline-flex items-center gap-1.5 font-medium text-content">
          <FiPackage className="shrink-0 text-content" size={14} aria-hidden="true" />
          <span>
            Sumá {pairsMissing} {pairsMissing === 1 ? 'par' : 'pares'} más y pagás precio mayorista
          </span>
        </p>
      </div>
    );
  }

  return null;
};

export default WholesaleNotice;
