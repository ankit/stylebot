# Signed CRX releases and Edge Android MDM

## One-time signing-key setup

The CRX signing key determines the extension ID. It must remain the same for every release; changing it creates a different extension that cannot update an existing installation.

1. Generate or receive the release PEM key and keep an offline backup.
2. In the repository, open **Settings → Secrets and variables → Actions**.
3. Create a repository secret named `STYLEBOT_CRX_PRIVATE_KEY`.
4. Paste the complete PEM file, including the BEGIN/END lines, as the secret value.

Never commit the PEM file or put it in a release asset.

## Preparing a release

Release preparation is intentionally separate from publication. After the version bump and changelog entry have been merged into `main`:

1. Open **Actions → package-crx → Run workflow**.
2. Select the `main` branch.
3. Enter the matching version tag, for example `v1.0.4`.
4. Run the workflow and wait for it to finish.
5. Inspect the generated draft release and verify the signed CRX and update manifest before publishing it manually.

The workflow builds the extension, uses Chromium's packager and the saved PEM key, then creates or updates a **draft** GitHub release with these assets:

- `stylebot-lite.crx` — signed extension package.
- `update.xml` — Chromium update manifest.

The packaging script also generates `mdm-string.txt` and `extension-id.txt` in
its local output directory for reference; these are not uploaded to the release.

Pushing a `v*` tag also runs the packaging workflow and creates or updates a draft release. Neither route publishes the release automatically.

The stable update manifest URL is:

`https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml`

The update manifest points to the CRX asset for the specific release tag. GitHub release assets must be publicly accessible to managed devices. Publish the draft only after verifying the CRX and all generated metadata.

## Edge Android MDM value

Configure the Android `ExtensionInstallForcelist` policy. Microsoft documents this policy for Edge Android 149 and later. Its Android value is a JSON array of strings; use the exact item generated in `mdm-string.txt`:

```json
[
  "EXTENSION_ID;https://github.com/carlandomagic/Stylebot-Lite/releases/latest/download/update.xml"
]
```

Use the generated value verbatim. Do not use the development extension ID or substitute the CRX download URL for the update-manifest URL. Microsoft specifies that the policy's update URL is used for initial installation; subsequent updates use the extension manifest's `update_url`, which this build sets to the stable GitHub `latest/download/update.xml` URL.

## Updating

Increase both `package.json` and `src/assets/manifest/manifest.json` to the same higher version, add the corresponding changelog entry, and merge those changes into `main`. Then prepare the draft release using the steps above. Keep using the original PEM key. The update manifest's version must increase for Edge to accept an update.
