// Three throwaway phone layouts on the dashboard. Which controls need to stay visible?
const url = new URL(location.href);
const variants = { A: 'Footer', B: 'Menu sheet', C: 'Hideable bar' };
const $ = id => document.getElementById(id);

const tryLayouts = document.createElement('button');
tryLayouts.id = 'try-layouts';
tryLayouts.textContent = 'Try navigation layouts';
tryLayouts.onclick = () => {
  url.searchParams.set('variant', 'A');
  location.assign(url);
};


const initial = url.searchParams.get('variant');
if (Object.hasOwn(variants, initial)) {
  // This module loads before the app. Keep all prototype edits in this page only.
  const data = new Map();
  Object.defineProperty(window, 'localStorage', { value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  } });
  setupPrototype(initial);
} else {
  $('settings').append(tryLayouts);
}

function setupPrototype(current) {
  const toolbar = document.createElement('nav');
  toolbar.id = 'prototype-toolbar';
  toolbar.setAttribute('aria-label', 'Stack actions');
  const sheet = document.createElement('dialog');
  sheet.id = 'prototype-sheet';
  sheet.setAttribute('aria-labelledby', 'prototype-title');
  sheet.innerHTML = `
    <div class="row"><h2 id="prototype-title">Menu</h2>
      <button class="plain square" aria-label="Close"><svg><use href="#close"/></svg></button>
    </div>
    <div id="prototype-actions"></div>
    <p>Sample stack. Changes last until you reload.</p>
    <div class="row">
      <button id="show-switcher">Show layouts</button>
      <button id="leave-prototype" class="plain">Exit prototype</button>
    </div>`;
  const switcher = document.createElement('nav');
  switcher.id = 'prototype-switcher';
  switcher.setAttribute('aria-label', 'Navigation prototypes');
  switcher.innerHTML = `
    <button aria-label="Previous layout">←</button>
    <strong aria-live="polite"></strong>
    <button aria-label="Next layout">→</button>
    <button aria-label="Hide layout switcher"><svg><use href="#close"/></svg></button>`;
  document.body.append(toolbar, sheet, switcher);

  const more = document.createElement('button');
  more.id = 'prototype-more';
  more.setAttribute('aria-haspopup', 'dialog');
  more.setAttribute('aria-controls', sheet.id);
  more.setAttribute('aria-label', 'Menu');
  more.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg><span>Menu</span>';
  more.onclick = () => sheet.showModal();
  const collapse = document.createElement('button');
  collapse.id = 'prototype-collapse';
  collapse.className = 'plain square';
  collapse.setAttribute('aria-label', 'Hide toolbar');
  collapse.innerHTML = '<svg><use href="#down"/></svg>';
  collapse.onclick = () => render(true);
  const expand = document.createElement('button');
  expand.textContent = 'Show toolbar';
  expand.onclick = () => render(false);

  const toggle = document.querySelector('footer .toggle');
  const actions = $('prototype-actions');
  const menu = $('menu');
  menu.addEventListener('click', () => {
    $('privacy').textContent = 'This prototype starts with the sample. Changes last until you reload.';
  });
  const reading = $('open-reading');
  const find = $('find');
  const add = $('open-add');
  const historyButton = $('open-history');
  sheet.addEventListener('click', event => {
    if (event.target.closest('button') || event.target === sheet) sheet.close();
  }, true);
  $('leave-prototype').onclick = () => {
    url.searchParams.delete('variant');
    location.assign(url);
  };
  $('show-switcher').onclick = () => { switcher.hidden = false; };
  const [prev, next, hide] = switcher.querySelectorAll('button');
  prev.onclick = () => cycle(-1);
  next.onclick = () => cycle(1);
  hide.onclick = () => { switcher.hidden = true; };
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') ||
        event.target.isContentEditable || event.target.closest('input,textarea,select')) return;
    if (event.key === 'ArrowLeft') cycle(-1);
    if (event.key === 'ArrowRight') cycle(1);
  });

  function cycle(step) {
    const keys = Object.keys(variants);
    current = keys[(keys.indexOf(current) + step + keys.length) % keys.length];
    url.searchParams.set('variant', current);
    history.replaceState(null, '', url);
    render(false);
  }

  function render(collapsed) {
    document.body.dataset.layout = current;
    more.className = current === 'B' ? 'primary' : 'plain square';
    switcher.querySelector('strong').textContent = current + ' · ' + variants[current];
    toolbar.replaceChildren();
    actions.replaceChildren();
    if (current === 'A') {
      toolbar.append(more, reading, find, toggle, add);
    } else if (current === 'B' || collapsed) {
      document.querySelector('main').append(more);
      if (collapsed) actions.append(expand);
      actions.append(toggle, add, reading, find);
    } else {
      toolbar.append(collapse, toggle, reading, add, more);
      actions.append(find);
    }
    actions.append(historyButton, menu);
  }
  render(false);
}
