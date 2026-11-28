import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import {
  normalizeImageFilename,
  formatDoubleExtensionWarning,
} from './imageFilenameUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, '../..');
const defaultSourceProductsDir = path.resolve(rootDir, 'images-source/products');
const defaultSourceBrandDir = path.resolve(rootDir, 'images-source/brand');
const defaultOutputProductsDir = path.resolve(__dirname, '../public/images/products');
const defaultOutputBrandDir = path.resolve(__dirname, '../public/images/brand');
const defaultManifestPath = path.resolve(__dirname, '../src/api/demo/images-manifest.json');

export async function processProductImages({
  sourceDir = defaultSourceProductsDir,
  outputDir = defaultOutputProductsDir,
  logger = console,
} = {}) {
  fs.mkdirSync(sourceDir, { recursive: true });
  fs.mkdirSync(outputDir, { recursive: true });

  const entries = [];
  for (const file of fs.readdirSync(sourceDir)) {
    const normalized = normalizeImageFilename(file, { isBrand: false });
    if (!normalized) continue;
    if (normalized.hadDoubleExtension) {
      logger.warn(
        `[images:build] ${formatDoubleExtensionWarning(file, normalized.key)}`
      );
    }
    entries.push({ file, key: normalized.key });
  }

  const rawStems = new Set(entries.map((e) => e.key));
  const expectedOutputFiles = new Set();
  const skuGroups = new Map();

  for (const { file, key } of entries) {
    const galleryMatch = key.match(/^(.+)-(\d+)$/);
    const galleryNum = galleryMatch ? Number(galleryMatch[2]) : null;

    // Es imagen de galería (-2..-12) solo si existe la imagen principal del SKU/color base.
    // Restringir a <= 12 evita confundir fotos por talle (ej. MUJ01-negro-38.jpg) con galería.
    if (
      galleryMatch &&
      galleryNum >= 2 &&
      galleryNum <= 12 &&
      rawStems.has(galleryMatch[1])
    ) {
      const baseSku = galleryMatch[1];
      if (!skuGroups.has(baseSku)) {
        skuGroups.set(baseSku, { mainFile: null, galleryFiles: new Map() });
      }
      skuGroups.get(baseSku).galleryFiles.set(galleryNum, file);
    } else {
      const baseSku = key;
      if (!skuGroups.has(baseSku)) {
        skuGroups.set(baseSku, { mainFile: null, galleryFiles: new Map() });
      }
      skuGroups.get(baseSku).mainFile = file;
    }
  }

  const productsManifest = {};
  let processedCount = 0;

  for (const [sku, group] of skuGroups.entries()) {
    if (!group.mainFile) continue;

    const srcMainPath = path.join(sourceDir, group.mainFile);
    const outMainName = `${sku}.webp`;
    const outThumbName = `${sku}-thumb.webp`;
    const outMainPath = path.join(outputDir, outMainName);
    const outThumbPath = path.join(outputDir, outThumbName);

    await sharp(srcMainPath)
      .resize(800, 800, {
        fit: 'inside',
        withoutEnlargement: false,
      })
      .webp({ quality: 82, effort: 4 })
      .toFile(outMainPath);

    await sharp(srcMainPath)
      .resize(400, 400, {
        fit: 'inside',
        withoutEnlargement: false,
      })
      .webp({ quality: 78, effort: 4 })
      .toFile(outThumbPath);

    expectedOutputFiles.add(outMainName);
    expectedOutputFiles.add(outThumbName);
    processedCount += 1;

    const gallery = [
      {
        main: `/images/products/${outMainName}`,
        thumb: `/images/products/${outThumbName}`,
      },
    ];

    const sortedIndices = Array.from(group.galleryFiles.keys()).sort((a, b) => a - b);
    for (const idx of sortedIndices) {
      const gFile = group.galleryFiles.get(idx);
      const srcGPath = path.join(sourceDir, gFile);
      const gMainName = `${sku}-${idx}.webp`;
      const gThumbName = `${sku}-${idx}-thumb.webp`;
      const gMainPath = path.join(outputDir, gMainName);
      const gThumbPath = path.join(outputDir, gThumbName);

      await sharp(srcGPath)
        .resize(800, 800, {
          fit: 'inside',
          withoutEnlargement: false,
        })
        .webp({ quality: 82, effort: 4 })
        .toFile(gMainPath);

      await sharp(srcGPath)
        .resize(400, 400, {
          fit: 'inside',
          withoutEnlargement: false,
        })
        .webp({ quality: 78, effort: 4 })
        .toFile(gThumbPath);

      expectedOutputFiles.add(gMainName);
      expectedOutputFiles.add(gThumbName);
      processedCount += 1;

      gallery.push({
        main: `/images/products/${gMainName}`,
        thumb: `/images/products/${gThumbName}`,
      });
    }

    productsManifest[sku] = {
      main: `/images/products/${outMainName}`,
      thumb: `/images/products/${outThumbName}`,
      gallery,
    };
  }

  // Limpiar archivos huérfanos en salida que ya no estén en origen
  const existingOutputs = fs.readdirSync(outputDir);
  for (const file of existingOutputs) {
    if (file === '.gitkeep') continue;
    if (!expectedOutputFiles.has(file)) {
      fs.unlinkSync(path.join(outputDir, file));
    }
  }

  return { productsManifest, processedCount, skuCount: Object.keys(productsManifest).length };
}

