// Sixfold skin loader, injected into workbench.html next to sixfold.css. No network, no editor text access, no globals.
// 1. The editor's right-click menu lives in a Shadow DOM that document CSS cannot reach: attach sixfold-shadow.css there.
// 2. Token glow (Afterglow, behind the glow switch): the editor colors tokens through generated classes (.mtk1, .mtk2…)
//    whose numbers change with the theme, so CSS alone cannot target "keywords". The active skin lists the token colors
//    that glow in --sf-glow-tokens; this finds the classes with those colors and gives them a text-shadow. Nothing moves.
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

  const rgb = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  let pending = 0;
  const glow = (wb) => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      const want = getComputedStyle(wb).getPropertyValue('--sf-glow-tokens').trim().split(/[\s,]+/).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).map(rgb);
      let style = document.getElementById('sixfold-glow');
      const css = [];
      if (want.length) {
        for (const sheet of document.styleSheets) {
          let rules;
          try { rules = sheet.cssRules; } catch { continue; }
          for (const r of rules) {
            const m = /\.mtk(\d+)\s*$/.exec(r.selectorText || '');
            if (m && want.includes(r.style.color)) css.push(`.monaco-editor .mtk${m[1]} { text-shadow: 0 0 6px ${r.style.color.replace('rgb', 'rgba').replace(')', ', 0.55)')}; }`);
          }
        }
      }
      const text = css.join('\n');
      if (!text) { style?.remove(); return; }
      if (!style) { style = document.createElement('style'); style.id = 'sixfold-glow'; document.head.append(style); }
      if (style.textContent !== text) style.textContent = text;
    }, 100);
  };

  const start = (wb) => {
    // Shadow hosts are direct children of .monaco-workbench, so watch only that element's children (not the whole tree).
    new MutationObserver((records) => { for (const r of records) r.addedNodes.forEach(attach); }).observe(wb, { childList: true });
    // Re-check token glow when the theme (workbench class) or the editor's generated token styles change.
    new MutationObserver(() => glow(wb)).observe(wb, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver((records) => { if (records.some((r) => r.target.id !== 'sixfold-glow' && r.target.parentNode?.id !== 'sixfold-glow')) glow(wb); })
      .observe(document.head, { childList: true, subtree: true, characterData: true });
    glow(wb);
  };
  const existing = document.querySelector('.monaco-workbench');
  if (existing) { start(existing); return; }
  const find = new MutationObserver(() => {
    const wb = document.querySelector('.monaco-workbench');
    if (wb) { find.disconnect(); start(wb); }
  });
  find.observe(document.documentElement, { childList: true, subtree: true });
})();
