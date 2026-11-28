import fs from 'fs';
import os from 'os';
import path from 'path';
import sharp from 'sharp';
import { describe, it, expect, vi } from 'vitest';
import {
  normalizeImageFilename,
  formatDoubleExtensionWarning,
} from '../../scripts/imageFilenameUtils';
import { processProductImages } from '../../scripts/build-images';

describe('Parte D — images:build normalización y doble extensión', () => {
  it('normaliza dobles extensiones y minúsculas del color aceptando jpg, jpeg, png y webp', () => {
    expect(normalizeImageFilename('MUJ01-negro.jpg.jpeg')).toEqual({
      key: 'MUJ01-negro',
      hadDoubleExtension: true,
      originalFilename: 'MUJ01-negro.jpg.jpeg',
    });

    expect(normalizeImageFilename('MUJ01-NEGRO.jpg.jpg')).toEqual({
      key: 'MUJ01-negro',
      hadDoubleExtension: true,
      originalFilename: 'MUJ01-NEGRO.jpg.jpg',
    });

    expect(normalizeImageFilename('HOM02-Azul-Marino.PNG.webp')).toEqual({
      key: 'HOM02-azul-marino',
      hadDoubleExtension: true,
      originalFilename: 'HOM02-Azul-Marino.PNG.webp',
    });

    expect(normalizeImageFilename('MUJ01-Negro-2.jpeg')).toEqual({
      key: 'MUJ01-negro-2',
      hadDoubleExtension: false,
      originalFilename: 'MUJ01-Negro-2.jpeg',
    });

    expect(normalizeImageFilename('MUJ01.png')).toEqual({
      key: 'MUJ01',
      hadDoubleExtension: false,
      originalFilename: 'MUJ01.png',
    });

    expect(normalizeImageFilename('notas.txt')).toBeNull();
    expect(normalizeImageFilename('MUJ01-negro.avif')).toBeNull();
  });

  it('emite aviso y genera archivos y claves sin extensión original en doble extensión', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'paola-img-test-'));
    const sourceDir = path.join(tmpDir, 'source');
    const outputDir = path.join(tmpDir, 'output');
    fs.mkdirSync(sourceDir, { recursive: true });
    fs.mkdirSync(outputDir, { recursive: true });

    try {
      const sampleBuffer = await sharp({
        create: {
          width: 12,
          height: 12,
          channels: 3,
          background: { r: 230, g: 0, b: 126 },
        },
      })
        .png()
        .toBuffer();

      fs.writeFileSync(path.join(sourceDir, 'MUJ01-Negro.jpg.jpeg'), sampleBuffer);
      fs.writeFileSync(path.join(sourceDir, 'MUJ01-negro-2.png.webp'), sampleBuffer);
      fs.writeFileSync(path.join(sourceDir, 'HOM01-Gris.jpg.jpg'), sampleBuffer);

      const warnSpy = vi.fn();
      const result = await processProductImages({
        sourceDir,
        outputDir,
        logger: { warn: warnSpy },
      });

      expect(warnSpy).toHaveBeenCalledTimes(3);
      expect(warnSpy).toHaveBeenCalledWith(
        `[images:build] ${formatDoubleExtensionWarning('MUJ01-Negro.jpg.jpeg', 'MUJ01-negro')}`
      );
      expect(warnSpy).toHaveBeenCalledWith(
        `[images:build] ${formatDoubleExtensionWarning('HOM01-Gris.jpg.jpg', 'HOM01-gris')}`
      );

      expect(Object.keys(result.productsManifest).sort()).toEqual([
        'HOM01-gris',
        'MUJ01-negro',
      ]);

      expect(result.productsManifest['MUJ01-negro']).toEqual({
        main: '/images/products/MUJ01-negro.webp',
        thumb: '/images/products/MUJ01-negro-thumb.webp',
        gallery: [
          {
            main: '/images/products/MUJ01-negro.webp',
            thumb: '/images/products/MUJ01-negro-thumb.webp',
          },
          {
            main: '/images/products/MUJ01-negro-2.webp',
            thumb: '/images/products/MUJ01-negro-2-thumb.webp',
          },
        ],
      });

      const generated = fs.readdirSync(outputDir).sort();
      expect(generated).toEqual([
        'HOM01-gris-thumb.webp',
        'HOM01-gris.webp',
        'MUJ01-negro-2-thumb.webp',
        'MUJ01-negro-2.webp',
        'MUJ01-negro-thumb.webp',
        'MUJ01-negro.webp',
      ]);

      for (const file of generated) {
        expect(file).not.toMatch(/\.(jpg|jpeg|png)/i);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
