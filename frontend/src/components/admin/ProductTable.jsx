import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FiEdit2,
  FiTrash2,
  FiBox,
  FiStar,
  FiCopy,
  FiExternalLink,
  FiMoreHorizontal,
  FiEye,
  FiEyeOff,
} from 'react-icons/fi';
import themeConfig from '../../config/theme';
import { resolveProductImage } from '../../utils/productImages';

const ProductTable = ({
  products,
  onEdit,
  onDelete,
  onDuplicate,
  onToggleActive,
  onToggleFeatured,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  onClearFilters,
}) => {
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!openMenuId) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [openMenuId]);

  const allSelected =
    products.length > 0 &&
    products.every((p) => selectedIds.includes(p.id || p._id));

  if (!products || products.length === 0) {
    return (
      <div className="bg-surface rounded-[12px] border border-border p-10 text-center space-y-2">
        <FiBox className="mx-auto text-content-secondary/50" size={28} aria-hidden="true" />
        <p className="text-sm font-medium text-content">
          No se encontraron productos con los filtros actuales
        </p>
        <p className="text-xs text-content-secondary">
          Probá ajustando la búsqueda, categoría o estado de stock.
        </p>
        {onClearFilters && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-[44px] px-4 rounded-[10px] border border-border-strong text-xs font-medium text-content hover:border-content transition-colors"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={menuContainerRef}
      tabIndex={0}
      role="region"
      aria-label="Tabla de productos"
      className="overflow-x-auto bg-surface rounded-[12px] border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <table className="w-full divide-y divide-border text-sm">
        <thead className="bg-surface sticky top-0 z-10 border-b border-border">
          <tr>
            {onToggleSelect && (
              <th scope="col" className="px-2.5 py-3 text-left w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  className="rounded border-border-strong text-brand focus:ring-brand cursor-pointer"
                  aria-label="Seleccionar todos los productos de la página"
                />
              </th>
            )}
            <th
              scope="col"
              className="sticky left-0 z-20 bg-surface px-2.5 xl:px-3.5 py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap"
            >
              Producto
            </th>
            <th
              scope="col"
              className="px-2.5 xl:px-3.5 py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap"
            >
              Categoría
            </th>
            <th
              scope="col"
              className="px-2.5 xl:px-3.5 py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap"
            >
              Precio
            </th>
            <th
              scope="col"
              className="px-2.5 xl:px-3.5 py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap"
            >
              Stock
            </th>
            <th
              scope="col"
              className="px-2.5 xl:px-3.5 py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap"
            >
              Estado
            </th>
            <th
              scope="col"
              className="px-2.5 xl:px-3.5 py-3 text-right text-xs font-medium text-content-secondary whitespace-nowrap"
            >
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {products.map((product) => {
            const productId = product.id || product._id;
            const priceFormatted = Number(product.price || 0).toLocaleString('es-AR');
            const resolvedImg = resolveProductImage(product);
            const imageUrl =
              resolvedImg?.thumb || resolvedImg?.main || product.imageUrl || product.image;
            const variantCount = Array.isArray(product.variants) ? product.variants.length : 0;
            const totalStock =
              variantCount > 0
                ? product.variants
                    .filter((v) => v.active !== false)
                    .reduce((sum, v) => sum + Number(v.stock || 0), 0)
                : Number(product.stock || 0);
            const isFeatured = Boolean(product.featured || product.badge === 'Destacado');
            const isActive = product.active !== false;
            const isSelected = selectedIds.includes(productId);
            const isMenuOpen = openMenuId === productId;

            const stockDotClass =
              totalStock > 3
                ? 'bg-status-success'
                : totalStock > 0
                ? 'bg-status-warning'
                : 'bg-status-error';

            return (
              <tr
                key={productId}
                onClick={() => onEdit(product)}
                className={`group h-14 hover:bg-surface-hover/50 cursor-pointer transition-colors ${
                  isSelected ? 'bg-surface-elevated/50' : ''
                }`}
              >
                {onToggleSelect && (
                  <td className="px-2.5 py-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(productId)}
                      className="rounded border-border-strong text-brand focus:ring-brand cursor-pointer"
                      aria-label={`Seleccionar ${product.name}`}
                    />
                  </td>
                )}

                <td className="sticky left-0 z-10 bg-surface group-hover:bg-surface-hover/50 px-2.5 xl:px-3.5 py-2 whitespace-nowrap transition-colors">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 shrink-0 rounded-[8px] bg-surface-placeholder overflow-hidden flex items-center justify-center text-content-secondary">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          width="40"
                          height="40"
                          alt=""
                          className="w-10 h-10 object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <FiBox size={15} aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        title={product.name}
                        className="text-sm font-medium text-content truncate max-w-[125px] lg:max-w-[155px] xl:max-w-[205px] group-hover:text-brand-deep transition-colors"
                      >
                        {product.name}
                      </p>
                      <p className="text-xs text-content-secondary font-mono truncate max-w-[125px] lg:max-w-[155px] xl:max-w-[205px]">
                        {product.sku || 'Sin SKU'}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-2.5 xl:px-3.5 py-2 whitespace-nowrap text-xs text-content-secondary">
                  {(() => {
                    const catLabel = product.category?.parent?.name
                      ? `${product.category.parent.name} · ${product.category.name}`
                      : product.category?.name || 'General';
                    return (
                      <span
                        title={catLabel}
                        className="block truncate max-w-[115px] xl:max-w-[165px]"
                      >
                        {catLabel}
                      </span>
                    );
                  })()}
                </td>

                <td className="px-2.5 xl:px-3.5 py-2 whitespace-nowrap">
                  <div className="text-sm font-semibold text-content tabular-nums">
                    {themeConfig.brand.currencySymbol}
                    {priceFormatted}
                  </div>
                  {product.wholesalePrice != null && (
                    <div className="text-xs text-content-secondary tabular-nums">
                      Mayor: {themeConfig.brand.currencySymbol}
                      {Number(product.wholesalePrice).toLocaleString('es-AR')}
                    </div>
                  )}
                </td>

                <td className="px-2.5 xl:px-3.5 py-2 whitespace-nowrap text-xs text-content tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${stockDotClass}`} aria-hidden="true" />
                    <span>
                      {totalStock === 0
                        ? 'Sin stock'
                        : `${totalStock} ${totalStock === 1 ? 'par' : 'pares'}`}
                    </span>
                  </span>
                </td>

                <td className="px-2.5 xl:px-3.5 py-2 whitespace-nowrap text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-content">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isActive ? 'bg-status-success' : 'bg-content-secondary/50'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{isActive ? 'Activo' : 'Pausado'}</span>
                  </span>
                </td>

                <td
                  className="px-2.5 xl:px-3.5 py-2 whitespace-nowrap text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-0.5 relative">
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      aria-label={`Editar ${product.name}`}
                      title="Editar"
                      className="min-w-[44px] min-h-[44px] px-2 xl:px-3 rounded-[10px] text-xs font-medium text-content hover:bg-surface-hover transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <FiEdit2 size={14} aria-hidden="true" />
                      <span className="hidden xl:inline">Editar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenMenuId(isMenuOpen ? null : productId)}
                      aria-expanded={isMenuOpen}
                      aria-label={`Más acciones para ${product.name}`}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content hover:bg-surface-hover transition-colors"
                    >
                      <FiMoreHorizontal size={16} />
                    </button>

                    {isMenuOpen && (
                      <div className="absolute right-0 top-11 w-48 rounded-[12px] bg-surface border border-border shadow-lifted py-1.5 z-30 text-left">
                        {onToggleActive && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onToggleActive(product);
                            }}
                            className="w-full min-h-[40px] px-3.5 py-2 flex items-center gap-2 text-xs text-content hover:bg-surface-hover transition-colors"
                          >
                            {isActive ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                            <span>{isActive ? 'Pausar publicación' : 'Activar publicación'}</span>
                          </button>
                        )}
                        {onToggleFeatured && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onToggleFeatured(product);
                            }}
                            className="w-full min-h-[40px] px-3.5 py-2 flex items-center gap-2 text-xs text-content hover:bg-surface-hover transition-colors"
                          >
                            <FiStar size={14} className={isFeatured ? 'text-status-warning' : ''} />
                            <span>{isFeatured ? 'Quitar destacado' : 'Destacar'}</span>
                          </button>
                        )}
                        {onDuplicate && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onDuplicate(product);
                            }}
                            className="w-full min-h-[40px] px-3.5 py-2 flex items-center gap-2 text-xs text-content hover:bg-surface-hover transition-colors"
                          >
                            <FiCopy size={14} />
                            <span>Duplicar</span>
                          </button>
                        )}
                        <Link
                          to={`/producto/${productId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpenMenuId(null)}
                          className="w-full min-h-[40px] px-3.5 py-2 flex items-center gap-2 text-xs text-content hover:bg-surface-hover transition-colors"
                        >
                          <FiExternalLink size={14} />
                          <span>Ver en tienda</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            if (window.confirm(`¿Eliminar ${product.name}?`)) {
                              onDelete(productId);
                            }
                          }}
                          className="w-full min-h-[40px] px-3.5 py-2 flex items-center gap-2 text-xs text-status-error hover:bg-status-error-bg transition-colors"
                        >
                          <FiTrash2 size={14} />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default ProductTable;
