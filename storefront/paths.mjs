import { realpathSync, mkdirSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
export const publicRoot = realpathSync(resolve(root, 'public'));
const selected = resolve(process.env.MIRSEA_DATA_DIR || resolve(root, '..', '.mirsea-data'));
mkdirSync(selected, { recursive: true, mode: 0o700 });
export const dataDirectory = realpathSync(selected);
if (dataDirectory === publicRoot || dataDirectory.startsWith(publicRoot + sep)) {
  throw new Error('Choose a private data directory outside storefront/public.');
}
