# Signed CRX releases and Edge Android MDM

## One-time signing-key setup

The CRX signing key determines the extension ID. It must remain the same for every release; changing it creates a different extension that cannot update an existing installation.

1. Generate or receive the release PEM key and keep an offline backup.
2. In the repository, open **Settings → Secrets and variables → Actions**.
3. Create a repository secret named `STYLEBOT_CRX_PRIVATE_KEY`.
4. Paste the complete PEM file, including the BEGIN/END lines, as the secret value.

Never commit the PEM file or put it in a release asset.

## Publishing

Pushing a `v*` tag starts the `package-crx` workflow, including when the tag points to this release branch before it is merged. Once the workflow is present on the default branch, it can also be run manually from the `release/v1.0.0` branch with tag `v1.0.0`. It builds the extension, uses Chromium's packager and the saved PEM key, then creates a GitHub release with these assets. Verify the release page and all four assets after the workflow completes:

- `stylebot-lite.crx` — signed extension package.
- `update.xml` — Chromium update manifest.
- `mdm-string.txt` — Edge Android force-install value.
- `extension-id.txt` — extension ID derived from the signing public key.

The stable update manifest URL is:

`https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml`

The update manifest points to the CRX asset for the specific release tag. GitHub release assets must be publicly accessible to managed devices.

## Edge Android MDM value

Configure the Android `ExtensionInstallForcelist` policy. Microsoft documents this policy for Edge Android 149 and later. Its Android value is a JSON array of strings; use the exact item generated in `mdm-string.txt`:

```json
[
  "EXTENSION_ID;https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml"
]
```

Use the generated value verbatim. Do not use the development extension ID or substitute the CRX download URL for the update-manifest URL. Microsoft specifies that the policy's update URL is used for initial installation; subsequent updates use the extension manifest's `update_url`, which this build sets to the stable GitHub `latest/download/update.xml` URL.

## Updating

Increase both `package.json` and `src/assets/manifest/manifest.json` to the same higher version, add the corresponding changelog entry, and publish the release. Keep using the original PEM key. The update manifest's version must increase for Edge to accept an update.
