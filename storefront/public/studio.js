const url = new URL(window.location.href);
export const hy = url.searchParams.get('lang') === 'hy';
export const language = hy ? 'hy' : 'en';
export function localLink(path) {
  const target = new URL(path, window.location.href);
  if (hy) target.searchParams.set('lang', 'hy');
  return target.pathname + target.search + target.hash;
}
document.documentElement.lang = language;
const collection = hy ? 'Հավաքածու' : 'Collection';
const workshop = hy ? 'Արհեստանոց' : 'Workshop';
const track = hy ? 'Հետևել հայտին' : 'Track a request';
const commission = hy ? 'Պատվիրել զարդ' : 'Commission a piece';
const alternate = new URL(url);
if (hy) alternate.searchParams.delete('lang');
else alternate.searchParams.set('lang', 'hy');
function navLink(href, text) {
  return '<a href="' + localLink(href) + '">' + text + '</a>';
}
const header = document.querySelector('#studio-header');
if (header) {
  header.innerHTML = `
    <a class="skip-link" href="#main-content-target">${hy ? 'Անցնել բովանդակությանը' : 'Skip to content'}</a>
    <div class="masthead">
      <button class="menu-button" type="button" aria-expanded="false" aria-controls="mobile-links"><span class="menu-strokes" aria-hidden="true"></span>${hy?'Ցանկ':'Menu'}</button>
      <nav class="mast-left" aria-label="${hy?'Հիմնական':'Main'}">${navLink('/#collection',collection)}${navLink('/#workshop',workshop)}</nav>
      <a class="mast-wordmark" href="${localLink('/')}" aria-label="${hy?'Mirséa · գլխավոր էջ':'Mirséa home'}"><img src="/assets/wordmark.svg" alt="Mirséa" width="317" height="84"></a>
      <div class="mast-right">${navLink('/track.html',track)}<a class="switch-lang" hreflang="${hy?'en':'hy'}" lang="${hy?'en':'hy'}" href="/" aria-label="${hy?'Read in English':'Կարդալ հայերեն'}">${hy?'EN':'ՀԱՅ'}</a></div>
    </div>
    <nav class="mobile-links" id="mobile-links" aria-label="${hy?'Բջջային ցանկ':'Mobile navigation'}" hidden>${navLink('/#collection',collection)}${navLink('/#workshop',workshop)}${navLink('/commission.html',commission)}${navLink('/track.html',track)}</nav>`;
  // A receipt can put private information in the fragment; never interpolate it into HTML.
  header.querySelector('.switch-lang').href = alternate.pathname + alternate.search + alternate.hash;
  const main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id='main-content-target';
    header.querySelector('.skip-link').href = '#' + main.id;
  }
  const button = header.querySelector('.menu-button');
  const menu = header.querySelector('#mobile-links');
  function showMenu(open) {
    button.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  }
  button.addEventListener('click', () => showMenu(menu.hidden));
  menu.addEventListener('click', () => showMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) { showMenu(false); button.focus(); }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', () => showMenu(false));
}
const footer = document.querySelector('#studio-footer');
if (footer) {
  footer.innerHTML = `<div class="studio-foot"><a class="footer-mark" href="${localLink('/')}"><img src="/assets/wordmark.svg" width="317" height="84" alt="Mirséa"></a>
    <p>${hy?'Ախալցխա, Վրաստան':'Akhaltsikhe, Georgia'}</p>
    <nav aria-label="${hy?'Էջատակի հղումներ':'Footer'}">${navLink('/commission.html',commission)}${navLink('/track.html',track)}</nav></div>`;
}
if (hy) {
  document.querySelectorAll('[data-hy]').forEach(el => { el.textContent=el.dataset.hy; });
  document.querySelectorAll('[data-alt-hy]').forEach(el => { el.alt=el.dataset.altHy; });
  document.querySelectorAll('[data-aria-hy]').forEach(el => { el.setAttribute('aria-label',el.dataset.ariaHy); });
  document.querySelectorAll('main a[href^="/"]').forEach(a => { a.href=localLink(a.getAttribute('href')); });
  if (url.pathname==='/') document.title='Mirséa · Պատվերով զարդեր Ախալցխայում';
}
