# New Title

让 VS Code 窗口标题显示**项目名**，而不是当前文件名。多个窗口来回切的时候，一眼就能认出是哪个项目。

默认标题是 `文件名 — 项目名`，文件名占最前面、还老在变，所以窗口一多就很难认。装完这个扩展，标题变成：

```
my-project
```

想要自定义就在项目根目录写个 `.title`：

```
# 以 # 开头的行会被忽略
给甲方做的后台
```

标题就变成 `给甲方做的后台`。

## 用法

1. 装扩展（见下面「安装」）。
2. 打开任意项目，标题自动变成项目名。

三种模式靠设置 `newTitle.mode` 切换：

| 模式 | 标题显示 |
| --- | --- |
| `auto`（默认） | 有 `.title` 就用它，没有就用项目名 |
| `project` | 只用项目（文件夹）名，忽略 `.title` |
| `custom` | 只用 `.title`，没有这个文件就回退到项目名 |

再打开 `newTitle.showActiveFileName`，标题变成 `项目名 — 文件名`，文件名放在项目名后面，顺序比默认的舒服。

多根工作区（多文件夹）时，按当前编辑器所属的文件夹取名字；`.title` 也是先找当前编辑器所在文件夹，找不到再看别的文件夹。

## 设置

| 设置 | 默认 | 说明 |
| --- | --- | --- |
| `newTitle.mode` | `auto` | 标题来源：有 `.title` 用 `.title`，否则项目名 |
| `newTitle.titleFile` | `.title` | 自定义标题文件名，放项目根目录 |
| `newTitle.showActiveFileName` | `false` | 标题里是否带上当前文件名 |
| `newTitle.separator` | ` — ` | 项目名和文件名之间的分隔符 |

## 命令

| 命令 | 作用 |
| --- | --- |
| `New Title: 刷新窗口标题` | 手改完 `.title` 后立即生效（正常会自动生效） |
| `New Title: 编辑 .title 文件` | 打开 `.title`，没有就按项目名创建一个 |
| `New Title: 切换是否显示当前文件名` | 一键开关文件名 |
| `New Title: 清掉自定义 window.title` | 万一你自己设过 `window.title`，用它恢复默认 |

## 安装

```bash
code --install-extension vsc-ext-new-title-0.1.2.vsix
```

或者扩展面板右上角 `...` → `Install from VSIX...`。

改完要重载窗口：`Developer: Reload Window`。

## 它是怎么改标题的

两步，都不用动你的设置文件。

1. **拿到一个每窗口不同的值**：VS Code 没有公开的「设置窗口标题」API，但 workbench 有个内部命令 `registerWindowTitleVariable(name, contextKey)`，能注册一个只给 `window.title` 用的变量 `${newTitle}`，它的值来自当前窗口的 context key。context key 每窗口独立，所以不同窗口可以有不同标题，**不用往项目的 `.vscode/settings.json` 写东西，也不会进 git**。
2. **让默认标题带上这个变量**：用 `package.json` 里的 `contributes.configurationDefaults`，把 `window.title` 的**默认值**借过来设成 `${dirty}${newTitle}`。这只在你没有自己设过 `window.title` 时生效，而且卸载扩展就自动还原——不改 `settings.json`，也不留残留。

如果你自己设过 `window.title`（用户级或项目级），你的值会盖过默认值，变量就不显示。这时扩展会提示你，点「帮我改」才写设置。

## 注意

- 需要 VS Code 1.150 及以上（`engines.vscode` 的声明）。用到的内部命令 `registerWindowTitleVariable` 从 1.93 就有，但类型定义按 1.150 对齐。
- `.title` 文件名是 `.title`（前面有一个英文点，全小写），放在项目根目录。写成 `Title` 或 `title.txt` 都不认。
- 如果你把 `window.title` 自定义成了不含 `${newTitle}` 的模板，标题不会生效，扩展会提示你加上（点「帮我改」才写设置）。
- `.title` 是个人偏好，建议加进 `.gitignore`，别把「给甲方做的后台」这种名字提交上去。本仓库已经忽略它。
- 标题栏是自定义样式（`window.titleBarStyle: custom`，Windows 默认）时，标题显示在标题栏中间；如果开了 Command Center，那段文字可能被遮住。
- 默认值里没有 `${appName}`，所以标题不带 `Visual Studio Code`。想带上就把自己的 `window.title` 设成 `${dirty}${newTitle}${separator}${appName}`。
- 空窗口（没打开文件夹）没有项目名可显示，标题就是 `Visual Studio Code`。

## 排查

**F5 调试时找不到命令？** 命令在「扩展开发宿主」那个新窗口里（标题带 `[Extension Development Host]` 前缀），不在按 F5 的源窗口里。命令面板搜 `New Title`，会有 4 条。

**F5 后标题没变？** 检查开发宿主里有没有打开文件夹。仓库里的 `launch.json` 已经把当前项目目录作为参数带上了，正常一启动就有。注意开发宿主的标题前缀是 VS Code 加的，扩展管不到。

## 开发

```bash
npm install
npm run lint
```

按 F5 起一个扩展开发宿主窗口调试，开发宿主里的标题会带 `[Extension Development Host]` 前缀，这是 VS Code 自己加的，和扩展无关。

打包：

```bash
npm run package
```

## 目录

```
extension.js          全部逻辑，单个文件，无运行时依赖
package.json          命令、设置项、window.title 默认值
test/                 集成测试（只校验命令注册）
```

## License

MIT 许可，全文见仓库根目录的 `LICENSE` 文件。
