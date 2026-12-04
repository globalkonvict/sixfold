// Runs inside each captured snapshot. The lab (or site) parent toggles the skin and its effects with postMessage.
addEventListener('message', (e) => {
  const link = document.getElementById('sixfold-skin');
  if (!link || !e.data || e.data.type !== 'sixfold') return;
  link.disabled = !e.data.skin;
  if (e.data.query !== undefined) link.href = `../skin/sixfold.css${e.data.query}`;
});
