import sharp from 'sharp';
import { isBandShape, validBandOptions } from './public/band-design.js';
import { supportedLanguages } from './public/locales.js';
import { digest, RequestError } from './store.mjs';

const maxImage = 5 * 1024 * 1024;
const textLimits = { description: 2000, replyChannel: 16, contact: 254, name: 120,
  piece: 120, material: 80, size: 80, engraving: 250, targetDate: 10, budget: 100, language: 2,
  bandProfile: 7, bandWidth: 1, bandStyle: 9, bandFinish: 8, bandStone: 5 };

export async function readBody(req, limit) {
  if (Number(req.headers['content-length']) > limit) {
    req.resume();
    throw new RequestError(413, 'The request is too large.');
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    total += chunk.length;
    if (total > limit) {
      req.resume();
      throw new RequestError(413, 'The request is too large.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, total);
}

export function jsonObject(buffer) {
  try {
    const value = JSON.parse(buffer.toString('utf8'));
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
    return value;
  } catch {
    throw new RequestError(400, 'Expected a JSON object.');
  }
}

function validateFields(fields) {
  if (Object.keys(fields).some(key => !Object.hasOwn(textLimits, key))) throw new RequestError(400, 'Unrecognized inquiry field.');
  if (Object.hasOwn(fields, 'language') && !supportedLanguages.includes(fields.language)) {
    throw new RequestError(400, 'Choose a supported inquiry language.');
  }
  const bandFields = ['bandProfile', 'bandWidth', 'bandStyle', 'bandFinish', 'bandStone'];
  if (bandFields.some(key => Object.hasOwn(fields, key)) && !isBandShape(fields.bandProfile, fields.bandWidth)) {
    throw new RequestError(400, 'Choose a band profile and width together.');
  }
  if (!validBandOptions({style: fields.bandStyle, finish: fields.bandFinish, stone: fields.bandStone})) {
    throw new RequestError(400, 'Choose a supported ring style and finish. A stone color applies only to a solitaire.');
  }
  const details = {};
  for (const [key, limit] of Object.entries(textLimits)) {
    const value = fields[key] ?? '';
    if (typeof value !== 'string' || value.length > limit || /[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]/u.test(value)) {
      throw new RequestError(400, 'Invalid value for ' + key + '.');
    }
    if (value.trim()) details[key] = value.trim();
  }
  const {description, contact, replyChannel, targetDate} = details;
  if (!description || !contact || !replyChannel) throw new RequestError(400, 'Add a description, reply channel and contact.');
  const phone = /^\+?[\d\s()-]+$/.test(contact) && /^\d{6,15}$/.test(contact.replace(/\D/g, ''));
  const validContact = (replyChannel === 'email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) ||
    (replyChannel === 'whatsapp' && phone) ||
    (replyChannel === 'telegram' && (phone || /^@?[a-z][a-z0-9_]{4,31}$/i.test(contact)));
  if (!validContact) throw new RequestError(400, 'Check the contact for your selected reply channel.');
  if (targetDate && (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate) || !Number.isFinite(Date.parse(targetDate)) ||
      new Date(targetDate).toISOString().slice(0, 10) !== targetDate)) throw new RequestError(400, 'Use a valid calendar date.');
  return details;
}

async function readImage(file) {
  if (!file || (!file.name && !file.size)) return null;
  if (file.size > maxImage) throw new RequestError(413, 'Reference images must be at most 5 MiB.');
  if (!['image/png', 'image/jpeg'].includes(file.type)) throw new RequestError(415, 'Choose a JPEG or PNG reference.');
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    // Check the signature before invoking a decoder, then fully decode and re-encode to strip metadata.
    const png = file.type === 'image/png';
    if (png ? bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' : bytes.subarray(0, 3).toString('hex') !== 'ffd8ff') throw new Error();
    const image = sharp(bytes, { limitInputPixels: 32000000, failOn: 'warning' }).rotate()
      .resize(2400, 2400, { fit: 'inside', withoutEnlargement: true });
    const output = await (png ? image.png() : image.jpeg({ quality: 88 })).toBuffer();
    return { bytes: output, type: file.type, originalHash: digest(bytes) };
  } catch {
    throw new RequestError(422, 'Choose a readable JPEG or PNG image up to 32 megapixels.');
  }
}

export async function readInquiry(req) {
  const type = req.headers['content-type'] ?? '';
  let fields;
  let file;
  if (/^application\/json(?:;|$)/i.test(type)) {
    fields = jsonObject(await readBody(req, 24 * 1024));
  } else if (/^multipart\/form-data;/i.test(type)) {
    const body = await readBody(req, maxImage + 32 * 1024);
    let form;
    try {
      form = await new Response(body, { headers: { 'content-type': type } }).formData();
    } catch {
      throw new RequestError(400, 'The submission could not be read.');
    }
    fields = Object.create(null);
    for (const [key, value] of form) {
      if (key === 'reference') {
        if (file || typeof value === 'string') throw new RequestError(400, 'Choose one reference image.');
        file = value;
      } else {
        if (Object.hasOwn(fields, key) || typeof value !== 'string') throw new RequestError(400, 'Invalid inquiry field.');
        fields[key] = value;
      }
    }
  } else {
    throw new RequestError(415, 'Use JSON or a multipart form for inquiries.');
  }
  const details = validateFields(fields);
  return { details, photo: await readImage(file) };
}
