export const COLOR_HEX_MAP = {
  negro: '#141014',
  blanco: '#FFFFFF',
  nude: '#E6C7B2',
  beige: '#DECBB7',
  suela: '#B57845',
  marron: '#6E4730',
  chocolate: '#4E3122',
  camel: '#C68B59',
  vison: '#A89588',
  arena: '#D8C7AF',
  tiza: '#F5F1EB',
  hueso: '#EFE9DF',
  'off-white': '#FAF8F5',
  gris: '#8C8990',
  plata: '#C4C7CE',
  plateado: '#C4C7CE',
  dorado: '#D4AF37',
  oro: '#D4AF37',
  cobre: '#B86B43',
  fucsia: '#E6007E',
  rosa: '#F48FB1',
  'rosa-chicle': '#FF4DA6',
  'rosa-pastel': '#FAD2E1',
  coral: '#FF6F61',
  rojo: '#C62828',
  bordo: '#6D1B2D',
  cereza: '#A81C3E',
  vino: '#631A2D',
  azul: '#2563EB',
  'azul-marino': '#1E3A5F',
  marino: '#1E3A5F',
  celeste: '#7DD3FC',
  verde: '#2E7D32',
  'verde-militar': '#556B2F',
  oliva: '#6B7B3A',
  menta: '#86EFAC',
  violeta: '#7E22CE',
  lila: '#C4B5FD',
  amarillo: '#EAB308',
  mostaza: '#D97706',
  naranja: '#EA580C',
  'charol-negro': '#111111',
  'animal-print': 'linear-gradient(135deg, #C68B59 0%, #4E3122 50%, #E6C7B2 100%)',
  combinado: 'linear-gradient(135deg, #141014 0%, #E6007E 50%, #FFFFFF 100%)',
  multicolor: 'linear-gradient(135deg, #E6007E 0%, #EAB308 50%, #2563EB 100%)',
};

const LIGHT_COLOR_SLUGS = new Set([
  'blanco',
  'tiza',
  'hueso',
  'off-white',
  'beige',
  'arena',
  'nude',
  'rosa-pastel',
  'celeste',
  'plata',
  'plateado',
  'lila',
  'menta',
]);

export function normalizeColorSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getColorSwatchBackground(colorName) {
  const slug = normalizeColorSlug(colorName);
  if (!slug) return '#E5D3DD';
  if (COLOR_HEX_MAP[slug]) return COLOR_HEX_MAP[slug];

  // Buscar coincidencia parcial (ej. "Negro charol" -> "negro")
  const firstToken = slug.split('-')[0];
  if (COLOR_HEX_MAP[firstToken]) return COLOR_HEX_MAP[firstToken];
  return '#D1B3C4';
}

export function isLightSwatch(colorName) {
  const slug = normalizeColorSlug(colorName);
  return LIGHT_COLOR_SLUGS.has(slug);
}

export function sortSizes(sizes) {
  return [...sizes].sort((a, b) => {
    const numA = Number(a);
    const numB = Number(b);
    const aIsNum = Number.isFinite(numA) && String(a).trim() !== '';
    const bIsNum = Number.isFinite(numB) && String(b).trim() !== '';
    if (aIsNum && bIsNum) return numA - numB;
    if (aIsNum) return -1;
    if (bIsNum) return 1;
    return String(a).localeCompare(String(b), 'es');
  });
}
