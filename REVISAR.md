# REVISAR — Observaciones del Catálogo Paola Calzados

Este documento fue generado automáticamente por `npm run import:catalog` a partir de `catalogo_paola.csv`.

## Resumen General de Importación

- **Filas procesadas en el CSV (modelo + color):** 3
- **Modelos únicos (agrupados por `sku_base`):** 2
- **Variantes expandidas (color × talle):** 22
- **Filas con `estado = revisar`:** 0
- **Filas sin `precio_minorista_ars` válido:** 0
- **Filas con `talles` o `stock_por_talle` inválidos:** 0
- **Filas con `color` vacío:** 0
- **`sku_base` duplicados con distinto `nombre`:** 0
- **`sku_base` vacíos completados automáticamente (`PAO-XXXX`):** 0

---

## 1. Filas con `estado = revisar`

_Sin filas marcadas como `revisar`._

---

## 2. Filas sin Precio Minorista (`precio_minorista_ars` vacío o inválido)

_Todas las filas tienen `precio_minorista_ars` válido._

---

## 3. Filas con Talles o Stock Inválidos

_Sin errores en columnas `talles` ni `stock_por_talle`._

---

## 4. Filas con Color Vacío

_Todas las filas tienen `color` definido._

---

## 5. `sku_base` Duplicado con Nombre Distinto

_No se detectaron conflictos de nombre dentro de un mismo `sku_base`._

---

## 6. Notas en Filas Activas

| Fila | SKU Base | Nombre | Color | Nota |
|------|----------|--------|-------|------|
| 2 | `PAO01` | Zapatilla Urbana Ejemplo | Blanco | Fila de ejemplo con PRECIO FICTICIO DE PRUEBA — reemplazar por catálogo real |
| 3 | `PAO01` |  | Negro | Segundo color del mismo sku_base (hereda nombre y descripción) — PRECIO FICTICIO DE PRUEBA |
| 4 | `PAO02` | Sandalia Faja Ejemplo | Fucsia | Fila de ejemplo con PRECIO FICTICIO DE PRUEBA — reemplazar por catálogo real |
