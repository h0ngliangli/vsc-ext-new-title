# 开发与发布手册

这个文件是给维护者看的。使用者看 `README.md`。

- 扩展名（Marketplace 显示名）：`.title`
- 扩展 ID（不可改，装过的用户靠它识别）：`h0ngliangli.vsc-ext-new-title`
- 仓库：<https://github.com/h0ngliangli/vsc-ext-new-title>

## 目录结构

```
extension.js                全部逻辑，单文件，无运行时依赖
package.json                清单：命令、设置、window.title 默认值、图标、keywords
package.nls.json            英文清单文字（displayName / description / 命令标题 / 设置说明）
package.nls.zh-cn.json      同上，中文
l10n/bundle.l10n.zh-cn.json 运行时提示的中文译文，键是英文原文
images/icon.png             Marketplace 图标，128×128 PNG
images/window-titles.png    README 里的截图，不进安装包
test/extension.test.js      集成测试，检查扩展能激活、4 个命令已注册
.vscodeignore               决定哪些文件不进安装包
.github/workflows/publish.yml 发布流程
```

## 本地开发

```powershell
npm install
npm run lint
```

按 `F5` 起开发宿主窗口（`.vscode/launch.json` 里的 `Run Extension`，会把当前项目目录作为参数传进去，所以窗口里是有文件夹的）。

注意三点：

1. 命令出现在**开发宿主窗口**里（标题带 `[Extension Development Host]` 前缀的那个），不是按 F5 的源窗口。
2. 那个前缀是 VS Code 加的，跟扩展无关，发布后不会有。
3. 改完代码在开发宿主里 `Developer: Reload Window` 就生效，不用重开。

## 本地验证标题（不改你的日常设置）

用隔离的配置目录起一个临时窗口，然后读窗口标题：

```powershell
$tmp = "$env:TEMP\nt-test"
code --user-data-dir $tmp --extensions-dir "$tmp\ext" --disable-workspace-trust `
  --extensionDevelopmentPath "C:\Users\woody\dev\tools\vsc-ext-new-title" `
  "C:\Users\woody\dev\tools\vsc-ext-new-title"

Start-Sleep 15
Get-Process -Name Code | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object MainWindowTitle
```

正常结果形如 `[Extension Development Host] 项目名`。`.title` 存在且 `newTitle.mode=auto` 时显示 `.title` 的内容。

## 打包 vsix

```powershell
npm run package
```

等于 `npx @vscode/vsce package --no-dependencies --allow-missing-repository`，产物在项目根目录，文件名带版本号。

打包后核对两件事（都踩过坑）：

1. **图标必须进包**。`.vscodeignore` 里 `images/**` 之后有一行 `!images/icon.png`，删掉这行图标就丢了，`vsce publish` 会报缺文件。
2. **无关文件不能进包**。`.github/**`、`images/window-titles.png`、`test/**` 都已排除。解开 vsix 看一眼：

```powershell
$tmp = "$env:TEMP\vsixlist"
Expand-Archive "vsc-ext-new-title-<版本>.vsix" -DestinationPath $tmp -Force
Get-ChildItem $tmp -Recurse -File | ForEach-Object { $_.FullName.Replace("$tmp\", "") }
```

README 里的相对图片路径会在打包时被自动改写成 GitHub raw 地址（`https://github.com/h0ngliangli/vsc-ext-new-title/raw/HEAD/images/...`），所以截图本身不用进包。

## 发布

走 GitHub Actions + Trusted Publishing（OIDC），**不需要也不保存任何 token**。Azure DevOps 的全局 PAT 在 2027-01-27 停用，这条路是长期方案。

### 前置：Marketplace 上的两项配置（一次性）

1. Publisher：`h0ngliangli`（注意 `woody` 这个 ID 已被别人占用）。
2. Trusted Publishing 策略，在 publisher 页面的 **Trusted Publishing → Create**：

| 字段 | 值 |
| --- | --- |
| Policy name | `Release workflow` |
| Repository owner | `h0ngliangli` |
| Repository | `vsc-ext-new-title` |
| Workflow | `publish.yml` |
| Environment | 留空 |

三个身份字段必须和实际完全一致，任一不符就会在换 token 那步失败。改仓库名或改 workflow 文件名都要同步改这条策略。

### 发版步骤

```powershell
# 1. 改 package.json 的 version，同版本号不能重复发
# 2. 提交
git add -A
git commit -m "0.1.x：改了什么"
git push origin master
# 3. 打标签触发发布（标签必须等于 version，workflow 会校验）
git tag v0.1.6
git push origin v0.1.6
```

然后去仓库 Actions 页面看 `Publish extension`。也可以在页面手动 **Run workflow**（`workflow_dispatch`），这种情况下不校验标签。

workflow 做的事：checkout → Node 22 → `npm ci` → `npm run lint` → 校验标签与版本一致 → `npx vsce publish --oidc --no-dependencies`。

`vsce` 固定在 devDependencies 里（4.x）。Trusted Publishing 要求 `@vscode/vsce` 4.0.0 以上、Node 22 以上，别改成临时 `npx` 拉最新版。

### 关于排队

公开仓库跑 Actions 不消耗分钟数，但账号账单状态异常时，job 可能长时间停在 `queued`（实测出现过 4 小时）。判断方法：

```powershell
Invoke-RestMethod 'https://api.github.com/repos/h0ngliangli/vsc-ext-new-title/actions/runs?per_page=3' |
  ForEach-Object { $_.workflow_runs } |
  Select-Object id, status, conclusion, created_at, updated_at
```

- `status=queued` 且 `updated_at` 一直不变 → 没有机器接活，属于账号/调度侧，不是配置错
- `status=completed` + `conclusion=success` → 已发布
- 页面上显示 "Awaiting approval" → 等你点 Approve

急用时可以本地临时发一次（需要 PAT）：

```powershell
npx vsce login h0ngliangli
npx vsce publish --no-dependencies
```

## 图标规范

- 必须 **PNG**，不能用 SVG（`vsce` 直接拒绝）
- 至少 128×128，当前用 `images/icon.png`
- `package.json` 里的 `icon` 字段指向它

## 常见错误

| 报错 / 现象 | 原因 |
| --- | --- |
| `Failed to exchange OIDC token` / 401 | Trusted Publishing 策略里仓库、文件名或 owner 不一致 |
| `Extension version 0.1.x already exists` | 版本号没升，或标签指到旧版本 |
| `Tag vX does not match package.json version` | 标签和 `version` 不一致，workflow 主动拦下 |
| `ERROR Missing icon` 或发布后列表无图标 | `.vscodeignore` 把 `images/icon.png` 排掉了 |
| Marketplace 显示名冲突 | 显示名也要全局唯一，改名前先搜一下 |
| job 一直 `queued` | 见上面「关于排队」 |

## 卸载与回滚

- 本地卸载：`code --uninstall-extension h0ngliangli.vsc-ext-new-title`
- Marketplace 下架：`npx vsce unpublish h0ngliangli.vsc-ext-new-title`（下架后已装的用户删不掉，慎用）

## 参考

- 发布文档：<https://code.visualstudio.com/api/working-with-extensions/publishing-extension>
- Trusted Publishing：<https://aka.ms/vsm/trustedpublishing>
- vsce 仓库：<https://github.com/microsoft/vscode-vsce>
