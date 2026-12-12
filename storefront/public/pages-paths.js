// GitHub Pages serves a file per language and study so shared links have the right preview.
export function pagesFile(study, language) {
  if (study) return 'studies/' + study + '/' + language + '.html';
  return language === 'en' ? '' : language + '.html';
}

export function applyPagesRoute(target, base, language) {
  if (!target.pathname.startsWith(base)) return;
  const relative = target.pathname.slice(base.length);
  const studyPath = /^studies\/([a-z0-9-]+)\/(en|hy|ka)\.html$/.exec(relative);
  const study = studyPath?.[1] || (relative === 'piece.html' && target.searchParams.get('id'));
  const home = ['', 'index.html', 'hy.html', 'ka.html'].includes(relative);
  if (!home && !studyPath && !(study && /^[a-z0-9-]+$/.test(study))) return;
  target.pathname = base + pagesFile(study, language);
  target.searchParams.delete('id');
  target.searchParams.delete('lang');
}
