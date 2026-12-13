const ringStudies = new Set(['soft-edge', 'parallel-bands']);
const options = {
  style: ['band', 'signet', 'solitaire'],
  finish: ['polished', 'satin'],
  stone: ['clear', 'green', 'blue']
};

export function validBandOptions({style, finish, stone}) {
  return (style === undefined || options.style.includes(style)) &&
    (finish === undefined || options.finish.includes(finish)) &&
    (stone === undefined || (style === 'solitaire' && options.stone.includes(stone)));
}

export function isBandShape(profile, width) {
  return (profile === 'rounded' || profile === 'flat') && typeof width === 'string' && /^[2-8]$/.test(width);
}

export function readBandDesign(params) {
  const profile = params.get('profile');
  const width = params.get('width');
  const metal = params.get('material');
  const fields = ['design', 'profile', 'width', 'material'];
  if (fields.some(key => params.getAll(key).length !== 1)) return null;
  if (!isBandShape(profile, width) || (metal !== 'gold' && metal !== 'silver')) return null;
  const extras = {};
  for (const key of Object.keys(options)) {
    const values = params.getAll(key);
    if (values.length > 1) return null;
    if (values.length) extras[key] = values[0];
  }
  const version = Object.keys(extras).length ? 'band-v2' : 'band-v1';
  if (params.get('design') !== version || !validBandOptions(extras)) return null;
  return { profile, width: Number(width), metal, ...extras };
}

export function ringStudy(params) {
  const piece = params.get('piece');
  return params.getAll('piece').length === 1 && ringStudies.has(piece) ? piece : '';
}

export function initialBandDesign(params, study) {
  const metal = params.get('material');
  const fromCatalog = study || params.has('design') || metal;
  return {
    style: fromCatalog ? 'band' : 'solitaire', finish: 'polished',
    stone: fromCatalog ? 'clear' : 'green', relief: null,
    metal: ['silver', 'gold'].includes(metal) ? metal : (study?.metal || 'gold'),
    profile: study?.id === 'parallel-bands' ? 'flat' : 'rounded',
    width: fromCatalog ? 5 : 3,
    ...readBandDesign(params)
  };
}

export function bandParameters(design, piece) {
  const {profile, width, metal} = design;
  const widthText = typeof width === 'number' ? String(width) : width;
  if (!isBandShape(profile, widthText) || !['gold', 'silver'].includes(metal) || !validBandOptions(design)) {
    throw new RangeError('Invalid band design');
  }
  const keys = Object.keys(options).filter(key => design[key] !== undefined);
  const params = new URLSearchParams({ design: keys.length ? 'band-v2' : 'band-v1', profile, width: widthText, material: metal });
  for (const key of keys) params.set(key, design[key]);
  if (ringStudies.has(piece)) params.set('piece', piece);
  return params;
}
