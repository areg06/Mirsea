import { toolRoute } from './pages-paths.js';
import { bandParameters, readBandDesign } from './band-design.js';
import { normalizeLanguage } from './locales.js';
import { getStudies } from './studies.js';

const studyIds = new Set(getStudies().map(study => study.id));

function normalizedOrigin(url) {
  // A final DNS root dot addresses the same host.
  url.hostname = url.hostname.replace(/\.$/, '');
  return url.origin;
}

export function validateServiceOrigin(value, pagesOrigin) {
  if (value == null || value === '') return '';
  // Check the original spelling before URL parses away empty credentials,
  // dot segments, or empty query and fragment delimiters.
  if (typeof value !== 'string' || !/^https:\/\/[^/?#@\\\s]+\/?$/i.test(value) ||
      /[\x00-\x1f\x7f]|:\/?$/.test(value)) {
    throw new TypeError('The service must be a bare HTTPS origin.');
  }
  const url = new URL(value);
  const origin = normalizedOrigin(url);
  // URL validates bracketed IPv6 literals. Restrict DNS names to real labels,
  // including URL's ASCII encoding for internationalized domains.
  if (!url.hostname.startsWith('[') && (url.hostname.length > 253 ||
      !url.hostname.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)))) {
    throw new TypeError('The service hostname is invalid.');
  }
  if (origin === normalizedOrigin(new URL(pagesOrigin))) {
    throw new TypeError('The service must use a different origin from the Pages catalog.');
  }
  return origin;
}

function commissionParameters(params) {
  const piece = params.getAll('piece').length === 1 ? params.get('piece') : '';
  const design = readBandDesign(params);
  if (design) return bandParameters(design, piece);
  const clean = new URLSearchParams();
  if (studyIds.has(piece)) clean.set('piece', piece);
  const material = params.get('material');
  if (params.getAll('material').length === 1 && (material === 'gold' || material === 'silver')) {
    clean.set('material', material);
  }
  return clean;
}

// The caller supplies a URL on its own Pages origin and the project pathname.
export function serviceDestination(target, pagesBase, serviceOrigin, language) {
  if (!serviceOrigin || !target.pathname.startsWith(pagesBase)) return null;
  const relative = target.pathname.slice(pagesBase.length);
  const tool = toolRoute(relative);
  if (!['commission', 'track', 'admin'].includes(tool)) return null;
  const admin = tool === 'admin';
  const destination = new URL(admin ? '/admin/' : '/' + tool + '.html', serviceOrigin);
  if (tool === 'commission') {
    destination.search = commissionParameters(target.searchParams).toString();
  } else if (tool === 'track' && /^#code=[A-Za-z0-9_-]{43}$/.test(target.hash)) {
    destination.hash = target.hash;
  } else if (admin && /^#M-[A-F0-9]{16}$/.test(target.hash)) {
    destination.hash = target.hash;
  }
  const locale = normalizeLanguage(language ?? target.searchParams.get('lang') ?? relative.split('/')[1]?.replace('.html', ''));
  if (locale !== 'en') destination.searchParams.set('lang', locale);
  return destination;
}
