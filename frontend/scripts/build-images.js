import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, '../..');
const sourceProductsDir = path.resolve(rootDir, 'images-source/products');
const sourceBrandDir = path.resolve(rootDir, 'images-source/brand');
const outputProductsDir = path.resolve(__dirname, '../public/images/products');
const outputBrandDir = path.resolve(__dirname, '../public/images/brand');
const manifestPath = path.resolve(__dirname, '../src/api/demo/images-manifest.json');

const VALID_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

async function processProductImages() {
  fs.mkdirSync(sourceProductsDir, { recursive: true });
  fs.mkdirSync(outputProductsDir, { recursive: true });

  const sourceFiles = fs
    .readdirSync(sourceProductsDir)
    .filter((f) => VALID_EXTENSIONS.has(path.extname(f).toLowerCase()));

  // Conjunto de nombres base (sin extensión) presentes en images-source/products
  const rawStems = new Set(sourceFiles.map((f) => path.parse(f).name.trim()));
  const expectedOutputFiles = new Set();

  // Mapa: sku -> { mainFile, galleryMap: Map<index, file> }
  const skuGroups = new Map();

  for (const file of sourceFiles) {
    const stem = path.parse(file).name.trim();
    const galleryMatch = stem.match(/^(.+)-(\d+)$/);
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
      const galleryIdx = galleryNum;
      if (!skuGroups.has(baseSku)) {
        skuGroups.set(baseSku, { mainFile: null, galleryFiles: new Map() });
      }
      skuGroups.get(baseSku).galleryFiles.set(galleryIdx, file);
    } else {
      const baseSku = stem;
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

    const srcMainPath = path.join(sourceProductsDir, group.mainFile);
    const outMainName = `${sku}.webp`;
    const outThumbName = `${sku}-thumb.webp`;
    const outMainPath = path.join(outputProductsDir, outMainName);
    const outThumbPath = path.join(outputProductsDir, outThumbName);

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
      const srcGPath = path.join(sourceProductsDir, gFile);
      const gMainName = `${sku}-${idx}.webp`;
      const gThumbName = `${sku}-${idx}-thumb.webp`;
      const gMainPath = path.join(outputProductsDir, gMainName);
      const gThumbPath = path.join(outputProductsDir, gThumbName);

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

  // Limpiar archivos huérfanos en frontend/public/images/products/ que ya no estén en images-source/products/
  const existingOutputs = fs.readdirSync(outputProductsDir);
  for (const file of existingOutputs) {
    if (file === '.gitkeep') continue;
    if (!expectedOutputFiles.has(file)) {
      fs.unlinkSync(path.join(outputProductsDir, file));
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

async function processBrandImages() {
  fs.mkdirSync(sourceBrandDir, { recursive: true });
  fs.mkdirSync(outputBrandDir, { recursive: true });

  const brandSourceFiles = fs
    .readdirSync(sourceBrandDir)
    .filter((f) => VALID_EXTENSIONS.has(path.extname(f).toLowerCase()));

  for (const file of brandSourceFiles) {
    const stem = path.parse(file).name.trim().toLowerCase();
    const spec = BRAND_IMAGE_SPECS[stem];
    if (!spec) continue;
    const srcPath = path.join(sourceBrandDir, file);
    await sharp(srcPath)
      .resize(spec.width, spec.height, { fit: 'cover' })
      .webp({ quality: 82 })
      .toFile(path.join(outputBrandDir, spec.outName));
  }

  const checkBrandFile = (name) =>
    fs.existsSync(path.join(outputBrandDir, name)) ? `/images/brand/${name}` : null;

  const hasOg = fs.existsSync(path.join(outputBrandDir, 'og-image.png'));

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

async function run() {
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

run().catch((err) => {
  console.error('[images:build] Error:', err);
  process.exit(1);
});
