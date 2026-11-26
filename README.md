# Personal Tools

A private Obsidian plugin built locally with TypeScript and esbuild. It starts with a command you can use to check the installation.

## Paste links

- **Ctrl/Cmd+V** turns a single HTTP or HTTPS URL into a Markdown link with the cursor inside the empty label. Personal Tools tries to fill the label with the page title for up to two seconds. Start typing at any time to supply your own label.
- **Ctrl+Alt+V** or **Cmd+Option+V** inserts the link without a title lookup. You can change this shortcut under **Settings → Hotkeys**.
- **Ctrl/Cmd+Shift+V** leaves the paste to Obsidian for a bare URL.

When pasting over selected text, the selection becomes the link label. Title lookups omit query parameters and fragments, with one exception for the video ID on YouTube watch links. The link keeps the pasted destination.

## Build and sync

Use Node.js 22 or later and run `npm ci`. With no vault configured, `npm run build` generates `dist/personal-tools`. Copy that folder into the vault's `.obsidian/plugins/` directory. In Obsidian, enable **Personal Tools** under **Settings → Community plugins**, then run **Personal Tools: Show ready notice** from the command palette.

To build directly into an existing vault config directory, run:

```sh
OBSIDIAN_VAULT_DIR="/path/to/vault" npm run build
```

Point your sync tool at the real vault files `.obsidian/plugins/personal-tools/main.js` and `.obsidian/plugins/personal-tools/manifest.json`. Check whether your tool includes hidden directories. Enable the plugin on each host if your sync tool does not carry the enabled-plugin list. If Obsidian is open when a build arrives, toggle the plugin off and on to load it.

## Configure a local vault

To use the same vault for local builds, copy the example:

```sh
cp .env.example .env
# Edit OBSIDIAN_VAULT_DIR in .env to point to your vault.
npm run build
```

`npm run build` reads the gitignored `.env`. Use an absolute path for the vault. Set `OBSIDIAN_CONFIG_DIR` to the full config directory if your vault uses a custom folder name. It takes precedence over `OBSIDIAN_VAULT_DIR`. Shell variables take precedence over the same variables in `.env`.

After rebuilding, toggle **Personal Tools** off and on in **Settings → Community plugins** to load the new build. Run `npm run check` for type checking alone.

See Obsidian's [sample plugin](https://github.com/obsidianmd/obsidian-sample-plugin) and [build guide](https://docs.obsidian.md/Plugins/Getting%20started/Build%20a%20plugin) for examples.
