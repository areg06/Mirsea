import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bandParameters, readBandDesign, ringStudy } from '../public/band-design.js';
import { serviceDestination } from '../public/pages-service.js';

test('shareable band links round-trip every supported model, with only public design fields', () => {
  for (const profile of ['flat', 'rounded']) {
    for (const metal of ['silver', 'gold']) {
      for (let width = 2; width <= 8; width++) {
        const design = { profile, width, metal };
        const params = bandParameters({ ...design, photo: 'local-only.jpg', contact: 'private' }, 'parallel-bands');
        assert.deepEqual(readBandDesign(params), design);
        assert.equal(ringStudy(params), 'parallel-bands');
        assert.deepEqual([...params.keys()].sort(), ['design', 'material', 'piece', 'profile', 'width']);
      }
    }
  }
  const params = bandParameters({profile: 'flat', width: 8, metal: 'gold'}, 'fold-pendant');
  assert.equal(params.has('piece'), false);
});

test('extended design links preserve explicit style, finish and solitaire stone choices', () => {
  const base = {profile: 'flat', width: 5, metal: 'gold'};
  for (const style of [undefined, 'band', 'signet', 'solitaire']) {
    for (const finish of [undefined, 'polished', 'satin']) {
      for (const stone of (style === 'solitaire' ? [undefined, 'clear', 'green', 'blue'] : [undefined])) {
        const choices = Object.fromEntries(Object.entries({style, finish, stone}).filter(([, v]) => v !== undefined));
        const design = {...base, ...choices};
        const params = bandParameters({...design, relief: 'local', text: 'private', photo: 'local.jpg'}, 'soft-edge');
        assert.equal(params.get('design'), Object.keys(choices).length ? 'band-v2' : 'band-v1');
        assert.deepEqual(readBandDesign(params), design);
        assert.deepEqual([...params.keys()].sort(), ['design', 'profile', 'width', 'material', 'piece', ...Object.keys(choices)].sort());
        assert.equal(bandParameters(readBandDesign(params), ringStudy(params)).toString(), params.toString());
      }
    }
  }
});

test('linked commission service receives only reviewed choices from an extended design', () => {
  const design = {profile: 'rounded', width: 4, metal: 'silver', style: 'solitaire', finish: 'satin', stone: 'blue'};
  const allowed = bandParameters(design, 'parallel-bands');
  const link = new URL('/Mirsea/commission.html?' + allowed, 'https://example.test');
  for (const key of ['relief', 'inscription', 'photo', 'contact']) link.searchParams.set(key, 'private');
  link.hash = 'local-only';
  const forwarded = serviceDestination(link, '/Mirsea/', 'https://workshop.example', 'hy');
  allowed.set('lang', 'hy');
  assert.equal(forwarded.href, 'https://workshop.example/commission.html?' + allowed);
  assert.deepEqual(readBandDesign(forwarded.searchParams), design);

  for (const key of ['style', 'finish', 'stone']) {
    const duplicate = new URL(link);
    duplicate.searchParams.append(key, duplicate.searchParams.get(key));
    assert.equal(readBandDesign(duplicate.searchParams), null);
    const target = serviceDestination(duplicate, '/Mirsea/', 'https://workshop.example', 'en');
    assert.deepEqual(Object.fromEntries(target.searchParams), {piece: 'parallel-bands', material: 'silver'});
  }
});

test('only recognized options, versions and solitaire stone combinations form a design', () => {
  const base = {profile: 'rounded', width: 5, metal: 'silver'};
  for (const choices of [{style: 'cocktail'}, {finish: 'mirror'}, {stone: 'green'}, {style: 'signet', stone: 'clear'},
    {style: 'solitaire', stone: 'diamond'}, {style: ''}, {style: 'solitaire', finish: ''}]) {
    assert.throws(() => bandParameters({...base, ...choices}), RangeError);
    const params = bandParameters(base);
    params.set('design', 'band-v2');
    for (const [key, value] of Object.entries(choices)) params.set(key, value);
    assert.equal(readBandDesign(params), null);
  }
  const noncanonical = bandParameters({...base, finish: 'satin'});
  noncanonical.set('design', 'band-v1');
  assert.equal(readBandDesign(noncanonical), null);
  const ambiguous = new URLSearchParams('piece=soft-edge&piece=parallel-bands');
  assert.equal(ringStudy(ambiguous), '');
});

test('malformed or ambiguous handoff links never populate an inquiry', () => {
  const good = bandParameters({profile: 'rounded', width: 3, metal: 'silver'});
  for (const [key, value] of [['width', '03'], ['width', '4.0'], ['width', '9'], ['width', '1'],
    ['profile', 'angular'], ['design', 'band-v2'], ['material', 'platinum']]) {
    const params = new URLSearchParams(good);
    params.set(key, value);
    assert.equal(readBandDesign(params), null);
  }
  for (const key of good.keys()) {
    const params = new URLSearchParams(good);
    params.append(key, good.get(key));
    assert.equal(readBandDesign(params), null);
    params.delete(key);
    assert.equal(readBandDesign(params), null);
  }
});
