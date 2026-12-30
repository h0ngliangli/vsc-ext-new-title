const assert = require('assert');
const vscode = require('vscode');

suite('New Title', () => {
	test('扩展能激活并注册命令', async () => {
		const extension = vscode.extensions.getExtension('h0ngliangli.vsc-ext-new-title');
		assert.ok(extension, '找不到扩展');
		await extension.activate();

		const commands = await vscode.commands.getCommands(true);
		for (const id of ['newTitle.refresh', 'newTitle.editTitleFile', 'newTitle.toggleFileName', 'newTitle.restoreWindowTitle']) {
			assert.ok(commands.includes(id), `命令 ${id} 没注册`);
		}
	});
});
