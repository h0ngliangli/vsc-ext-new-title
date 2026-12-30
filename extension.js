// @ts-check
'use strict';

const vscode = require('vscode');
const path = require('node:path');

/**
 * 思路：
 * VS Code 没有公开的“改窗口标题”API，但 workbench 里有个内部命令
 * `registerWindowTitleVariable(name, contextKey)`，可以注册一个只在
 * `window.title` 里使用的变量，它的值来自当前窗口的 context key。
 * context key 是每个窗口独立的，所以多个窗口可以各有各的标题，
 * 而且不用往项目的 .vscode/settings.json 里写东西。
 */

const SECTION = 'newTitle';
const VARIABLE_NAME = 'newTitle';
const CONTEXT_KEY = 'newTitle.value';
/** 我们需要的 window.title 模板 */
const TITLE_TEMPLATE = '${dirty}${newTitle}';
/** 默认标题里的文件名分隔符 */
const DEFAULT_SEPARATOR = ' — ';

let variableReady = false;
let variableBroken = false;
let prompting = false;
let applySeq = 0;
/** @type {vscode.Disposable[]} */
let watchers = [];

/** @returns {vscode.WorkspaceConfiguration} */
function config() {
    return vscode.workspace.getConfiguration(SECTION);
}

/** 当前窗口应该显示的项目名 */
function projectName() {
    const folders = vscode.workspace.workspaceFolders ?? [];
    if (folders.length === 0) {
        return vscode.env.appName;
    }
    const activeFolder = activeWorkspaceFolder();
    if (activeFolder) {
        return activeFolder.name;
    }
    if (folders.length === 1) {
        return folders[0].name;
    }
    return vscode.workspace.name || folders.map((folder) => folder.name).join(' + ');
}

/** 当前编辑器所在的文件夹 */
function activeWorkspaceFolder() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return undefined;
    }
    return vscode.workspace.getWorkspaceFolder(editor.document.uri);
}

/** 按优先级排好的文件夹列表：当前编辑器所在文件夹排第一 */
function orderedFolders() {
    const folders = vscode.workspace.workspaceFolders ?? [];
    const active = activeWorkspaceFolder();
    if (!active) {
        return folders;
    }
    const activeKey = active.uri.toString();
    return [active, ...folders.filter((folder) => folder.uri.toString() !== activeKey)];
}

/** 读 .title 文件里的第一行有效内容（# 开头的行当注释跳过） */
async function readTitleFile() {
    const fileName = config().get('titleFile', '.title');
    for (const folder of orderedFolders()) {
        const uri = vscode.Uri.joinPath(folder.uri, fileName);
        let text;
        try {
            const bytes = await vscode.workspace.fs.readFile(uri);
            text = Buffer.from(bytes).toString('utf8');
        } catch {
            continue; // 这个文件夹里没有，看下一个
        }
        const line = text
            .split(/\r?\n/)
            .map((row) => row.trim())
            .find((row) => row.length > 0 && !row.startsWith('#'));
        if (line) {
            return line;
        }
    }
    return undefined;
}

/** 算出这个窗口该显示的标题文字 */
async function computeLabel() {
    const project = projectName();
    let label = project;

    // auto（默认）：有 .title 就用它，没有就用项目名
    /** @type {string} */
    const mode = config().get('mode', 'auto');
    if (mode !== 'project') {
        const custom = await readTitleFile();
        if (custom) {
            label = custom;
        }
    }

    if (config().get('showActiveFileName', false)) {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const fileName = path.basename(editor.document.fileName);
            if (fileName && fileName !== label) {
                const separator = config().get('separator', DEFAULT_SEPARATOR) || DEFAULT_SEPARATOR;
                label = `${label}${separator}${fileName}`;
            }
        }
    }

    return label;
}

/** 注册窗口标题变量（只在当前窗口生效，重复调用无害） */
async function ensureVariable() {
    if (variableReady || variableBroken) {
        return variableReady;
    }
    try {
        await vscode.commands.executeCommand('registerWindowTitleVariable', VARIABLE_NAME, CONTEXT_KEY);
        variableReady = true;
    } catch {
        variableBroken = true;
        vscode.window.showErrorMessage(
            vscode.l10n.t(
                'New Title: this VS Code version does not support window title variables (1.93+ required), so the title cannot be changed.'
            )
        );
    }
    return variableReady;
}

/**
 * 确认 window.title 里带上了 ${newTitle}。
 * 正常情况下不用写任何设置：package.json 里的 contributes.configurationDefaults
 * 已经把 window.title 的「默认值」借给我们了。只有用户自己改过 window.title，
 * 才会走到下面的提示。
 */
