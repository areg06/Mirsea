import { escapeHtml } from './html.js';

export function renderStudyCard(study, link, photo) {
  return `<a class="piece-card" data-type="${escapeHtml(study.type)}" href="${escapeHtml(link)}">
    <div class="product-frame"><img src="${escapeHtml(photo)}" width="724" height="724" loading="lazy" alt="${escapeHtml(study.alt)}"></div>
    <div class="card-caption"><div><h3>${escapeHtml(study.name)}</h3><p>${escapeHtml(study.spec)}</p></div><span class="arrow-ne" aria-hidden="true"></span></div>
  </a>`;
}
