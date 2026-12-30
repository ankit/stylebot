import crypto from 'crypto';

import { buildManifest } from '../../../scripts/lib/build-manifest';

const CONTENT_SCRIPT_MATCHES = [['<all_urls>'], ['<all_urls>']];

const RELEASE_INSTALL_WARNING_FIELDS = {
    permissions: [
      'tabs',
      'storage',
      'contextMenus',
      'unlimitedStorage',
      'favicon',
      'scripting',
      'declarativeNetRequestWithHostAccess',
    ],
    host_permissions: ['<all_urls>'],
    content_script_matches: CONTENT_SCRIPT_MATCHES,
  },
};

const GUARD_MESSAGE = `A release manifest's required permissions, hosts or content script matches changed.
Adding one shows a new install warning, and Chrome disables Stylebot for every existing user until they re-approve it.
Declare it in optional_permissions / optional_host_permissions and request it at runtime instead.
Only update the expectation in this test deliberately, knowing what it does to existing users.`;

/**
 * Sorts each list, since reordering permissions or hosts never shows a warning.
 */
const normalize = (fields: Record<string, Array<unknown>>) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(fields).map(([name, list]) => [
        name,
        list.map(item => JSON.stringify(item)).sort(),
      ])
    )
  );

const releaseManifest = () =>
  buildManifest({
    browser: undefined,
    nodeEnv: 'production',
    preview: false,
  });

describe('release manifest', () => {
  it('keeps the fields that drive install warnings unchanged for Chrome', () => {
      const manifest = releaseManifest();
      const actual = {
        permissions: manifest.permissions,
        host_permissions: manifest.host_permissions,
        content_script_matches: manifest.content_scripts.map(
          script => script.matches
        ),
      };

      if (
        normalize(actual) !== normalize(RELEASE_INSTALL_WARNING_FIELDS.chrome)
      ) {
        throw new Error(
          `${GUARD_MESSAGE}\n\nExpected: ${JSON.stringify(
            RELEASE_INSTALL_WARNING_FIELDS[browser],
            null,
            2
          )}\nReceived: ${JSON.stringify(actual, null, 2)}`
        );
      }
  });

  it('has no key for Chrome, which the store rejects', () => {
    expect(releaseManifest()).not.toHaveProperty('key');
  });
});

describe('retired permissions', () => {
  it.each([
    ['release', 'production', false],
    ['preview', 'production', true],
    ['development', 'development', false],
  ])(
    'does not request side-panel permissions in the %s Chrome manifest',
    (_, nodeEnv, preview) => {
      const manifest = buildManifest({
        browser: undefined,
        nodeEnv,
        preview,
      });

      expect(manifest.permissions).not.toContain('sidePanel');
      expect(manifest.optional_permissions ?? []).not.toContain('sidePanel');
      expect(manifest).not.toHaveProperty('side_panel');
    }
  );

  it('does not request native messaging for Chrome', () => {
    const manifest = releaseManifest();

    expect(manifest.permissions).not.toContain('nativeMessaging');
    expect(manifest.optional_permissions ?? []).not.toContain(
      'nativeMessaging'
    );
  });
});

/**
 * Derives an extension id from its public key, as Chromium does.
 */
const extensionId = (key: string) =>
  [
    ...crypto
      .createHash('sha256')
      .update(Buffer.from(key, 'base64'))
      .digest('hex')
      .slice(0, 32),
  ]
    .map(c => String.fromCharCode(97 + parseInt(c, 16)))
    .join('');

describe('store key', () => {
  it.each([
    ['Chrome', undefined, 'oiaejidbmkiecgbjeifoejpgmdaleoha'],
    ['Edge', 'edge', 'mjolbpfednnbebfapicajpifliopnnai'],
  ])('gives the %s preview build its store id', (_, store, id) => {
    const manifest = buildManifest({
      nodeEnv: 'production',
      preview: true,
      store,
    });

    expect(extensionId(manifest.key as string)).toBe(id);
  });
});
