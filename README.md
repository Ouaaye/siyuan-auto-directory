English | [中文](https://github.com/Ouaaye/siyuan-auto-directory/blob/main/README.zh-CN.md)

# Auto Directory

Version `1.7.2` · Requires SiYuan `3.8.0+`

Auto Directory is a SiYuan plugin. Open a note to browse its child documents and references above the document body. To find another note, press `Ctrl+Alt+D` to open Quick Directory for the entire workspace. When reading a long document, enable the right-side outline to jump between H1–H6 headings.

## About this plugin

I built this plugin because, after switching from Obsidian to SiYuan, I never got used to SiYuan's document-tree workflow. SiYuan can create references when a document is created, similar to Notion, but documents created quickly with QuickAdd are not rendered as references on the document page, so they do not naturally form a directory tree there.

So I built Auto Directory around my own workflow: when you open a note, it shows the document structure and note details under the current note above the body, so you can see the hierarchy without constantly switching to the document tree.

## Why not write it into the document

SiYuan HTML blocks run inside the `protyle-html` Shadow DOM and are sanitized by DOMPurify:

- plugin CSS cannot enter the Shadow DOM, so the directory has no styles;
- click events are intercepted by `<protyle-html>`, so expand and open buttons do not work;
- writing a block also duplicates the old and new directories.

The plugin renders in the normal DOM above `.protyle-content`. It looks like it sits above the document, but it does not modify the document and does not appear in Markdown or PDF exports.

## Features

- Shows the directory whenever the current document has child documents or body references; it is no longer limited to empty documents.
- Renders the real child-document hierarchy in SiYuan document-tree order. References are attached to the note that contains them instead of being flattened to the top level.
- Temporarily sort the directory by name, created time, or updated time, ascending or descending, from the panel header. Sorting only changes the current view; choose "Document tree order" to restore SiYuan's order, and it resets automatically when you switch documents.
- Quick directory: press `Ctrl+Alt+D` (or the search icon in the top bar) to open a floating workspace-wide tree in SiYuan sidebar order. Subsequent opens render instantly from the last known tree while refreshing in the background; it centers the current document on first load and then preserves your expand/collapse and scroll positions. Search spans all notebooks ranked by relevance (exact > prefix > word boundary > substring > fuzzy) with match highlighting and breadcrumbs (notebook rows excluded). Drag document rows directly inside the overlay to move them into another document/notebook or reorder siblings, use ↑↓ to move, ←→ to collapse/expand, Enter to open, Esc to close. Rebind it in SiYuan Settings → Shortcuts by searching for “Quick Directory”. Right-click a document row (including search results) for a native-style menu: Copy (five-item submenu for block ref, block URL, Markdown link, human-readable path, and ID), Rename, and Delete.
- Pin a document to the top of its current level with the pin button next to the title; pinned rows stay above newly added siblings and can be unpinned.
- Show each document's #tags: a single tag stays on the right side of the row, while multiple tags wrap below the title on the left.
- Custom reading-marker colors: each marker row in settings has a color picker (any `#rrggbb`); lit badges and toolbar filter counts follow the chosen color, with a ↺ button to restore the row's default.
- Shows the last-updated time on each row. Created time is available in the title tooltip by default and can be shown permanently in settings.
- Shows up to two referenced-document paths per note by default; click `+N` to expand the rest. Paths open the target document directly. Referenced documents also show a "referenced by" line naming their sources, including notes from other notebooks. References whose target already appears below as a child are omitted automatically.
- Directory rows show only real document structure, with no "referenced"/"external" badges; genuine outside references appear only in the inline "references" line.
- After opening a child document, the panel shows "Back" and a clickable breadcrumb to return to any parent or the notebook root.
- Expand/collapse, direct child count, inline reference links, and click a title to open a document.
- Drag to the top or bottom edge of a row to reorder siblings; drag to the middle to move into a target child document.
- Uses SiYuan's `reorderDocs` for sibling sorting and `moveDocsByID` for moving. Dragging into its own subtree or an external reference is rejected.
- Optional move confirmation. "Do not ask again" can be re-enabled in settings.
- Select-all checkbox plus per-row checkboxes; "Delete selected" in the header; hover a row to delete.
- Lazy rendering for large directories: 120 items per level, then "Load more".
- Optional default expansion; large directories can start collapsed.
- Refreshes automatically after child documents are added, deleted, renamed, moved, or references change.
- Detects directory blocks created by older versions, hides them, and offers cleanup in the panel.
- **Right-side heading outline** shows the current document's H1–H6 headings. As you scroll, it follows your reading position. When you move the cursor, it highlights the section the cursor is in. Click a heading to jump to it, or use the up and down arrows to go to the start or end of the document. You can expand the outline to show all headings or collapse it to a side handle. Enabling the outline hides SiYuan's native reading scrollbar, which returns when the outline is disabled.

## Related plugin

I also maintain [QuickAdd](https://github.com/chenrongchaogiveme/siyuan-quickadd): a SiYuan plugin inspired by Obsidian QuickAdd, with quick capture, template-based notes, macros, and action menus. QuickAdd handles fast note creation; Auto Directory keeps the resulting document structure visible. They work well together.

## Source layout

`index.js` is a build artifact, not the hand-written entry point. The source is split by responsibility:

- `src/api.js`: SiYuan kernel APIs
- `src/workspace.js`: workspace-wide tree building, `sort.json` ordering, current-document lookup, and relevance-scored search
- `src/overlay.js`: quick-directory overlay (tree expansion, highlighted search, drag-and-drop move, keyboard handling)
- `src/forest-move.js`: drop-target validation and optimistic local tree updates for Quick Directory drag-and-drop
- `src/outline.js`: right-side heading outline (H1–H6 levels, scroll/cursor following, jump and collapse)
- `src/dialog-guard.js`: hides the right-side outline while SiYuan dialogs are open and restores it after they close
- `src/tree.js`: document tree building, pin sorting, tag merging, reference merging, and signatures
- `src/renderer.js`: renders only visible levels and a small number of inline references
- `src/panel.js`: overlay lifecycle, expand, open, and delete
- `src/move-dialog.js`: move confirmation and "do not ask again"
- `src/selection.js`: selection state
- `src/settings.js`: settings dialog
- `src/time.js`: SiYuan timestamp formatting
- `src/legacy.js`: legacy directory block detection and cleanup
- `src/plugin.js`: plugin lifecycle
- `src/entry.js`: build entry

Build:

```powershell
npm install
npm run build
```

`scripts/build.js` bundles with esbuild to `dist/index.js` and copies the result to the plugin root `index.js`. SiYuan only loads the root `index.js`.

## Install

### From the SiYuan marketplace

Open `Settings` -> `Marketplace` -> `Plugins`, search for "Auto Directory" or "自动目录", and install it.

### Manual

Copy this folder to the SiYuan plugin directory, for example:

`{workspace}/data/plugins/siyuan-auto-directory`

Then enable "Auto Directory" in SiYuan.

## Settings

Open settings from the list icon on the right side of the top bar:

- Maximum directory depth: `0` means unlimited
- Default expanded depth
- Expand directories by default (when off, large directories start collapsed)
- Show child-document count
- Show last-updated time
- Show created time (when off, it remains in the title tooltip)
- Show document tags (single tags on the right; multiple tags wrap below the title)
- Show documents referenced in the body (when off, only real child documents are shown)
- Reading markers: up to five markers (custom attribute name, unread/read labels, and a color). Fill both labels for a three-state marker (Unread/Read/Clear), or one label for a single tag (on/off). Colors are chosen with the row's color picker; click ↺ to restore the row's default. Markers are written to document custom attributes (`custom-<name>`), never into content, and sync across devices
- Show heading outline (right-side H1–H6 outline; hides SiYuan's native reading scrollbar while enabled and restores it when disabled)
- Confirm before moving (when off, drag-and-drop moves run immediately; you can also disable the prompt in the first move dialog)
- Quick directory shortcut: default `Ctrl+Alt+D`, managed by SiYuan; change it in SiYuan Settings → Shortcuts by searching for “Quick Directory”

The old "only show in empty documents" option has been removed.

Temporary sorting is controlled from the panel header and is not saved as a setting.

## Known limitations

- The directory is a reading aid overlay. It is not exported to Markdown or PDF and is not written into the document.
- The heading outline hides SiYuan's native reading scrollbar while it is shown; use the outline card or the mouse wheel to navigate. The scrollbar returns as soon as the outline is disabled or the document has no headings.
- References are read from SiYuan's `refs` index first, which covers notes inside the directory. If the index is temporarily unavailable, it falls back to the current editor DOM.
- If a sibling position conflicts with SiYuan's custom sorting, the plugin asks you to adjust the document-tree sorting rule instead of silently clearing your custom order.
- Temporary sorting is view-only and resets when you switch documents; it does not reorder the SiYuan document tree.

## Changelog

Newest version first.

### 1.7.2

- Added: drag-and-drop document moving directly inside Quick Directory (`Ctrl+Alt+D`) — drop onto the middle of a row to move into that child document (or a notebook row to move into the notebook root), or near the top/bottom edge of a non-search document row to reorder siblings. Respects the move confirmation dialog and "Do not ask again" setting; modal dialogs sit above the overlay and trap Esc/arrow keys so they never act on the tree behind them.
- Improved: Quick Directory search now ranks results by relevance (title exact match, prefix, word boundary, and substring first, then path matches and fuzzy character-subsequence matching), supports multi-token queries separated by spaces, and highlights matched text. Ranking now sorts all matching workspace documents before taking the top 400 (previously early-exit traversal could miss exact matches deeper in the tree), and notebook rows no longer appear in search results.
- Improved: reopening Quick Directory is instant — it renders immediately from the last known tree and centers the current document, then swaps in fresh data in the background while preserving your expanded branches and selected row.
- Fixed: scrolling away to another branch (or collapsing the current document's branch) and then dragging/moving, deleting, or triggering a background/follow-up refresh no longer yanks the viewport back to the current document or re-expands branches you collapsed. Keyboard ↑↓ movement still scrolls the active row into view, and typing in search resets scroll to the top.
- Improved: the Rename dialog now selects the full current title on open so you can type the new name immediately. While any SiYuan dialog is open (rename, move/delete confirmation, etc.), Esc and arrow keys go only to that dialog instead of closing or driving the Quick Directory behind it.
- Improved: deleted rows are protected from reappearing by confirmation count rather than a fixed time window — optimistic filters are cleared only after the file tree confirms deletion and two consecutive workspace loads omit the document, eliminating ghost rows caused by slow SQL indexing on reopen.
- Styling: slightly smaller inline reference lines above the document body ("References" / "Referenced by" at 10px, label weight 500, and a compact 18px-tall `+N` button) so reference rows take less visual attention. Pure CSS change with no layout structure or interaction changes.

### 1.7.1

- Fixed: after confirming Delete or Rename in Quick Directory, the row now disappears or shows the new title in the same render tick once the kernel call succeeds, instead of waiting for the full workspace refresh. Deleting the currently viewed document also clears the stale "Current" badge, and search text is preserved.
- Background alignment now refreshes the editor directory and the Quick Directory forest in parallel; a slow or failing editor directory refresh no longer blocks Quick Directory. A follow-up refresh catches up once SiYuan's SQL title index settles after a rename, and stale cached results cannot bring back a deleted row on reopen.

### 1.7.0

- Added: right-clicking a document row in Quick Directory (`Ctrl+Alt+D`) opens a native-style SiYuan menu ordered as Copy → Rename → Delete. Right-clicking notebook rows or blank areas does not show the menu.
- Copy is a submenu (with a right arrow) offering exactly five items: Copy as Block Reference, Copy Block Link, Copy Markdown Link, Copy HPath, and Copy ID. Labels and shortcuts read SiYuan's native language keys and keymap configuration, and paths/ref texts are fetched live so search result rows copy correct values.
- Rename pre-fills the current document title; Delete uses a confirmation prompt. Once the kernel call succeeds, the row disappears or shows the new title in the same render tick, with background alignment refreshing Quick Directory and the above-editor directory in parallel (plus a delayed catch-up for SQL title indexing after rename). Deleting the current document clears the "Current" badge, search text is preserved, and failed/cancelled operations leave the list unchanged.
- Pressing Esc while the menu is open closes only the menu, menus sit above the overlay, and repeated right-clicks never stack menus.

### 1.6.2

- Fixed the right-side heading outline (faded gray text and thin scrollbar) overlapping dialog inputs in SiYuan popups such as document rename, move confirmation, plugin settings (`.b3-dialog`) and text-field input masks (`.b3-text-field__mask`).
- The outline hides automatically while any dialog is open and restores its visibility and interaction once the last dialog closes. The hiding state is also cleaned up on plugin unload, with no change to outline headings, following, expand/collapse, or navigation.

### 1.6.1

- Fixed an issue where the right-side outline could highlight the wrong heading. When the outline refreshes while you are editing, it continues to follow the section the cursor is in.
- After scrolling to the end of the document, moving the cursor into an earlier section now highlights that section. Clicking **Go to bottom** still highlights the last heading.

### 1.6.0

- Added: custom badge colors (color picker, filter counts follow, ↺ restore default, backward compatible).
Fixed: rapid clicking through the three-state ring desynced it and made markers appear to vanish (clears now kept in the optimistic cache + confirmation window restarts on every click; verified end-to-end against a real kernel).
Fixed: all reading markers disappeared after restarting SiYuan (SQL ial is kramdown, not JSON — parsing failed; the data itself was never lost).

### 1.5.1

- Updates the repository URL for the GitHub username change; no functional changes from 1.5.0.

### 1.5.0

- Added: reading markers. Configure up to five markers in settings (custom attribute name, labels, and a color); markers are written to document custom attributes (`custom-<name>`), never into content, and sync across devices.
- Added: two marker kinds. Fill both labels for a three-state marker (e.g. Unread/Read: click to add to the reading list, click again to mark read, click again to clear), or fill one label for a single tag such as "Important" (toggle on/off).
- Added: badges live on the right side of each row, aligned with the timestamp so long titles never squeeze them. Marked rows show their badges permanently; unmarked rows stay clean - hover the row and a ghost badge appears for one-click marking.
- Added: toolbar filter (All / Unread N / Read N per marker) with live counts, pinned to the panel top while the list scrolls, so filtering never requires scrolling back up. Rows marked "Read" dim with a strikethrough.
- Improved: deleting documents resolves missing paths in parallel; the forced refresh after delete/move/refresh suppresses the duplicate kernel broadcast, halving the wait.
- Fixed: multiple markers coexist on one row (e.g. Read + Important) without overwriting each other; an optimistic-state cache bridges the SQL index delay after each click.

### 1.4.1

- Added: right-side heading outline for the current document. It shows H1–H6 with level-scaled bars, follows the current heading while scrolling or moving the cursor, jumps on click, provides top/bottom buttons, and collapses to a side handle.
- Added: while the outline is shown it hides SiYuan's native reading scrollbar; disabling the outline or opening a document without headings restores it.
- Added: "Show heading outline" setting (off by default). The panel is 240px wide, reserves a right gutter so it never covers body text, and adapts to the active light/dark theme.
- Added: when the outline overflows, an expand-all button reveals every heading at once; the panel stays vertically centered and the top/bottom buttons follow the new length. Re-clicking returns to the compact scrolling box. All icon buttons show a tooltip on hover.
- Improved: tighter rows (23px, narrower indents) and uniform-length bars; only the current heading's bar grows and turns dark.
- Improved: hovering a heading row shows an "H level · full title" bubble, so truncated titles can still be read in full.
- Fixed: the expanded panel no longer collides with SiYuan's top-right document toolbar; go-to-bottom is stable across repeated clicks and highlights the last heading once the document end is reached.

### 1.3.0

- Added: quick directory overlay. Press `Ctrl+Alt+D` (or the search icon in the top bar) to open a workspace-wide document tree in SiYuan sidebar order. It expands and highlights the current document, shows breadcrumbs while searching, and supports ↑↓, ←→, Enter, and Esc.
- Added: click a notebook name to open its root document; the twisty only expands/collapses. Rebind the command in SiYuan Settings → Shortcuts by searching for “Quick Directory”.
- Changed: directory rows no longer show “referenced”/“external” badges. Body references are listed inline under their source note, and referenced documents show a “referenced by …” line that can span notes and notebooks.
- Changed: the “hide references already in this directory” switch was removed; such references are now always omitted automatically, while sibling and external references stay visible.
- Improved: only visible editors refresh; `transactions` are debounced to 650ms and structural events to 140ms; the quick directory loads documents, sort order, and notebooks in parallel.

### 1.2.0

- Added: temporary sorting from the panel header by name, created time, or updated time, ascending or descending. Pinned documents stay on top, and choosing "Document tree order" restores SiYuan's order. The sort resets when you switch documents and never reorders the real document tree.
- Added: inline references whose target already appears below as a child are omitted automatically, so "create and reference" documents are not listed twice; sibling and cross-branch references stay visible.

### 1.1.0

- Added: pin a document to the top of its current level from the pin button next to the title. New siblings no longer push it down; click again to unpin.
- Added: show document #tags. Single tags stay on the right side of the row; multiple tags wrap below the title on the left. Can be disabled in settings.

### 1.0.1

- Fixed: the settings dialog no longer overflows short windows; the options area now scrolls.

### 1.0.0

- First stable release.
- Shows the real child-document tree and body references above the current document without writing into it or affecting Markdown / PDF exports.
- Expand/collapse, direct child count, and last-updated time; created time is available in the tooltip or settings.
- Drag to reorder siblings or move into a child document, plus batch delete with row checkboxes.
- Breadcrumb navigation back to parents, `+N` inline reference expansion, lazy loading for large directories, and automatic refresh.
- Detects directory blocks written by older versions and offers cleanup in the panel.
