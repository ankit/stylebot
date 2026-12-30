import { createHash, createPublicKey } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const repository = 'carlandomagic/Stylebot-Lite';
const updateUrl =
  'https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml';
const distDir = resolve('dist');
const crxPath = resolve('dist.crx');
const outputDir = resolve('release');
const keyPem = process.env.STYLEBOT_CRX_PRIVATE_KEY;

if (!keyPem) {
  throw new Error(
    'STYLEBOT_CRX_PRIVATE_KEY is missing. Add the persistent PEM private key as a GitHub Actions secret.'
  );
}

const manifest = JSON.parse(
  readFileSync(resolve(distDir, 'manifest.json'), 'utf8')
);
if (manifest.update_url !== updateUrl) {
  throw new Error(
    'Built manifest does not contain the expected stable update_url.'
  );
}
if (!manifest.version) {
  throw new Error('Built manifest is missing its extension version.');
}

const publicKeyDer = createPublicKey(keyPem).export({
  type: 'spki',
  format: 'der',
});
const hash = createHash('sha256')
  .update(publicKeyDer)
  .digest('hex')
  .slice(0, 32);
const extensionId = [...hash]
  .map(character => 'abcdefghijklmnop'[Number.parseInt(character, 16)])
  .join('');

const releaseTag = process.env.STYLEBOT_RELEASE_TAG;
const tag = releaseTag || `v${manifest.version}`;
if (releaseTag && releaseTag !== `v${manifest.version}`) {
  throw new Error(
    `Release tag ${releaseTag} does not match manifest version ${manifest.version}`
  );
}
const crxUrl = `https://github.com/${repository}/releases/download/${tag}/stylebot-lite.crx`;
const keyPath = resolve(tmpdir(), `stylebot-lite-${process.pid}.pem`);

mkdirSync(outputDir, { recursive: true });
rmSync(crxPath, { force: true });
writeFileSync(keyPath, keyPem, { mode: 0o600 });

try {
  const executable = chromium.executablePath();
  if (!existsSync(executable)) {
    throw new Error(
      'Playwright Chromium is not installed. Run: npx playwright install chromium'
    );
  }

  const packed = spawnSync(
    'xvfb-run',
    [
      '--auto-servernum',
      executable,
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-message-box',
      `--pack-extension=${distDir}`,
      `--pack-extension-key=${keyPath}`,
    ],
    { stdio: 'inherit' }
  );

  if (packed.error) {
    throw packed.error;
  }
  if (packed.status !== 0) {
    throw new Error(`Chromium packager exited with status ${packed.status}`);
  }
  if (!existsSync(crxPath)) {
    throw new Error('Chromium did not produce dist.crx');
  }

  const crxBytes = readFileSync(crxPath);
  if (crxBytes.toString('ascii', 0, 4) !== 'Cr24') {
    throw new Error('Chromium output is not a valid CRX file.');
  }
  if (crxBytes.readUInt32LE(4) !== 3) {
    throw new Error('Chromium did not produce a CRX3 package.');
  }

  const crxOutput = resolve(outputDir, 'stylebot-lite.crx');
  writeFileSync(crxOutput, crxBytes);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<gupdate xmlns="http://www.google.com/update2/response" protocol="2.0">
  <app appid="${extensionId}">
    <updatecheck codebase="${crxUrl}" version="${manifest.version}" />
  </app>
</gupdate>
`;
  writeFileSync(resolve(outputDir, 'update.xml'), xml);
  writeFileSync(
    resolve(outputDir, 'mdm-string.txt'),
    `${extensionId};${updateUrl}\n`
  );
  writeFileSync(resolve(outputDir, 'extension-id.txt'), `${extensionId}\n`);

  console.log(`Packed Stylebot Lite ${manifest.version}`);
  console.log(`Extension ID: ${extensionId}`);
  console.log(`Update manifest: ${updateUrl}`);
} finally {
  rmSync(keyPath, { force: true });
  rmSync(crxPath, { force: true });
}
