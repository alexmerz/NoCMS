// Content from other providers is loaded only after the visitor has turned it on. The choice stays in this browser
(() => {
  const KEY = 'embeds';
  const boxes = [...document.querySelectorAll('[data-embed]')];
  const overview = document.querySelector('[data-embed-overview]');
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
  const write = () => { try { if (on.size) localStorage.setItem(KEY, JSON.stringify([...on])); else localStorage.removeItem(KEY); } catch { /* then it counts for this page only */ } };
  let on = new Set(read());
  const known = new Set(on); // stays in the overview until the page is left, so that a choice can be changed back
  const ran = new Set(); // providers with a script, which nothing can stop but a new page

  async function load(box) {
    const place = document.createElement('div');
    place.className = 'embed-content';
    place.append(document.importNode(box.querySelector('template').content, true));
    const scripts = [...place.querySelectorAll('script')].map((old) => { const mark = document.createComment(''); old.replaceWith(mark); return [old, mark]; });
    box.querySelector('.embed-cover').hidden = true;
    box.querySelector('[role=switch]').before(place);
    for (const [old, mark] of scripts) {
      if (!place.isConnected) return;
      const script = document.createElement('script');
      for (const { name, value } of old.attributes) script.setAttribute(name, value);
      script.text = old.text;
      script.async = old.hasAttribute('async');
      const done = old.src && !script.async && new Promise((next) => { script.onload = next; script.onerror = next; });
      ran.add(box.dataset.embed);
      mark.replaceWith(script);
      await done; // in the order of the embed
    }
  }

  function show() {
    for (const box of boxes) {
      const active = on.has(box.dataset.embed);
      const place = box.querySelector('.embed-content');
      box.querySelector('[role=switch]').setAttribute('aria-checked', active);
      if (active && !place) load(box);
      if (!active && place) { place.remove(); box.querySelector('.embed-cover').hidden = false; }
    }
    if (!overview) return;
    const list = overview.querySelector('ul');
    for (const name of on) known.add(name);
    for (const name of known) {
      let button = [...list.querySelectorAll('button')].find((b) => b.dataset.provider === name);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.dataset.provider = name;
        button.setAttribute('role', 'switch');
        button.textContent = list.dataset.label.replaceAll('{provider}', name);
        button.addEventListener('click', () => turn(name));
        const item = document.createElement('li');
        item.append(button);
        list.append(item);
      }
      button.setAttribute('aria-checked', on.has(name));
    }
    overview.querySelector('p').hidden = known.size > 0;
    overview.hidden = !known.size && overview.dataset.embedOverview !== 'always';
  }

  function turn(name) {
    if (!on.delete(name)) on.add(name);
    write();
    if (!on.has(name) && ran.has(name)) location.reload(); else show();
  }

  const again = () => { on = new Set(read()); show(); };
  for (const box of boxes) {
    const button = box.querySelector('[role=switch]');
    button.hidden = false;
    button.addEventListener('click', () => turn(box.dataset.embed));
  }
  addEventListener('storage', (event) => { if (event.key === KEY || event.key === null) again(); }); // another tab
  addEventListener('pageshow', (event) => { if (event.persisted) again(); }); // back from another page
  show();
})();
