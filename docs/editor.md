# Editor

The editor runs in two hosts: inside the page, or in its own browser window. Both use the same Vue components and the same page bridge, so the editor can style the active tab without depending on where its interface is displayed.

## In the page

- A small content-script listener receives extension messages and connects the editor to its tab.
- The editor creates its store, loads Options and the page's saved style, and mounts into a shadow root only when opened.
- Opening refreshes the page state, re-enables the style if needed and shows the editor. Closing hides it; the app stays mounted.
- Every edit is applied to the page through the page bridge and saved by the background worker.

## The page bridge

Everything the editor does to the page—injecting CSS, inspecting and highlighting elements, sampling page colors and reading computed values—goes through one interface.

- **Local bridge:** used when the editor is inside the page; it calls the document directly.
- **Remote bridge:** used by the pop-out window; it sends operations over a port to the tab's content script.

## Pop-out window

The background opens a window for a specific tab and tracks which window belongs to which tab. The window connects to that tab, receives its initial state and mounts the same editor with the remote bridge. Page operations travel over the port to the content script.

The window remembers its size and position, so it reopens where it was left.

## Undo and redo

The editor keeps an in-memory undo stack while it is open. Each CSS edit records the CSS it replaced; Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z move through those snapshots by applying the CSS again through the normal page and storage path. Rapid changes from one control can be grouped into one step. Housekeeping changes are not recorded, and closing the editor discards the stack.

The code editor has its own text-model undo history. CSS applied by the panel is sent as an undoable model edit, so it does not reset the code editor's own history.
