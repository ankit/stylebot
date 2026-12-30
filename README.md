# Stylebot Lite

Stylebot Lite is a lightweight, Android-only  fork of [Stylebot](https://github.com/ankit/stylebot), focused on editing CSS for individual websites.

## Features

- Pick and highlight elements on a page.
- Edit common CSS properties visually or write CSS directly.
- Preview changes live and save them automatically.
- Keep independent styles for different websites.
- Import and export styles locally as JSON.
- Use a compact popup and responsive editor layout for mobile browsers.

Cloud sync, account sign-in, gallery publishing, reader mode, and nonessential shortcuts are not part of Lite. Existing profile data is retained in stored styles and JSON backups where possible; the editor uses the currently active profile.

## Build

Requires the Node version in `.nvmrc` and Yarn.

```sh
yarn install --frozen-lockfile
yarn build
```

The unpacked Chromium extension is written to `dist/`.

## Self-hosted CRX releases

Published GitHub releases attach a signed CRX and an update manifest. The signing key is deliberately not stored in this repository. Configure the repository Actions secret `STYLEBOT_CRX_PRIVATE_KEY` with the PEM private key before publishing a release. Keep a secure offline backup of that key; every update must use the same key.

The release workflow also writes `mdm-string.txt`, containing the Edge Android `ExtensionInstallForcelist` value for the signed extension.

See [CRX release and Android MDM](docs/crx-release.md) for setup and update details.

## License

The original Stylebot code is licensed under the [MIT License](LICENSE). This fork retains the original copyright and license notices.
