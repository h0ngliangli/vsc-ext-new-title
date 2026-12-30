# New Title

[github.com/h0ngliangli/vsc-ext-new-title](https://github.com/h0ngliangli/vsc-ext-new-title) · MIT

[![Marketplace](https://img.shields.io/visual-studio-marketplace/v/h0ngliangli.vsc-ext-new-title?label=marketplace&color=007ACC)](https://marketplace.visualstudio.com/items?itemName=h0ngliangli.vsc-ext-new-title)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/h0ngliangli.vsc-ext-new-title?label=installs&color=007ACC)](https://marketplace.visualstudio.com/items?itemName=h0ngliangli.vsc-ext-new-title)

Show the **project name** in the VS Code window title instead of the current file name. When you keep several windows open, you can tell which project each one belongs to at a glance.

The default title reads `file — project`. The file name comes first and changes constantly, so with a few windows open they all look alike. After installing this extension the title becomes:

```
my-project
```

Want a custom label? Put a `.title` file in the project root:

```
# lines starting with # are ignored
Acme admin dashboard
```

The title becomes `Acme admin dashboard`.

Four projects open at once, as seen in Alt-Tab — every window says which project it is, and nothing shows the file you happen to be editing:

![Four VS Code windows titled by project name instead of file name](images/window-titles.png)

## Usage

1. Install the extension (see [Install](#install)).
2. Open any project. The title becomes the project name on its own.

Pick where the title comes from with `newTitle.mode` (see [Settings](#settings)):

| Mode | Title shows |
| --- | --- |
| `auto` (default) | `.title` if present, otherwise the project name |
| `project` | Project (folder) name only, ignores `.title` |
| `custom` | `.title` only, falls back to the project name when the file is missing |

Turn on `newTitle.showActiveFileName` to get `project — file`. The file name sits after the project name, which reads better than the default order.

In a multi-root workspace the name comes from the folder of the active editor. `.title` is looked up in that folder first, then in the other folders.

## Settings

| Setting | Default | Meaning |
| --- | --- | --- |
| `newTitle.mode` | `auto` | Where the title comes from |
| `newTitle.titleFile` | `.title` | Name of the custom title file, at the project root |
| `newTitle.showActiveFileName` | `false` | Append the active file name |
| `newTitle.separator` | ` — ` | Separator between project name and file name |

## Commands

| Command | What it does |
| --- | --- |
| `New Title: Refresh Window Title` | Re-read `.title` right away (normally automatic) |
| `New Title: Edit .title File` | Open `.title`, creating it with the project name if missing |
| `New Title: Toggle File Name in Title` | Toggle the file name on and off |
| `New Title: Clear Custom window.title` | If you set `window.title` yourself, this clears it |

## Install

**From the Marketplace** (easiest). Search `New Title` in the Extensions view (`Ctrl+Shift+X`), or:

```bash
code --install-extension h0ngliangli.vsc-ext-new-title
```

**From a VSIX**, if you prefer an offline install or a build that is not published yet:

```bash
code --install-extension vsc-ext-new-title-0.1.4.vsix
```

Or open the Extensions view, click `...` in the top right, and choose `Install from VSIX...`.

**From source**, for development:

```bash
git clone https://github.com/h0ngliangli/vsc-ext-new-title.git
cd vsc-ext-new-title
npm install
npm run package
```

Reload the window afterwards: `Developer: Reload Window`.

The extension asks for no telemetry, no network access, and no account. Everything it needs is read from the local file system.

## Localization

The extension ships English and Chinese. Manifest strings (display name, description, command titles, setting descriptions) come from `package.nls.json` and `package.nls.zh-cn.json`; runtime messages come from `l10n/bundle.l10n.zh-cn.json`. An English UI shows English, a Chinese UI shows Chinese.

The README itself is a single file: the Marketplace renders one `README.md` per extension, with no per-language variants.

## How it works

Two steps, and neither one edits your settings file.

1. **Get a per-window value.** VS Code has no public "set the window title" API, but the workbench exposes an internal command, `registerWindowTitleVariable(name, contextKey)`. It registers a variable that only `window.title` can use, and its value comes from a context key in the current window. Context keys are per window, so every window can have its own title, and nothing gets written into a project's `.vscode/settings.json` or into git.
2. **Put the variable in the default title.** `contributes.configurationDefaults` in `package.json` overrides the *default* value of `window.title` with `${dirty}${newTitle}`. That only applies while you have not set `window.title` yourself, and it goes away when the extension is uninstalled. No `settings.json` edits, no leftovers.

If you already set `window.title` (user or workspace level), your value wins and the variable will not show. The extension warns you, and only writes a setting after you click **Fix it for me**.

## Caveats

- Requires VS Code 1.150 or newer (the `engines.vscode` declaration). The internal command has existed since 1.93, but the type definitions pin the floor at 1.150.
- The file is `.title`: one leading dot, all lowercase, at the project root. `Title` or `title.txt` will not be picked up.
- If your own `window.title` has no `${newTitle}` in it, the title stays as you set it. Accept the extension's prompt to fix it.
- `.title` is a personal preference; add it to `.gitignore` so names like "Acme admin dashboard" do not end up in the repo. This repo already ignores it.
- With the custom title bar (`window.titleBarStyle: custom`, the default on Windows) the title is drawn in the middle of the title bar. With the Command Center enabled, that text may be hidden.
- The default carries no `${appName}`, so the title does not end with `Visual Studio Code`. To keep it, set your own `window.title` to `${dirty}${newTitle}${separator}${appName}`.
- An empty window (no folder open) has no project name, so its title is `Visual Studio Code`.

## Troubleshooting

**Commands missing while debugging with F5?** They live in the *Extension Development Host* window, the one whose title starts with `[Extension Development Host]`, not in the window you pressed F5 in. Search `New Title` in the Command Palette; there are four.

**Title unchanged after F5?** Check that the development host has a folder open. The `launch.json` in this repo passes the current project folder as an argument, so a fresh launch should. Note that the `[Extension Development Host]` prefix is added by VS Code, not by this extension.

## Development

```bash
git clone https://github.com/h0ngliangli/vsc-ext-new-title.git
cd vsc-ext-new-title
npm install
npm run lint
```

Press F5 to launch an Extension Development Host. Its title carries the `[Extension Development Host]` prefix, added by VS Code and unrelated to this extension.

Package a VSIX:

```bash
npm run package
```

## Layout

```
extension.js          all the logic, single file, no runtime dependencies
package.json          commands, settings, and the window.title default
test/                 integration test (checks command registration)
```

## License

MIT. The full text is in `LICENSE` at the repo root.
