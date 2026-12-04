// Test-only extension: runs editor-side probes for the harness. Never shipped.
const vscode = require('vscode');
const fs = require('fs');
exports.activate = async (context) => {
  context.subscriptions.push(
    vscode.commands.registerCommand('sixfoldProbe.notify', () => {
      vscode.window.showInformationMessage('Report saved to report.csv (3 rows).', 'Open File', 'Dismiss');
    }),
    vscode.commands.registerCommand('sixfoldProbe.diff', async () => {
      const root = vscode.workspace.workspaceFolders?.[0]?.uri;
      if (!root) return;
      const left = vscode.Uri.joinPath(root, 'diff/before.ts');
      const right = vscode.Uri.joinPath(root, 'diff/after.ts');
      await vscode.commands.executeCommand('vscode.diff', left, right, 'orders.ts (before ↔ after)');
    }),
  );
  const out = process.env.SIXFOLD_PROBE_OUT;
  if (!out) return;
  const result = {};
  if (process.env.SIXFOLD_PROBE_COLORS) {
    await vscode.commands.executeCommand('workbench.action.generateColorTheme');
    await new Promise((r) => setTimeout(r, 1500));
    result.generatedTheme = vscode.window.activeTextEditor?.document.getText();
  }
  if (process.env.SIXFOLD_PROBE_INJECT) {
    // Runs the injector inside the editor: the only process macOS lets modify a launched, signed app bundle.
    const inj = require(process.env.SIXFOLD_PROBE_INJECT);
    try {
      if (process.env.SIXFOLD_PROBE_CSS) result.apply = inj.apply(vscode.env.appRoot, { 'sixfold.css': process.env.SIXFOLD_PROBE_CSS });
      else result.remove = inj.remove(vscode.env.appRoot);
    } catch (e) { result.error = { code: e.code, message: e.message, fix: e.fix }; }
  }
  result.vscodeVersion = vscode.version;
  result.appName = vscode.env.appName;
  result.appRoot = vscode.env.appRoot;
  result.uriScheme = vscode.env.uriScheme;
  fs.writeFileSync(out, JSON.stringify(result, null, 2));
};