const BRAND_IMAGE_SPECS = {
  hero: { outName: 'hero.webp', width: 1600, height: 900 },
  'hero-mobile': { outName: 'hero-mobile.webp', width: 900, height: 1125 },
  'category-mujer': { outName: 'category-mujer.webp', width: 800, height: 1000 },
  'category-hombre': { outName: 'category-hombre.webp', width: 800, height: 1000 },
  'category-ninas': { outName: 'category-ninas.webp', width: 800, height: 1000 },
  'category-ninos': { outName: 'category-ninos.webp', width: 800, height: 1000 },
  about: { outName: 'about.webp', width: 1200, height: 900 },
};

export async function processBrandImages({
  sourceDir = defaultSourceBrandDir,
  outputDir = defaultOutputBrandDir,
  logger = console,
} = {}) {
  fs.mkdirSync(sourceDir, { recursive: true });
  fs.mkdirSync(outputDir, { recursive: true });

  for (const file of fs.readdirSync(sourceDir)) {
    const normalized = normalizeImageFilename(file, { isBrand: true });
    if (!normalized) continue;
    if (normalized.hadDoubleExtension) {
      logger.warn(
        `[images:build] ${formatDoubleExtensionWarning(file, normalized.key)}`
      );
    }
    const spec = BRAND_IMAGE_SPECS[normalized.key];
    if (!spec) continue;
    const srcPath = path.join(sourceDir, file);
    await sharp(srcPath)
      .resize(spec.width, spec.height, { fit: 'cover' })
      .webp({ quality: 82 })
      .toFile(path.join(outputDir, spec.outName));
  }

  const checkBrandFile = (name) =>
    fs.existsSync(path.join(outputDir, name)) ? `/images/brand/${name}` : null;

  const hasOg = fs.existsSync(path.join(outputDir, 'og-image.png'));

  return {
    hero: checkBrandFile('hero.webp'),
    heroMobile: checkBrandFile('hero-mobile.webp'),
    'category-mujer': checkBrandFile('category-mujer.webp'),
    'category-hombre': checkBrandFile('category-hombre.webp'),
    'category-ninas': checkBrandFile('category-ninas.webp'),
    'category-ninos': checkBrandFile('category-ninos.webp'),
    about: checkBrandFile('about.webp'),
    ogImage: hasOg ? '/images/brand/og-image.png' : '/og-image.png',
  };
}

export async function run({ manifestPath = defaultManifestPath } = {}) {
  const { productsManifest, processedCount, skuCount } = await processProductImages();
  const brandManifest = await processBrandImages();

  const manifest = {
    generatedAt: new Date().toISOString(),
    brand: brandManifest,
    products: productsManifest,
  };

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

  console.log(
    `[images:build] Completado: ${skuCount} SKUs con imagen (${processedCount} archivos procesados). Manifiesto actualizado en ${manifestPath}`
  );
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  run().catch((err) => {
    console.error('[images:build] Error:', err);
    process.exit(1);
  });
}
