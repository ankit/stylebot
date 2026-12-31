// Regenerates src/features/google-fonts/fonts.json from Google Fonts' metadata endpoint.
// The most popular 400 family names are kept in order. Needs Node 18+.

import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const METADATA_URL = 'https://fonts.google.com/metadata/fonts';
const TOP_FONTS = 400;

const outputPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/features/google-fonts/fonts.json'
);

const response = await fetch(METADATA_URL);

if (!response.ok) {
  console.error(`${METADATA_URL} responded with ${response.status}`);
  process.exit(1);
}

const { familyMetadataList } = await response.json();

if (!Array.isArray(familyMetadataList) || familyMetadataList.length === 0) {
  console.error('familyMetadataList is missing or empty');
  process.exit(1);
}

const fonts = familyMetadataList
  .slice()
  .sort((a, b) => a.popularity - b.popularity)
  .slice(0, TOP_FONTS)
  .map(({ family }) => family);

const lines = fonts.map(family => `  ${JSON.stringify(family)}`);
writeFileSync(outputPath, `[\n${lines.join(',\n')}\n]\n`);
console.log(`Wrote ${fonts.length} fonts to ${path.relative('', outputPath)}`);
