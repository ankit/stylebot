const fs = require('fs');
const path = require('path');

const MANIFEST_DIR = path.resolve(__dirname, '../../src/assets/manifest');

// Each store's public key, by STYLEBOT_STORE (unset for the Chrome Web Store).
const STORE_KEY_FILES = {
  chrome: 'manifest-dev.json',
  edge: 'manifest-edge-dev.json',
};

const readManifest = name =>
  JSON.parse(fs.readFileSync(path.join(MANIFEST_DIR, name)));

/**
 * Loads one of the manifest modules. Watch builds rebuild the manifest after
 * an edit, so they're loaded fresh each time.
 */
const loadManifestModule = name => {
  for (const file of Object.keys(require.cache)) {
    if (file.startsWith(MANIFEST_DIR)) {
      delete require.cache[file];
    }
  }

  return require(path.join(MANIFEST_DIR, `${name}.js`));
};

/**
 * Whether the Chromium build includes the optional native CLI permission.
 */
const supportsCLI = () => {
  const manifest = loadManifestModule('chrome');
  const optionalPermissions = manifest.optional_permissions ?? [];

  return optionalPermissions.includes('nativeMessaging');
};

/**
 * Builds the Chromium manifest. Development and preview builds also get the
 * selected store's public key; store uploads reject packages containing it.
 */
const buildManifest = ({ nodeEnv, preview, store }) => {
  const isDevelopment = nodeEnv === 'development';
  let manifest = loadManifestModule('chrome');

  if (isDevelopment || preview) {
    const storeKey = readManifest(STORE_KEY_FILES[store ?? 'chrome']);
    manifest = { ...manifest, ...storeKey };
  }

  if (isDevelopment) {
    const extendForDevelopment = loadManifestModule('development');
    manifest = extendForDevelopment(manifest);
  }

  return manifest;
};

module.exports = { buildManifest, supportsCLI };
