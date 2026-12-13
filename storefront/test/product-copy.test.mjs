import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { supportedLanguages } from '../public/locales.js';
import { productPresentation, productType } from '../public/product-copy.js';

test('metal, ceramic, source precision, stone settings and diamond grades survive localization', () => {
  const row = {kind:'earrings', language:'en', category:'Earrings', title:'Flame cuff', sku:'CODE-01', material:'14k rose gold, white gold',
    specifications:{Ceramic:'Sky blue, white', Diamonds:'Total approximate weight 0.10ct (G-H/VS-SI), center stones oval-cut diamonds 2x0.30ct (E/VVS1)',
      Gemstones:'London blue topaz - approximate weight 0.24ct, Chrysolite - total approximate weight 0.70ct'}};
  for (const language of supportedLanguages) {
    const view = productPresentation(row,language);
    const specs = view.specs.map(([,v]) => v).join(' ');
    for (const same of ['G-H/VS-SI','E/VVS1','14','CODE-01','2×']) assert.ok(specs.includes(same),same);
    for (const weight of ['0[,.]10','0[,.]30','0[,.]24','0[,.]70']) assert.match(specs,new RegExp(weight));
    assert.equal(view.category,productType('earrings',language));
    assert.match(view.title,/Flame/);
    if (language !== 'en') assert.doesNotMatch(specs,/approximate|weight|stones|blue|white|diamond|chrysolite/i);
  }
});

test('named models, alloy fineness, precision and factual stone attributes appear in all four languages', () => {
  const row = {kind:'ring',language:'ru',category:'Кольца',title:'Кольцо Joy Coeur с бриллиантом 0,15 карата и бриллиантовым паве',
    material:'Белое и розовое золото 750°',stones:['Бриллиант'],stoneDetails:[{name:'Бриллиант', origin:'Лабораторный',shape:'Круглая огранка',carat:0.15,count:2}],
    sizes:[16,17.5],weightGrams:4.7,weightsBySizeGrams:{16:4.4},brand:'Example',dimensions:{widthMm:5}};
  for (const language of supportedLanguages) {
    const view = productPresentation(row,language);
    assert.match(view.title,/Joy Coeur/);
    assert.match(view.title,/0[,.]15/);
    assert.match(view.material,/750‰/);
    assert.equal(view.specs.filter(([label]) => label===view.stones).length,1);
    assert.match(JSON.stringify(view.specs),/17[.,]5/);
    assert.match(JSON.stringify(view.specs),/4[.,]4/);
    if (language !== 'ru') assert.doesNotMatch(JSON.stringify(view),/\p{Script=Cyrillic}/u);
  }
  assert.equal(productPresentation({kind:'bracelet',language:'ru',title:'Браслет LOVE, 177 diamonds, small'},'ru').title,
    'Браслет LOVE, 177 бриллиантов, малая модель');
});

test('the entire public catalog has localized structured details and preserves identifiers', async () => {
  const rows = JSON.parse(await readFile(new URL('../public/catalog-data/products.json',import.meta.url),'utf8'));
  assert.ok(rows.length>0);
  for (const language of supportedLanguages) for (const row of rows) {
    const view = productPresentation(row,language);
    assert.ok(view.title && view.category && view.material,row.id);
    assert.ok(view.specs.every(([label,value]) => label && value),row.id);
    const rendered=JSON.stringify(view);
    if (language !== 'ru') assert.doesNotMatch(rendered,/\p{Script=Cyrillic}/u,row.id);
    if (row.sku) assert.ok(view.specs.some(([,value]) => value===row.sku),row.id);
    if (row.stoneDetails?.length) assert.ok(view.stones,row.id);
    if (language !== 'en') for (const [,value] of view.specs) {
      if (value!==row.sku && value!==row.brand) assert.doesNotMatch(value,/\b(?:weight|cut|gemstones|blue|approximate|diamonds|gold|pearl)\b/i,row.id);
    }
  }
});
