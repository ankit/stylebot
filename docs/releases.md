# Releases

A release starts with a version-bump pull request and is packaged separately from the normal extension build.

## Prepare the release

1. Create a `release/vX.Y.Z` branch from `main`.
2. Update the version in `package.json` and `src/assets/manifest/manifest.json`.
3. Add the release notes to `CHANGELOG.md`.
4. Open a pull request and wait for the build, validation, unit tests and Chrome/Edge end-to-end checks.
5. Merge after review.

## Package the signed CRX

The `package-crx` workflow runs for `v*` tags or can be started manually. It requires the repository Actions secret `STYLEBOT_CRX_PRIVATE_KEY`. Use the same signing key for every release so the extension ID remains unchanged.

The workflow builds the Chromium extension and creates a draft GitHub release with the signed CRX and update manifest. It also generates the MDM string and extension ID locally, but does not upload those files. Verify the CRX and update manifest before publishing. See [Signed CRX releases and Edge Android MDM](crx-release.md) for the exact setup and policy value.

Do not change the signing key or update URL when preparing a normal version update.
