# Development

Stylebot Lite is a Chromium/Edge extension built with Vue 2, TypeScript and webpack.

## Setup

- Use the Node version in [`.nvmrc`](../.nvmrc).
- Run `yarn install --frozen-lockfile`.

## Project layout

- `src/apps/` — the background worker, content script, popup, Options page, editor and pop-out editor window.
- `src/features/` — shared extension capabilities.
- `src/core/` — CSS processing, saved styles, settings, localization, types and utilities.
- `src/ui/` — shared components, icons and styles.
- `src/assets/` — Chromium manifest, icons, fonts and translations.
- `e2e/` — Playwright tests against the built extension.
- `docs/` — project and release documentation.
- `patches/` — dependency patches applied by `patch-package`.

## Development builds

- `yarn dev:chrome`
- `yarn dev:edge`

Both use the same Chromium extension build.

## Build and checks

- `yarn build` — production extension in `dist/`.
- `yarn lint`
- `yarn typecheck`
- `yarn test`
- `yarn e2e` — Chrome end-to-end tests.
- `yarn e2e --edge` — Edge end-to-end tests.

For signed CRX packaging and Android managed installation, see [CRX releases](crx-release.md).
