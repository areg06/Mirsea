import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import { readInquiry } from '../input.mjs';
import { openStore } from '../store.mjs';

async function readCommission(language, band = {}) {
  const form = new FormData();
  form.set('description', 'Wedding band');
  form.set('replyChannel', 'email');
  form.set('contact', 'buyer@example.test');
  if (language !== undefined) form.set('language', language);
  for (const [name, value] of Object.entries(band)) form.set(name, value);
  const body = new Response(form);
  const request = Readable.fromWeb(body.body);
  request.headers = {'content-type': body.headers.get('content-type')};
  return readInquiry(request);
}

test('the workshop sees the inquiry language when supplied, with legacy briefs still readable', async t => {
  const path = await mkdtemp(join(tmpdir(), 'mirsea-languages-'));
  const store = openStore(path);
  t.after(async () => { store.close(); await rm(path, {recursive: true, force: true}); });
  for (const language of ['en', 'hy', 'ka', 'ru', undefined]) {
    const { details, photo } = await readCommission(language);
    const { receipt } = store.receive('synthetic-' + language, details, photo);
    const saved = store.getInquiry(receipt.reference).details;
    assert.equal(saved.language, language);
    assert.equal(Object.hasOwn(saved, 'language'), language !== undefined);
    assert.equal(Object.hasOwn(store.track(receipt.trackingCode), 'language'), false);
  }
});

test('an unsupported inquiry language is rejected', async () => {
  await assert.rejects(readCommission('fr'), {status: 400});
});

test('a custom band carries its profile and integer width together', async () => {
  const {details} = await readCommission('ru', {bandProfile: 'flat', bandWidth: '4'});
  assert.equal(details.bandWidth, '4');
  assert.equal(details.bandProfile, 'flat');
  for (const band of [
    {bandProfile: 'rounded'}, {bandWidth: '4'}, {bandProfile: 'wrong', bandWidth: '3'},
    {bandProfile: 'rounded', bandWidth: '9'}, {bandProfile: 'flat', bandWidth: '2.5'}
  ]) {
    await assert.rejects(readCommission('ru', band), {status: 400});
  }
});

test('the workshop receives ring style, finish and stone with a private inquiry', async t => {
  const path = await mkdtemp(join(tmpdir(), 'mirsea-ring-inquiry-'));
  const store = openStore(path);
  t.after(async () => { store.close(); await rm(path, {recursive: true, force: true}); });
  const band = {bandProfile: 'flat', bandWidth: '4', bandStyle: 'solitaire', bandFinish: 'satin', bandStone: 'blue'};
  const {details, photo} = await readCommission('hy', band);
  const {receipt} = store.receive('example-solitaire', details, photo);
  const saved = store.getInquiry(receipt.reference);
  const progress = store.track(receipt.trackingCode);
  for (const [name, value] of Object.entries(band)) {
    assert.equal(saved.details[name], value);
    assert.ok(!Object.hasOwn(progress, name));
  }
  assert.ok(!Object.hasOwn(progress, 'details'));
  for (const choices of [
    {bandStyle: 'signet'}, {bandFinish: 'satin'},
    {...band, bandStyle: 'signet'}, {...band, bandStyle: 'unknown'}, {...band, bandStone: 'ruby'},
    {...band, bandFinish: 'brushed'}, {...band, bandStone: ''}, {...band, relief: 'from-file'}
  ]) {
    await assert.rejects(readCommission('hy', choices), {status: 400});
  }
});
