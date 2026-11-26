import { Notice, requestUrl, type Editor, type EditorPosition, type MarkdownFileInfo, type Plugin } from "obsidian";

const TITLE_TIMEOUT_MS = 2000;
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

function parseUrl(text: string): { original: string; url: URL } | null {
  const original = text.trim();
  if (!/^https?:\/\/[^\s\\<>]+$/i.test(original)) return null;

  try {
    return { original, url: new URL(original) };
  } catch {
    return null;
  }
}

function escapeLabel(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(/[!\[\]\\*`_~<&$|]/g, "\\$&");
}

function cleanTitle(title: string, url: URL): string {
  title = title.trim();
  if (YOUTUBE_HOSTS.has(url.hostname) || url.hostname === "youtu.be") {
    return title.replace(/\s+-\s+YouTube$/, "");
  }
  if (url.hostname === "github.com" || url.hostname === "www.github.com") {
    const repository = /^\/([\w.-]+\/[\w.-]+)\/?$/.exec(url.pathname)?.[1];
    const trimmed = title.replace(/\s+·\s+GitHub$/, "");
    if (repository) {
      const prefix = `github - ${repository.toLowerCase()}`;
      const normalized = trimmed.toLowerCase();
      if (normalized === prefix || normalized.startsWith(prefix + ":")) return repository;
    }
    return trimmed;
  }
  return title;
}

function samePosition(a: EditorPosition, b: EditorPosition): boolean {
  return a.line === b.line && a.ch === b.ch;
}

function isPlainTextContext(editor: Editor): boolean {
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const inlineMarkup = /(`+).*?\1|!?\[\[[^\]]*\]\]|!?\[[^\]]*\]\((?:\\.|[^)\\])*\)|\[[^\]]*\]\[[^\]]*\]/g;
  let fence: string | undefined;
  for (let line = 0; line <= to.line; line++) {
    const text = editor.getLine(line);
    const marker = /^\s*(?:>\s*)*(`{3,}|~{3,})(.*)$/.exec(text);
    if (marker) {
      if (line >= from.line) return false;
      if (!fence) fence = marker[1];
      else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = undefined;
    }
    if (line < from.line) continue;
    if (fence || /^(?: {4}|\t)\S/.test(text)) return false;

    const start = line === from.line ? from.ch : 0;
    const end = line === to.line ? to.ch : text.length;
    inlineMarkup.lastIndex = 0;
    for (let match = inlineMarkup.exec(text); match; match = inlineMarkup.exec(text)) {
      if (start < inlineMarkup.lastIndex && end > match.index) return false;
    }

    // Also cover a destination or label that is still being typed.
    if (/\[[^\]]*\]\([^)]*$|\[\[[^\]]*$/.test(text.slice(0, start))) return false;
  }
  return true;
}

async function fetchTitle(url: URL): Promise<string> {
  if (url.username || url.password) return "";
  const videoId = YOUTUBE_HOSTS.has(url.hostname) && url.pathname === "/watch"
    ? url.searchParams.get("v")
    : null;
  url.search = "";
  url.hash = "";
  if (videoId && /^[\w-]{11}$/.test(videoId)) url.searchParams.set("v", videoId);
  const response = await requestUrl({ url: url.href, headers: { Accept: "text/html, application/xhtml+xml" } });
  const contentType = Object.entries(response.headers).find(([key]) => key.toLowerCase() === "content-type")?.[1];
  if (contentType && !/^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(contentType)) return "";

  // Template contents are inert, so parsing the response does not load its resources.
  const template = document.createElement("template");
  template.innerHTML = response.text;
  return template.content.querySelector("title")?.textContent ?? "";
}

export function registerLinkPaste(plugin: Plugin): void {
  const workspace = plugin.app.workspace;
  let pending: { editor: Editor; timeout: number } | undefined;
  const plainPasteWindows = new Set<Window>();
  const observedWindows = new WeakSet<Window>();

  function cancelTitle(): void {
    if (!pending) return;
    window.clearTimeout(pending.timeout);
    pending = undefined;
  }

  function observeWindow(win: Window): void {
    if (observedWindows.has(win)) return;
    observedWindows.add(win);
    plugin.registerDomEvent(win, "keydown", (event) => {
      if (["Control", "Meta", "Shift", "Alt"].includes(event.key)) return;
      cancelTitle();
      plainPasteWindows.delete(win);
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.code === "KeyV") {
        plainPasteWindows.add(win);
      }
    }, true);
    plugin.registerDomEvent(win, "keyup", () => plainPasteWindows.delete(win), true);
    plugin.registerDomEvent(win, "pointerdown", () => {
      plainPasteWindows.delete(win);
      cancelTitle();
    }, true);
    plugin.registerDomEvent(win, "blur", () => {
      plainPasteWindows.delete(win);
      cancelTitle();
    });
  }

  function insertLink(editor: Editor, info: MarkdownFileInfo, link: NonNullable<ReturnType<typeof parseUrl>>, lookup: boolean): void {
    cancelTitle();
    const start = editor.getCursor("from");
    const label = escapeLabel(editor.getSelection());
    const destination = link.original.replace(/[()]/g, "\\$&");
    const markdown = `[${label}](${destination})`;
    editor.replaceSelection(markdown);

    const labelPosition = { line: start.line, ch: start.ch + 1 };
    const end = { line: start.line, ch: start.ch + markdown.length };
    editor.setCursor(label ? end : labelPosition);
    if (label || !lookup) return;

    const file = info.file;
    const attempt = { editor, timeout: window.setTimeout(cancelTitle, TITLE_TIMEOUT_MS) };
    pending = attempt;
    void fetchTitle(link.url).then((title) => {
      if (pending !== attempt) return;
      cancelTitle();
      const escaped = escapeLabel(cleanTitle(title, link.url));
      if (!escaped || info.file !== file || !editor.hasFocus()
        || !samePosition(editor.getCursor("from"), labelPosition)
        || !samePosition(editor.getCursor("to"), labelPosition)
        || editor.getRange(start, end) !== markdown) return;

      editor.replaceRange(escaped, labelPosition);
      editor.setCursor({ line: end.line, ch: end.ch + escaped.length });
    }).catch(() => {
      if (pending === attempt) cancelTitle();
    });
  }

  observeWindow(window);
  workspace.iterateAllLeaves((leaf) => {
    const win = leaf.view.containerEl.ownerDocument.defaultView;
    if (win) observeWindow(win);
  });
  plugin.registerEvent(workspace.on("window-open", (_, win) => observeWindow(win)));
  plugin.registerEvent(workspace.on("window-close", (_, win) => plainPasteWindows.delete(win)));
  plugin.registerEvent(workspace.on("active-leaf-change", cancelTitle));
  plugin.registerEvent(workspace.on("editor-change", (editor) => {
    if (pending?.editor === editor) cancelTitle();
  }));
  plugin.register(cancelTitle);

  plugin.registerEvent(workspace.on("editor-paste", (event, editor, info) => {
    const win = (event.target as Node | null)?.ownerDocument?.defaultView ?? window;
    if (plainPasteWindows.delete(win) || event.defaultPrevented || !event.clipboardData
      || event.clipboardData.files.length || editor.listSelections().length !== 1) return;

    const link = parseUrl(event.clipboardData.getData("text/plain"));
    if (!link || !isPlainTextContext(editor)) return;
    event.preventDefault();
    insertLink(editor, info, link, true);
  }));

  plugin.addCommand({
    id: "paste-link-without-title-lookup",
    name: "Paste link without fetching title",
    hotkeys: [{ modifiers: ["Mod", "Alt"], key: "V" }],
    editorCallback: async (editor, info) => {
      const file = info.file;
      const from = editor.getCursor("from");
      const to = editor.getCursor("to");
      const selection = editor.getSelection();
      try {
        const link = parseUrl(await navigator.clipboard.readText());
        if (!link) {
          new Notice("Copy a single HTTP or HTTPS link first.");
          return;
        }
        if (info.file !== file || !samePosition(from, editor.getCursor("from"))
          || !samePosition(to, editor.getCursor("to")) || selection !== editor.getSelection()
          || editor.listSelections().length !== 1 || !isPlainTextContext(editor)) return;
        insertLink(editor, info, link, false);
      } catch {
        new Notice("Could not read the clipboard.");
      }
    },
  });
}
