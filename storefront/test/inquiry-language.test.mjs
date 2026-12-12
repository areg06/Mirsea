import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import { readInquiry } from '../input.mjs';
import { openStore } from '../store.mjs';

async function readCommission(language) {
  const form = new FormData();
  form.set('description', 'Wedding band');
  form.set('replyChannel', 'email');
  form.set('contact', 'buyer@example.test');
  if (language !== undefined) form.set('language', language);
  const body = new Response(form);
  const request = Readable.fromWeb(body.body);
  request.headers = {'content-type': body.headers.get('content-type')};
  return readInquiry(request);
}

test('the workshop sees the inquiry language when supplied, with legacy briefs still readable', async t => {
  const path = await mkdtemp(join(tmpdir(), 'mirsea-languages-'));
  const store = openStore(path);
  t.after(async () => { store.close(); await rm(path, {recursive: true, force: true}); });
  for (const language of ['en', 'hy', 'ka', undefined]) {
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
