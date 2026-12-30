# End-to-end tests

Playwright tests exercise the built extension in Chrome and Microsoft Edge. Chrome is the default; Edge uses the same `dist/` build.

## What belongs here

Use these tests for behaviour that depends on the real extension: popup/background/content-script messaging, styles persisting across reloads and SPA navigation, CSS being applied to pages, web fonts fetched by the background, iframes and cross-origin frames, and browser integration.

## Running

```sh
yarn e2e
yarn e2e --edge
yarn e2e --headed
yarn e2e --ui
yarn e2e --debug
yarn e2e --no-build
```

Flags can be combined. Any additional arguments are passed to `playwright test`.

- Default: headless Chrome.
- `--edge`: Microsoft Edge.
- `--headed`: open a visible browser, using one worker.
- `--ui`: Playwright UI mode.
- `--debug`: Playwright inspector.
- `--no-build`: use the existing `dist/` build.

Each test receives isolated extension storage and tabs. Failing tests attach a trace that can be opened from the Playwright HTML report.
