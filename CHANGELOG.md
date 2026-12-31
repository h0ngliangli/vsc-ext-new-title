# Change Log

## 0.1.6

- 扩展显示名从 `New Title` 改为 `.title`，命令前缀、设置页标题、运行时提示一并同步。扩展 ID `h0ngliangli.vsc-ext-new-title` 不变，已装用户不受影响。
- `vsc-extension-quickstart.md` 重写为开发与发布手册（本地验证、打包校验、OIDC 发布步骤、常见错误）。

## 0.1.5

- 新增 `keywords`，提升在 Marketplace 搜索「window title」「project name」「multiple windows」等关键词时的命中率。

## 0.1.4

- 上架 Visual Studio Marketplace（`h0ngliangli.vsc-ext-new-title`），发布改用 GitHub Actions + Trusted Publishing（OIDC），不再依赖 PAT。
- 新增扩展图标 `images/icon.png`（128×128 PNG）。
- README 增加 Marketplace 安装方式、版本与安装量徽章。
- 修复：`.vscodeignore` 之前没有排除 `.github/**`，workflow 文件会被打进安装包。

## 0.1.3

- 双语支持：`package.nls.json` + `package.nls.zh-cn.json` 提供扩展名、描述、命令标题、设置说明；`l10n/bundle.l10n.zh-cn.json` 提供运行时提示。英文界面显示英文，中文界面显示中文。
- README 改为英文（Marketplace 只显示一份 README，不支持多语言）。
- eslint 忽略 `npm test` 下载下来的 `.vscode-test/`。

## 0.1.2

- 改成用 `contributes.configurationDefaults` 提供 `window.title` 的默认值，不再写用户的 `settings.json`。卸载扩展即自动还原，零残留。
- 只有当用户自己设过 `window.title` 时才提示，点「帮我改」才写设置。
- `window.title` 恢复相关命令改成「清掉自定义 window.title」，只清用户自己设的值。

## 0.1.1

- 默认模式改成 `auto`：项目里有 `.title` 就直接用，没有才显示项目名。之前的默认 `project` 会导致写了 `.title` 也不生效。
- 声明支持不受信任工作区（`capabilities.untrustedWorkspaces`），受限模式下扩展不再被停用。
- 修掉 `checkJs` 的两处类型报错。
- `launch.json` 启动开发宿主时带上当前项目目录，避免空窗口里标题没内容。
- 打包时不再把 `.title` 塞进 vsix。

## 0.1.0

- 窗口标题改成项目名，文件名默认不显示。
- 支持项目根目录 `.title` 自定义标题。
- 标题变量走 `registerWindowTitleVariable`，每窗口独立，不写项目设置。
- 命令：刷新标题、编辑 `.title`、切换文件名显示、恢复默认标题。
