# Personal Tools

An Obsidian plugin for personal use, built with TypeScript and esbuild and distributed through GitHub Releases.

## Paste links

- **Ctrl/Cmd+V** turns a single HTTP or HTTPS URL into a Markdown link with the cursor inside the empty label. Personal Tools tries to fill the label with the page title for up to two seconds. Start typing at any time to supply your own label.
- **Ctrl+Alt+V** or **Cmd+Option+V** inserts the link without a title lookup. You can change this shortcut under **Settings → Hotkeys**.
- **Ctrl/Cmd+Shift+V** leaves the paste to Obsidian for a bare URL.

When pasting over selected text, the selection becomes the link label. Title lookups omit query parameters and fragments, with one exception for the video ID on YouTube watch links. The link keeps the pasted destination.

## Build

Use Node.js 22 or later. Run `npm ci` to install dependencies, then `npm run build` to type-check and generate `dist/personal-tools`. Run `npm run check` for type checking alone.

## Release through GitHub and BRAT

To publish an update, commit the changes on `main` and run:

```sh
npm run release
```

The script checks types, increments the patch version in `manifest.json`, commits it, and pushes `main` and the matching tag together. To choose a version, use `npm run release -- 0.2.0`. If the push fails after tagging, retry the push command printed by the script.

GitHub Actions validates the tag, builds the plugin, and publishes `main.js` and `manifest.json` as release assets. Check the run with `gh run list --workflow release.yml`.

In Obsidian, add `delete-yourself-today/obsidian-personal` to [BRAT](https://github.com/TfTHacker/obsidian42-brat) and track **Latest**. If Seafile syncs the installed plugin files, update through BRAT on one client and let Seafile distribute them.

See Obsidian's [sample plugin](https://github.com/obsidianmd/obsidian-sample-plugin) and [build guide](https://docs.obsidian.md/Plugins/Getting%20started/Build%20a%20plugin) for examples.