async function ensureTemplate() {
    const windowConfig = vscode.workspace.getConfiguration('window');
    /** @type {string | undefined} */
    const effective = windowConfig.get('title');
    if (typeof effective === 'string' && effective.includes(`\${${VARIABLE_NAME}}`)) {
        return true;
    }
    if (prompting) {
        return false;
    }
    prompting = true;
    try {
        const fixAction = vscode.l10n.t('Fix it for me');
        const choice = await vscode.window.showWarningMessage(
            vscode.l10n.t(
                'New Title: your window.title does not include ${newTitle}, so the window title will not be taken over.'
            ),
            fixAction,
            vscode.l10n.t('I will do it myself')
        );
        if (choice === fixAction) {
            // 用户点了按钮，明确同意改，才写入用户设置
            await windowConfig.update('title', TITLE_TEMPLATE, vscode.ConfigurationTarget.Global);
            return true;
        }
        return false;
    } finally {
        prompting = false;
    }
}

/** 把标题刷到窗口上 */
async function applyTitle() {
    const seq = ++applySeq;
    const label = await computeLabel();
    if (seq !== applySeq) {
        return undefined; // 有更新的请求在算，丢弃这次结果
    }
    if (!(await ensureVariable())) {
        return undefined;
    }
    await vscode.commands.executeCommand('setContext', CONTEXT_KEY, label);
    await ensureTemplate();
    return label;
}

/** 监听各个文件夹根目录的 .title 文件 */
function rebuildWatchers() {
    watchers.forEach((watcher) => watcher.dispose());
    watchers = [];

    const fileName = config().get('titleFile', '.title');
    for (const folder of vscode.workspace.workspaceFolders ?? []) {
        const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(folder, fileName));
        watchers.push(
            watcher,
            watcher.onDidCreate(refreshQuietly),
            watcher.onDidChange(refreshQuietly),
            watcher.onDidDelete(refreshQuietly)
        );
    }
}

function refreshQuietly() {
    void applyTitle();
}

/** 打开（没有就创建）.title 文件 */
async function openTitleFile() {
    const folders = vscode.workspace.workspaceFolders ?? [];
    if (folders.length === 0) {
        vscode.window.showErrorMessage(vscode.l10n.t('New Title: open a folder first, then edit .title.'));
        return;
    }
    const folder = activeWorkspaceFolder() ?? folders[0];
    const uri = vscode.Uri.joinPath(folder.uri, config().get('titleFile', '.title'));

    try {
        await vscode.workspace.fs.stat(uri);
    } catch {
        const hint = vscode.l10n.t(
            '# Lines starting with # are ignored. The first non-empty line becomes this window title.'
        );
        const template = `${hint}\n${folder.name}\n`;
        await vscode.workspace.fs.writeFile(uri, Buffer.from(template, 'utf8'));
    }

    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document);
}

/** 把 window.title 恢复成 VS Code 默认值（扩展自己不再改设置，这个命令只留作应急） */
async function restoreWindowTitle() {
    const windowConfig = vscode.workspace.getConfiguration('window');
    await windowConfig.update('title', undefined, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(
        vscode.l10n.t('New Title: cleared your custom window.title; back to the default.')
    );
}

/**
 * @param {vscode.ExtensionContext} extensionContext
 */
function activate(extensionContext) {
    extensionContext.subscriptions.push(
        vscode.commands.registerCommand('newTitle.refresh', async () => {
            const label = await applyTitle();
            if (label) {
                vscode.window.showInformationMessage(vscode.l10n.t('New Title: the title is now "{0}"', label));
            }
        }),
        vscode.commands.registerCommand('newTitle.editTitleFile', openTitleFile),
        vscode.commands.registerCommand('newTitle.toggleFileName', async () => {
            const current = config().get('showActiveFileName', false);
            await config().update('showActiveFileName', !current, vscode.ConfigurationTarget.Global);
        }),
        vscode.commands.registerCommand('newTitle.restoreWindowTitle', restoreWindowTitle),

        vscode.window.onDidChangeActiveTextEditor(refreshQuietly),
        vscode.workspace.onDidChangeWorkspaceFolders(() => {
            rebuildWatchers();
            refreshQuietly();
        }),
        vscode.workspace.onDidChangeConfiguration((event) => {
            if (event.affectsConfiguration(SECTION)) {
                rebuildWatchers();
                refreshQuietly();
            }
        })
    );

    rebuildWatchers();
    refreshQuietly();
}

function deactivate() {
    watchers.forEach((watcher) => watcher.dispose());
    watchers = [];
}

module.exports = {
    activate,
    deactivate
};
