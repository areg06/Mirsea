const ringStudies = new Set(['soft-edge', 'parallel-bands']);

export function isBandShape(profile, width) {
  return (profile === 'rounded' || profile === 'flat') && typeof width === 'string' && /^[2-8]$/.test(width);
}

export function readBandDesign(params) {
  const profile = params.get('profile');
  const width = params.get('width');
  const metal = params.get('material');
  const fields = ['design', 'profile', 'width', 'material'];
  if (fields.some(key => params.getAll(key).length !== 1) || params.get('design') !== 'band-v1') return null;
  if (!isBandShape(profile, width) || (metal !== 'gold' && metal !== 'silver')) return null;
  return { profile, width: Number(width), metal };
}

export function ringStudy(params) {
  const piece = params.get('piece');
  return ringStudies.has(piece) ? piece : '';
}

export function bandParameters({ profile, width, metal }, piece) {
  if (!isBandShape(profile, String(width)) || !['gold', 'silver'].includes(metal)) throw new RangeError('Invalid band design');
  const params = new URLSearchParams({ design: 'band-v1', profile, width: String(width), material: metal });
  if (ringStudies.has(piece)) params.set('piece', piece);
  return params;
}
