const plates = document.querySelectorAll('.work-media');
const plateObserver = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting);
}, {threshold: .25});

for (const plate of plates) {
  const toggle = plate.querySelector('.plate-switch');
  const caption = plate.querySelector('figcaption > span');
  const label = toggle.firstElementChild;
  const diagram = caption.textContent;
  const action = label.textContent;
  const isCache = plate.dataset.plate === 'cdn';
  plateObserver.observe(plate);
  const labelButton = () => toggle.setAttribute('aria-label', label.textContent + ' · ' + toggle.dataset.name);
  labelButton();
  toggle.addEventListener('click', () => {
    const alternate = plate.classList.toggle('alternate');
    caption.textContent = alternate ? (isCache ? 'Cache miss' : toggle.dataset.name) : diagram;
    label.textContent = alternate ? (isCache ? 'Simulate hit' : 'Show diagram') : action;
    labelButton();
  });
}
