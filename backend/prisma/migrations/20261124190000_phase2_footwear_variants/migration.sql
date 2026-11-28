-- Fase 2: Modelo de Calzado (talle x color), precio mayorista nullable y stock derivado

-- Backfill defensivo para bases existentes antes de aplicar NOT NULL
UPDATE "ProductVariant" SET "color" = 'Único' WHERE "color" IS NULL OR BTRIM("color") = '';
UPDATE "ProductVariant" SET "size" = 'Único' WHERE "size" IS NULL OR BTRIM("size") = '';

-- Desambiguar posibles duplicados previos de (productId, color, size) antes de crear el índice único
WITH ranked_variants AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (PARTITION BY "productId", "color", "size" ORDER BY "createdAt" ASC, "id" ASC) AS rn
  FROM "ProductVariant"
)
UPDATE "ProductVariant" pv
SET "size" = pv."size" || '-' || rv.rn
FROM ranked_variants rv
WHERE pv."id" = rv."id" AND rv.rn > 1;

-- Agregar precio mayorista en Product
ALTER TABLE "Product" ADD COLUMN "wholesalePrice" DECIMAL(65,30);

-- Actualizar ProductVariant: quitar type/flavor/volume, agregar wholesalePrice y exigir size y color
ALTER TABLE "ProductVariant"
  DROP COLUMN IF EXISTS "type",
  DROP COLUMN IF EXISTS "flavor",
  DROP COLUMN IF EXISTS "volume",
  ADD COLUMN "wholesalePrice" DECIMAL(65,30),
  ALTER COLUMN "size" SET NOT NULL,
  ALTER COLUMN "color" SET NOT NULL;

-- Restricción única compuesta (productId, color, size)
CREATE UNIQUE INDEX "ProductVariant_productId_color_size_key" ON "ProductVariant"("productId", "color", "size");

-- Sincronizar Product.stock derivado como suma del stock de sus variantes activas
UPDATE "Product" p
SET "stock" = COALESCE((
  SELECT SUM(v."stock")
  FROM "ProductVariant" v
  WHERE v."productId" = p."id" AND v."active" = true
), 0)
WHERE EXISTS (SELECT 1 FROM "ProductVariant" v2 WHERE v2."productId" = p."id");
