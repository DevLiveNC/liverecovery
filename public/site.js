const dialog = document.querySelector('#photo-dialog');
const links = [...document.querySelectorAll('.enlarge')];
if (dialog && typeof dialog.showModal === 'function') {
  const full = dialog.querySelector('.full');
  const label = dialog.querySelector('#caption');
  let active = 0;
  let trigger;
  function show(index) {
    active = (index + links.length) % links.length;
    const link = links[active];
    full.src = link.href;
    full.alt = link.querySelector('img').alt;
    label.textContent = link.closest('figure').querySelector('h3').textContent;
  }
  links.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button) return;
      event.preventDefault();
      trigger = link;
      show(index);
      dialog.showModal();
    });
  });
  const prev = dialog.querySelector('.prev');
  const next = dialog.querySelector('.next');
  if (links.length < 2) prev.hidden = next.hidden = true;
  prev.addEventListener('click', () => show(active - 1));
  next.addEventListener('click', () => show(active + 1));
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(active - 1);
    if (e.key === 'ArrowRight') show(active + 1);
  });
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => trigger?.focus({preventScroll:true}));
}
