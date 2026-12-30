# Style storage

Saved styles live in one map in the extension's local storage, keyed by the URL pattern they apply to.

## The style map

```json
{
  "styles": {
    "example.com": {
      "css": "body { color: #ddd; }",
      "enabled": true,
      "modifiedTime": "2026-10-27T09:12:44.120Z",
      "activeProfile": "default",
      "profiles": {
        "default": { "name": "Default" },
        "4f1c…": { "name": "Dark", "css": "…" }
      },
      "profileOptions": { "default": { "scheme": "dark" } }
    },
    "*": {
      "css": "…",
      "enabled": false,
      "modifiedTime": "…"
    }
  }
}
```

| Field            | Purpose                                         |
| ---------------- | ----------------------------------------------- |
| `css`            | CSS for the active profile                      |
| `enabled`        | Whether the style is applied                    |
| `modifiedTime`   | When the saved style was last edited            |
| `profiles`       | Other profiles and the active profile's name    |
| `activeProfile`  | The profile currently applied                   |
| `profileOptions` | Per-profile choices for options declared in CSS |

See [Profiles](profiles.md) for profile storage and [Style options](style-options.md) for CSS-declared choices.

## Which styles a page gets

A page receives every enabled style whose pattern matches its URL. The most specific matching pattern other than `*` is the page's own style, shown in the popup and editor.

Patterns can be hostnames, paths, comma-separated URL patterns, wildcards, or regular expressions beginning with `^`.

## Compiled styles

Before styles are injected, Stylebot parses CSS, separates `@import` URLs and applies `!important` unless the style opts out with `@force-important false`. To avoid doing this work on every page load, the extension stores a compiled copy under `styles-compiled`.

The compiled copy is stamped with the styles metadata revision and compiler version. If either is stale, it is rebuilt before use.

A per-site copy in the page's own `localStorage` supports first paint before extension storage is available. The page applies that copy first, then updates it from the extension's current styles.

## Backups

The Options page exports the saved style map as a local JSON file. Importing a backup validates and merges the map. No account or cloud service is required.
