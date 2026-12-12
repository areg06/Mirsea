import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bandParameters, readBandDesign, ringStudy } from '../public/band-design.js';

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
