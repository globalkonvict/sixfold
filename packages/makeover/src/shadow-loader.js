// Sixfold skin loader, injected into workbench.html next to sixfold.css.
// Its only job: the editor's right-click menu lives in a Shadow DOM that document CSS cannot reach, so attach
// sixfold-shadow.css inside each such shadow root. No network, no editor text access, no globals.
(() => {
  const href = new URL('./sixfold-shadow.css', document.currentScript.src).href;
  const attach = (node) => {
    const root = node.nodeType === 1 && node.classList.contains('shadow-root-host') && node.shadowRoot;
    if (!root || root.querySelector('link[data-sixfold]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.sixfold = '';
    root.append(link);
  };
  // Shadow hosts are direct children of .monaco-workbench, so watch only that element's children (not the whole tree).
  const watch = (workbench) => new MutationObserver((records) => {
    for (const r of records) r.addedNodes.forEach(attach);
  }).observe(workbench, { childList: true });
  const find = new MutationObserver(() => {
    const wb = document.querySelector('.monaco-workbench');
    if (wb) { find.disconnect(); watch(wb); }
  });
  find.observe(document.documentElement, { childList: true, subtree: true });
})();
