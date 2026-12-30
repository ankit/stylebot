# Profiles

A site's style can hold several named stylesheets, called profiles: for example, a plain and a dark stylesheet for the same site. One profile is applied at a time. Switching profiles changes the CSS on the page; edits go to the active profile. The style's on/off switch applies to the whole style.

## Storage

The active profile's CSS stays in the style's `css` field. Other profiles are stored in a `profiles` map, and `activeProfile` names the one currently applied:

```json
{
  "css": "body { background: #1c1e22; }",
  "enabled": true,
  "activeProfile": "c1f0…",
  "profiles": {
    "default": { "name": "", "css": "body { max-width: 72ch; }" },
    "c1f0…": { "name": "Dark" }
  }
}
```

Keeping the active profile's CSS in `css` preserves compatibility with older saved-style readers.

- A style without a `profiles` map has one unnamed profile, `default`.
- The active profile's CSS is stored only in `css`; its profile entry holds its name.
- Once a style has profiles, the field remains even if only one profile is left.
- Profile IDs are random except for `default`; names are unique within a style, ignoring case.
- The default profile appears first, followed by profiles in creation order.

Imported style maps are normalized before use: invalid profile entries are dropped, unknown active IDs fall back to a valid profile, and duplicate active CSS is removed from the profile entry.

## Editing profiles

- Edits are saved to the profile shown in the editor.
- Switching profiles updates every open tab for that site and resets the editor's undo stack.
- A style is deleted only when no profile contains CSS.
- The Options page can edit a profile without making it active.
- Profiles can be created, renamed, duplicated, deleted and included in local JSON backups.
