// Progressive extras. Without this file the page still works: the theme picker and Monochrome are pure CSS.
const room = () => document.querySelector('input[name="room"]:checked')?.value || 'soft-serve';

for (const b of document.querySelectorAll('.copy')) {
  b.hidden = false;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; b.dataset.done = ''; }
    catch { b.textContent = 'Select it'; }
    setTimeout(() => { b.textContent = 'Copy'; delete b.dataset.done; }, 1800);
  });
}

// Live replica: a captured workbench DOM, loaded only on request, scaled to fit, following the picked theme.
const stage = document.querySelector('.replica-stage');
const poster = stage.querySelector('img');
const load = document.getElementById('load-replica');
const skin = document.getElementById('skin');
let frame;
load.hidden = false;
skin.closest('label').hidden = false;

const fit = () => frame && frame.style.setProperty('--s', stage.clientWidth / 1440);
const show = () => {
  poster.src = `/img/${room()}-palette.webp`;
  poster.alt = `The command palette in Sixfold ${document.querySelector(`label:has(#room-${room()}) span`).textContent}`;
  if (frame) frame.src = `/lab/snapshots/${room()}-palette.html`;
};
load.addEventListener('click', () => {
  frame = document.createElement('iframe');
  frame.title = 'Live workbench replica';
  frame.addEventListener('load', () => { poster.hidden = true; skin.disabled = false; frame.contentWindow.postMessage({ type: 'sixfold', skin: skin.checked }, '*'); });
  stage.append(frame);
  fit();
  show();
  load.hidden = true;
});
skin.addEventListener('change', () => frame?.contentWindow.postMessage({ type: 'sixfold', skin: skin.checked }, '*'));
document.querySelectorAll('input[name="room"]').forEach((i) => i.addEventListener('change', show));
new ResizeObserver(fit).observe(stage);
show();
