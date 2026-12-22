// The document viewer (KAN-318) draws PDFs with pdf.js. Its worker, image decoders and fonts are
// loaded by URL, so they are copied from node_modules to public/pdfjs before dev and build.
import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const source = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
const target = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'pdfjs');

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(
  join(source, 'legacy/build/pdf.worker.min.mjs'),
  join(target, 'pdf.worker.min.mjs')
);
for (const folder of ['wasm', 'cmaps', 'standard_fonts']) {
  await cp(join(source, folder), join(target, folder), { recursive: true });
}
