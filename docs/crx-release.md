# Signed CRX releases and Edge Android MDM

## One-time signing-key setup

The CRX signing key determines the extension ID. It must remain the same for every release; changing it creates a different extension that cannot update an existing installation.

1. Generate or receive the release PEM key and keep an offline backup.
2. In the repository, open **Settings → Secrets and variables → Actions**.
3. Create a repository secret named `STYLEBOT_CRX_PRIVATE_KEY`.
4. Paste the complete PEM file, including the BEGIN/END lines, as the secret value.

Never commit the PEM file or put it in a release asset.

## Publishing

Pushing a `v*` tag starts the `package-crx` workflow. It builds the extension, uses Chromium's packager and the saved PEM key, then creates or updates a **draft GitHub release** with these assets. Review and publish that draft when it is ready:

- `stylebot-lite.crx` — signed extension package.
- `update.xml` — Chromium update manifest.
- `mdm-string.txt` — Edge Android force-install value.
- `extension-id.txt` — extension ID derived from the signing public key.

The stable update manifest URL is:

`https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml`

The update manifest points to the CRX asset for the specific release tag. GitHub release assets must be publicly accessible to managed devices.

## Edge Android MDM value

For Microsoft Edge Android versions that support the extension policy, configure the `ExtensionInstallForcelist` policy with the exact line from `mdm-string.txt`:

```text
EXTENSION_ID;https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml
```

Use the generated value verbatim. Do not use the development extension ID or substitute the CRX download URL for the update-manifest URL.

The Edge Android policy is documented for Edge 149 and later. Older Edge Android versions do not support this managed extension installation flow.

## Updating

Increase both `package.json` and `src/assets/manifest/manifest.json` to the same higher version, add the corresponding changelog entry, and publish the release. Keep using the original PEM key. The update manifest's version must increase for Edge to accept an update.
